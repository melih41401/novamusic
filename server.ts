import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {createServer as createViteServer} from 'vite';
import zlib from 'zlib';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ANDROID_PROJECT_DIR = path.resolve(__dirname, 'android-project');
const PORT = 3000;

interface YouTubeTrackDTO {
  id: string;
  videoId: string;
  title: string;
  artist: string;
  thumbnail: string;
  duration: string;
  durationSec: number;
  contentType: string;
  category: string;
  source: 'youtube';
}

const ALLOWED_YT_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
]);

const VIDEO_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

function parseIsoDuration(iso: string): {seconds: number; label: string} {
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso || '');
  if (!match) return {seconds: 0, label: '0:00'};
  const hours = Number(match[1] || 0);
  const mins = Number(match[2] || 0);
  const secs = Number(match[3] || 0);
  const total = hours * 3600 + mins * 60 + secs;
  const label =
    hours > 0
      ? `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
      : `${mins}:${String(secs).padStart(2, '0')}`;
  return {seconds: total, label};
}

function extractSafeYouTubeId(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (VIDEO_ID_REGEX.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (!ALLOWED_YT_HOSTS.has(parsed.hostname.toLowerCase())) return null;
    if (parsed.hostname.toLowerCase() === 'youtu.be') {
      const id = parsed.pathname.replace(/^\/+/, '').split('/')[0];
      return VIDEO_ID_REGEX.test(id) ? id : null;
    }
    const vParam = parsed.searchParams.get('v');
    if (vParam && VIDEO_ID_REGEX.test(vParam)) return vParam;
    const segments = parsed.pathname.split('/').filter(Boolean);
    if (segments.length >= 2 && (segments[0] === 'embed' || segments[0] === 'shorts')) {
      return VIDEO_ID_REGEX.test(segments[1]) ? segments[1] : null;
    }
    return null;
  } catch {
    return null;
  }
}

function walkAndroidProjectFiles(dir: string, baseDir: string): Array<{path: string; size: number}> {
  const results: Array<{path: string; size: number}> = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkAndroidProjectFiles(full, baseDir));
    } else if (entry.isFile()) {
      const rel = path.relative(baseDir, full).split(path.sep).join('/');
      const stat = fs.statSync(full);
      results.push({path: rel, size: stat.size});
    }
  }
  return results.sort((a, b) => a.path.localeCompare(b.path));
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '1mb'}));

  app.get('/api/health', (_req, res) => {
    const rawRepo = (process.env.GITHUB_REPO || '').trim();
    const validRepo = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(rawRepo) ? rawRepo : '';
    res.json({
      status: 'ok',
      youtubeApiConfigured: Boolean(process.env.YOUTUBE_API_KEY && process.env.YOUTUBE_API_KEY !== 'MY_YOUTUBE_API_KEY'),
      androidProjectReady: fs.existsSync(ANDROID_PROJECT_DIR),
      githubRepo: validRepo,
      directApkUrl: validRepo ? `https://github.com/${validRepo}/releases/download/latest/nova-music.apk` : '',
    });
  });

  // Official YouTube Data API v3 Search Proxy (key stays strictly on server)
  app.get('/api/youtube/search', async (req, res) => {
    const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 120) : '';
    const apiKey = process.env.YOUTUBE_API_KEY;
    const hasLiveKey = Boolean(apiKey && apiKey !== 'MY_YOUTUBE_API_KEY');

    if (!rawQuery) {
      res.json({mode: hasLiveKey ? 'live' : 'curated', items: []});
      return;
    }

    if (!hasLiveKey) {
      res.json({
        mode: 'curated',
        message: 'YOUTUBE_API_KEY sunucuda tanımlı değil; yerleşik resmi YouTube kataloğu filtreleniyor.',
        items: [],
      });
      return;
    }

    try {
      const searchUrl = new URL('https://www.googleapis.com/youtube/v3/search');
      searchUrl.searchParams.set('part', 'snippet');
      searchUrl.searchParams.set('type', 'video');
      searchUrl.searchParams.set('videoCategoryId', '10');
      searchUrl.searchParams.set('maxResults', '16');
      searchUrl.searchParams.set('q', rawQuery);
      searchUrl.searchParams.set('key', apiKey!);

      const searchResp = await fetch(searchUrl.toString());
      if (!searchResp.ok) {
        res.status(502).json({
          mode: 'error',
          error: 'YouTube Data API v3 yanıt vermedi. API anahtarınızı veya günlük kotanızı kontrol edin.',
        });
        return;
      }

      const searchJson = (await searchResp.json()) as {
        items?: Array<{id?: {videoId?: string}}>;
      };
      const videoIds = (searchJson.items || [])
        .map((item) => item.id?.videoId)
        .filter((id): id is string => Boolean(id && VIDEO_ID_REGEX.test(id)));

      if (videoIds.length === 0) {
        res.json({mode: 'live', items: []});
        return;
      }

      const videosUrl = new URL('https://www.googleapis.com/youtube/v3/videos');
      videosUrl.searchParams.set('part', 'snippet,contentDetails');
      videosUrl.searchParams.set('id', videoIds.join(','));
      videosUrl.searchParams.set('key', apiKey!);

      const videosResp = await fetch(videosUrl.toString());
      if (!videosResp.ok) {
        res.status(502).json({mode: 'error', error: 'YouTube video detayları alınamadı.'});
        return;
      }

      const videosJson = (await videosResp.json()) as {
        items?: Array<{
          id: string;
          snippet?: {
            title?: string;
            channelTitle?: string;
            thumbnails?: {high?: {url?: string}; medium?: {url?: string}};
          };
          contentDetails?: {duration?: string};
        }>;
      };

      const mapped: YouTubeTrackDTO[] = (videosJson.items || []).map((v) => {
        const parsedDur = parseIsoDuration(v.contentDetails?.duration || '');
        const title = v.snippet?.title || 'YouTube Video';
        const isLive = /live|canlı|session|concert/i.test(title);
        const isAudio = /official audio|audio|topic/i.test(`${title} ${v.snippet?.channelTitle || ''}`);
        return {
          id: `yt_${v.id}`,
          videoId: v.id,
          title,
          artist: v.snippet?.channelTitle || 'YouTube',
          thumbnail:
            v.snippet?.thumbnails?.high?.url ||
            v.snippet?.thumbnails?.medium?.url ||
            `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
          duration: parsedDur.label,
          durationSec: parsedDur.seconds,
          contentType: isLive ? 'Canlı Performans' : isAudio ? 'Resmi Ses' : 'Müzik Videosu',
          category: 'Arama',
          source: 'youtube',
        };
      });

      res.json({mode: 'live', items: mapped});
    } catch {
      res.status(502).json({
        mode: 'error',
        error: 'YouTube sunucusuna bağlanılamadı.',
      });
    }
  });

  // Official YouTube Data API v3 Trending Music Proxy
  app.get('/api/youtube/trending', async (req, res) => {
    const apiKey = process.env.YOUTUBE_API_KEY;
    const hasLiveKey = Boolean(apiKey && apiKey !== 'MY_YOUTUBE_API_KEY');
    const region = typeof req.query.region === 'string' && /^[A-Z]{2}$/.test(req.query.region) ? req.query.region : 'TR';

    if (!hasLiveKey) {
      res.json({mode: 'curated', items: []});
      return;
    }

    try {
      const url = new URL('https://www.googleapis.com/youtube/v3/videos');
      url.searchParams.set('part', 'snippet,contentDetails');
      url.searchParams.set('chart', 'mostPopular');
      url.searchParams.set('videoCategoryId', '10');
      url.searchParams.set('regionCode', region);
      url.searchParams.set('maxResults', '12');
      url.searchParams.set('key', apiKey!);

      const resp = await fetch(url.toString());
      if (!resp.ok) {
        res.json({mode: 'curated', items: []});
        return;
      }

      const json = (await resp.json()) as {
        items?: Array<{
          id: string;
          snippet?: {
            title?: string;
            channelTitle?: string;
            thumbnails?: {high?: {url?: string}; medium?: {url?: string}};
          };
          contentDetails?: {duration?: string};
        }>;
      };

      const mapped: YouTubeTrackDTO[] = (json.items || []).map((v) => {
        const parsedDur = parseIsoDuration(v.contentDetails?.duration || '');
        return {
          id: `yt_${v.id}`,
          videoId: v.id,
          title: v.snippet?.title || 'YouTube Müzik',
          artist: v.snippet?.channelTitle || 'YouTube',
          thumbnail:
            v.snippet?.thumbnails?.high?.url ||
            v.snippet?.thumbnails?.medium?.url ||
            `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
          duration: parsedDur.label,
          durationSec: parsedDur.seconds,
          contentType: 'Müzik Videosu',
          category: 'Trend',
          source: 'youtube',
        };
      });

      res.json({mode: 'live', items: mapped});
    } catch {
      res.json({mode: 'curated', items: []});
    }
  });

  // Safe YouTube URL / Video ID oEmbed lookup (strict allowlist + 11-char ID extraction)
  app.get('/api/youtube/oembed', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    const videoId = extractSafeYouTubeId(rawUrl);
    if (!videoId) {
      res.status(400).json({error: 'Geçerli bir YouTube video bağlantısı veya 11 karakterlik video ID girin.'});
      return;
    }

    try {
      const oembedUrl = new URL('https://www.youtube.com/oembed');
      oembedUrl.searchParams.set('url', `https://www.youtube.com/watch?v=${videoId}`);
      oembedUrl.searchParams.set('format', 'json');

      const resp = await fetch(oembedUrl.toString());
      if (!resp.ok) {
        res.status(404).json({error: 'YouTube içeriği bulunamadı veya erişime kapalı.'});
        return;
      }

      const data = (await resp.json()) as {
        title?: string;
        author_name?: string;
        thumbnail_url?: string;
      };

      const track: YouTubeTrackDTO = {
        id: `yt_${videoId}`,
        videoId,
        title: data.title || 'YouTube İçeriği',
        artist: data.author_name || 'YouTube Kanalı',
        thumbnail: data.thumbnail_url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        duration: 'YouTube',
        durationSec: 0,
        contentType: 'Müzik Videosu',
        category: 'Bağlantı',
        source: 'youtube',
      };

      res.json({track});
    } catch {
      res.status(502).json({error: 'YouTube oEmbed bilgisi alınamadı.'});
    }
  });

  // Helper: format seconds to m:ss or h:mm:ss
  const formatSecondsLabel = (totalSec: number): string => {
    if (!Number.isFinite(totalSec) || totalSec <= 0) return '0:00';
    const secs = Math.floor(totalSec);
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return h > 0
      ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
      : `${m}:${String(s).padStart(2, '0')}`;
  };

  interface AudiusTrackRaw {
    id?: string;
    title?: string;
    genre?: string;
    duration?: number;
    artwork?: {'480x480'?: string; '150x150'?: string; '1000x1000'?: string};
    user?: {name?: string; handle?: string};
  }

  interface RadioStationRaw {
    stationuuid?: string;
    name?: string;
    url_resolved?: string;
    favicon?: string;
    tags?: string;
    country?: string;
    codec?: string;
    bitrate?: number;
  }

  const AUDIUS_ID_REGEX = /^[A-Za-z0-9_-]{3,40}$/;

  const mapAudiusTrack = (item: AudiusTrackRaw) => {
    const id = typeof item.id === 'string' && AUDIUS_ID_REGEX.test(item.id) ? item.id : '';
    if (!id) return null;
    const durSec = typeof item.duration === 'number' && item.duration > 0 ? Math.round(item.duration) : 0;
    const artwork =
      item.artwork?.['480x480'] || item.artwork?.['1000x1000'] || item.artwork?.['150x150'] || '';
    const safeThumb = typeof artwork === 'string' && artwork.startsWith('https://') ? artwork : '';
    return {
      id: `aud_${id}`,
      title: String(item.title || 'Bilinmeyen Parça').slice(0, 140),
      artist: String(item.user?.name || item.user?.handle || 'Audius Sanatçısı').slice(0, 100),
      thumbnail: safeThumb,
      duration: formatSecondsLabel(durSec),
      durationSec: durSec,
      contentType: 'Arka Plan Ses Akışı',
      category: String(item.genre || 'Müzik').slice(0, 40),
      source: 'stream' as const,
      streamProvider: 'audius' as const,
      isLiveStream: false,
      streamUrl: `https://api.audius.co/v1/tracks/${encodeURIComponent(id)}/stream?app_name=NOVAMUSIC`,
    };
  };

  const mapRadioStation = (st: RadioStationRaw) => {
    const uuid = typeof st.stationuuid === 'string' ? st.stationuuid.replace(/[^A-Za-z0-9_-]/g, '') : '';
    const url = typeof st.url_resolved === 'string' ? st.url_resolved.trim() : '';
    if (!uuid || !url.startsWith('https://')) return null;
    const lowerUrl = url.toLowerCase();
    // Avoid HLS/playlist wrappers so HTML5 <audio> plays directly on Android Chrome & Safari
    if (lowerUrl.includes('.m3u8') || lowerUrl.endsWith('.pls') || lowerUrl.endsWith('.m3u')) {
      return null;
    }
    const safeFavicon =
      typeof st.favicon === 'string' && st.favicon.startsWith('https://') ? st.favicon : '';
    const tags = String(st.tags || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 2)
      .join(' · ');
    return {
      id: `rad_${uuid.slice(0, 24)}`,
      title: String(st.name || 'Canlı Radyo').trim().slice(0, 100),
      artist: tags || String(st.country || 'Canlı Radyo'),
      thumbnail: safeFavicon,
      duration: 'CANLI',
      durationSec: 0,
      contentType: `Canlı Radyo · ${st.codec || 'MP3'}`,
      category: 'Radyo',
      source: 'stream' as const,
      streamProvider: 'radio' as const,
      isLiveStream: true,
      streamUrl: url,
    };
  };

  // Legal Direct-Audio Background Streams: Audius Trending + Turkish HTTPS MP3 Live Radio
  app.get('/api/stream/trending', async (_req, res) => {
    try {
      const [audiusResp, radioResp] = await Promise.allSettled([
        fetch('https://api.audius.co/v1/tracks/trending?limit=12&app_name=NOVAMUSIC', {
          signal: AbortSignal.timeout(7000),
        }),
        fetch(
          'https://de1.api.radio-browser.info/json/stations/search?countrycode=TR&codec=MP3&is_https=true&hidebroken=true&order=clickcount&reverse=true&limit=16',
          {
            headers: {'User-Agent': 'NovaMusic/1.0'},
            signal: AbortSignal.timeout(7000),
          },
        ),
      ]);

      let tracks: ReturnType<typeof mapAudiusTrack>[] = [];
      if (audiusResp.status === 'fulfilled' && audiusResp.value.ok) {
        const json = (await audiusResp.value.json()) as {data?: AudiusTrackRaw[]};
        tracks = (json.data || []).map(mapAudiusTrack).filter(Boolean);
      }

      let stations: ReturnType<typeof mapRadioStation>[] = [];
      if (radioResp.status === 'fulfilled' && radioResp.value.ok) {
        const list = (await radioResp.value.json()) as RadioStationRaw[];
        const seenNames = new Set<string>();
        stations = (Array.isArray(list) ? list : [])
          .map(mapRadioStation)
          .filter((item): item is NonNullable<ReturnType<typeof mapRadioStation>> => {
            if (!item) return false;
            const norm = item.title.toLowerCase();
            if (seenNames.has(norm)) return false;
            seenNames.add(norm);
            return true;
          })
          .slice(0, 8);
      }

      res.json({tracks, stations});
    } catch {
      res.json({tracks: [], stations: []});
    }
  });

  // Search Legal Direct-Audio Background Streams (Audius tracks + Live HTTPS MP3 Radio)
  app.get('/api/stream/search', async (req, res) => {
    const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
    if (!rawQuery) {
      res.json({tracks: [], stations: []});
      return;
    }

    try {
      const audiusUrl = new URL('https://api.audius.co/v1/tracks/search');
      audiusUrl.searchParams.set('query', rawQuery);
      audiusUrl.searchParams.set('limit', '15');
      audiusUrl.searchParams.set('app_name', 'NOVAMUSIC');

      const radioUrl = new URL('https://de1.api.radio-browser.info/json/stations/search');
      radioUrl.searchParams.set('name', rawQuery);
      radioUrl.searchParams.set('codec', 'MP3');
      radioUrl.searchParams.set('is_https', 'true');
      radioUrl.searchParams.set('hidebroken', 'true');
      radioUrl.searchParams.set('order', 'clickcount');
      radioUrl.searchParams.set('reverse', 'true');
      radioUrl.searchParams.set('limit', '8');

      const [audiusResp, radioResp] = await Promise.allSettled([
        fetch(audiusUrl.toString(), {signal: AbortSignal.timeout(7000)}),
        fetch(radioUrl.toString(), {
          headers: {'User-Agent': 'NovaMusic/1.0'},
          signal: AbortSignal.timeout(7000),
        }),
      ]);

      let tracks: ReturnType<typeof mapAudiusTrack>[] = [];
      if (audiusResp.status === 'fulfilled' && audiusResp.value.ok) {
        const json = (await audiusResp.value.json()) as {data?: AudiusTrackRaw[]};
        tracks = (json.data || []).map(mapAudiusTrack).filter(Boolean);
      }

      let stations: ReturnType<typeof mapRadioStation>[] = [];
      if (radioResp.status === 'fulfilled' && radioResp.value.ok) {
        const list = (await radioResp.value.json()) as RadioStationRaw[];
        stations = (Array.isArray(list) ? list : []).map(mapRadioStation).filter(Boolean).slice(0, 6);
      }

      res.json({tracks, stations});
    } catch {
      res.json({tracks: [], stations: []});
    }
  });

  // List native Android Studio project files
  app.get('/api/android-files', (_req, res) => {
    const files = walkAndroidProjectFiles(ANDROID_PROJECT_DIR, ANDROID_PROJECT_DIR);
    res.json({files, totalFiles: files.length});
  });

  // Read specific Android Studio project file with strict path confinement
  app.get('/api/android-files/content', (req, res) => {
    const reqPath = typeof req.query.path === 'string' ? req.query.path : '';
    if (!reqPath || reqPath.includes('\0')) {
      res.status(400).json({error: 'Geçersiz dosya yolu.'});
      return;
    }
    const resolved = path.resolve(ANDROID_PROJECT_DIR, reqPath);
    if (!resolved.startsWith(ANDROID_PROJECT_DIR + path.sep)) {
      res.status(403).json({error: 'Erişim reddedildi.'});
      return;
    }
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
      res.status(404).json({error: 'Dosya bulunamadı.'});
      return;
    }
    const content = fs.readFileSync(resolved, 'utf8');
    res.json({path: reqPath, content});
  });

  // Build and stream downloadable GitHub-ready Android Studio ZIP package (zero external deps)
  app.get('/api/download/android-zip', (_req, res) => {
    if (!fs.existsSync(ANDROID_PROJECT_DIR)) {
      res.status(404).json({error: 'Android proje klasörü bulunamadı.'});
      return;
    }

    try {
      const zipBuffer = buildZipArchive(ANDROID_PROJECT_DIR, 'nova-music-android');
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="nova-music-android.zip"');
      res.setHeader('Content-Length', String(zipBuffer.length));
      res.send(zipBuffer);
    } catch {
      res.status(500).json({error: 'ZIP arşivi oluşturulamadı.'});
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NOVA MUSIC server running on http://0.0.0.0:${PORT}`);
  });
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZipArchive(sourceDir: string, rootFolderName: string): Buffer {
  const files = walkAndroidProjectFiles(sourceDir, sourceDir);
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const file of files) {
    const absPath = path.resolve(sourceDir, file.path);
    if (!absPath.startsWith(sourceDir + path.sep)) continue;
    const raw = fs.readFileSync(absPath);
    const compressed = zlib.deflateRawSync(raw, {level: 9});
    const entryName = Buffer.from(`${rootFolderName}/${file.path}`, 'utf8');
    const checksum = crc32(raw);

    // Local File Header (30 bytes + filename)
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0); // signature
    localHeader.writeUInt16LE(20, 4); // version needed
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    localHeader.writeUInt16LE(8, 8); // compression method: Deflate
    localHeader.writeUInt16LE(0, 10); // mod time
    localHeader.writeUInt16LE(0, 12); // mod date
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(raw.length, 22);
    localHeader.writeUInt16LE(entryName.length, 26);
    localHeader.writeUInt16LE(0, 28); // extra length

    localParts.push(localHeader, entryName, compressed);

    // Central Directory File Header (46 bytes + filename)
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0); // signature
    centralHeader.writeUInt16LE(20, 4); // version made by
    centralHeader.writeUInt16LE(20, 6); // version needed
    centralHeader.writeUInt16LE(0x0800, 8); // UTF-8 flag
    centralHeader.writeUInt16LE(8, 10); // compression method: Deflate
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(raw.length, 24);
    centralHeader.writeUInt16LE(entryName.length, 28);
    centralHeader.writeUInt16LE(0, 30); // extra length
    centralHeader.writeUInt16LE(0, 32); // comment length
    centralHeader.writeUInt16LE(0, 34); // disk number
    centralHeader.writeUInt16LE(0, 36); // internal attrs
    centralHeader.writeUInt32LE(0, 38); // external attrs
    centralHeader.writeUInt32LE(offset, 42); // relative offset of local header

    centralParts.push(centralHeader, entryName);
    offset += localHeader.length + entryName.length + compressed.length;
  }

  const centralDirBuffer = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); // EOCD signature
  eocd.writeUInt16LE(0, 4); // disk number
  eocd.writeUInt16LE(0, 6); // start disk
  eocd.writeUInt16LE(files.length, 8); // entries on disk
  eocd.writeUInt16LE(files.length, 10); // total entries
  eocd.writeUInt32LE(centralDirBuffer.length, 12); // size of central dir
  eocd.writeUInt32LE(offset, 16); // offset of central dir
  eocd.writeUInt16LE(0, 20); // comment length

  return Buffer.concat([...localParts, centralDirBuffer, eocd]);
}

void startServer();
