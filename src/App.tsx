import {
  Compass,
  Download,
  Heart,
  Home,
  Library,
  Pause,
  Play,
  Settings,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {AndroidProjectInspectorModal} from './components/AndroidProjectInspectorModal';
import {ExploreView} from './components/ExploreView';
import {FavoritesView} from './components/FavoritesView';
import {HomeView} from './components/HomeView';
import {LibraryView} from './components/LibraryView';
import {NovaLogo} from './components/NovaLogo';
import {NowPlayingModal} from './components/NowPlayingModal';
import {PlaylistPickerModal} from './components/PlaylistPickerModal';
import {OfflineIndicator, PWAInstallButton} from './components/PWAInstallButton';
import {SettingsView} from './components/SettingsView';
import {TrackArtwork} from './components/TrackArtwork';
import {CURATED_YOUTUBE_CATALOG} from './data/catalog';
import {COPY} from './data/i18n';
import {
  deleteLocalAudioBlob,
  formatDuration,
  getLocalAudioBlob,
  localStore,
  saveLocalAudioBlob,
} from './lib/localDb';
import {AppSettings, NavTab, Playlist, RepeatMode, Track} from './types';

function readAudioDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
      URL.revokeObjectURL(url);
      resolve(dur);
    };
    audio.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(0);
    };
    audio.src = url;
  });
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [settings, setSettings] = useState<AppSettings>(() => localStore.loadSettings());
  const [savedTrackMap, setSavedTrackMap] = useState<Record<string, Track>>(() =>
    localStore.loadSavedTracks(),
  );
  const [favoriteIdsList, setFavoriteIdsList] = useState<string[]>(() =>
    localStore.loadFavorites(),
  );
  const [playlists, setPlaylists] = useState<Playlist[]>(() => localStore.loadPlaylists());
  const [recentIds, setRecentIds] = useState<string[]>(() => localStore.loadRecent());
  const [searchHistory, setSearchHistory] = useState<string[]>(() =>
    localStore.loadSearchHistory(),
  );
  const [liveTrending, setLiveTrending] = useState<Track[]>([]);
  const [youtubeApiConfigured, setYoutubeApiConfigured] = useState(false);
  const [serverGithubRepo, setServerGithubRepo] = useState('');

  const [exploreQuery, setExploreQuery] = useState('');
  const [selectedLibraryPlaylistId, setSelectedLibraryPlaylistId] = useState<string | null>(null);
  const [playlistPickerTrack, setPlaylistPickerTrack] = useState<Track | null>(null);
  const [showAndroidInspector, setShowAndroidInspector] = useState(false);

  // Playback state
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [queue, setQueue] = useState<Track[]>([]);
  const [playerModalOpen, setPlayerModalOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('off');

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeObjectUrlRef = useRef<string | null>(null);

  const t = COPY[settings.language];

  // Apply dual-theme class to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStore.saveSettings(settings);
  }, [settings]);

  // Check server health & optional live YouTube trending
  useEffect(() => {
    void fetch('/api/health')
      .then((r) => r.json())
      .then((data: {youtubeApiConfigured?: boolean; githubRepo?: string}) => {
        const live = Boolean(data.youtubeApiConfigured);
        setYoutubeApiConfigured(live);
        if (data.githubRepo) setServerGithubRepo(data.githubRepo);
        if (live) {
          void fetch('/api/youtube/trending?region=TR')
            .then((r) => r.json())
            .then((resp: {items?: Track[]}) => {
              if (Array.isArray(resp.items) && resp.items.length > 0) {
                setLiveTrending(resp.items);
                setSavedTrackMap((prev) => {
                  const next = {...prev};
                  resp.items!.forEach((item) => {
                    next[item.id] = item;
                  });
                  localStore.saveSavedTracks(next);
                  return next;
                });
              }
            });
        }
      })
      .catch(() => {
        // Fallback to curated catalog seamlessly
      });
  }, []);

  // Catalog + saved track resolver
  const trackIndex = useMemo(() => {
    const map = new Map<string, Track>();
    CURATED_YOUTUBE_CATALOG.forEach((tr) => map.set(tr.id, tr));
    Object.values(savedTrackMap).forEach((tr) => map.set(tr.id, tr));
    return map;
  }, [savedTrackMap]);

  const resolveTrack = useCallback((id: string) => trackIndex.get(id), [trackIndex]);
  const favoriteIds = useMemo(() => new Set(favoriteIdsList), [favoriteIdsList]);

  const favorites = useMemo(
    () => favoriteIdsList.map((id) => trackIndex.get(id)).filter((x): x is Track => Boolean(x)),
    [favoriteIdsList, trackIndex],
  );

  const recentTracks = useMemo(
    () => recentIds.map((id) => trackIndex.get(id)).filter((x): x is Track => Boolean(x)),
    [recentIds, trackIndex],
  );

  const localTracks = useMemo(
    () =>
      Object.values(savedTrackMap)
        .filter((tr) => tr.source === 'local')
        .sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0)),
    [savedTrackMap],
  );

  const trendingTracks = liveTrending.length > 0 ? liveTrending : CURATED_YOUTUBE_CATALOG.slice(0, 6);
  const popularTracks = CURATED_YOUTUBE_CATALOG.slice(3, 10);
  const discoveredTracks = CURATED_YOUTUBE_CATALOG.slice(10, 16);

  const effectiveRepo = settings.githubRepo || serverGithubRepo;
  const directApkUrl = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(effectiveRepo || '')
    ? `https://github.com/${effectiveRepo}/releases/download/latest/nova-music.apk`
    : '';

  const registerTrack = useCallback((track: Track) => {
    setSavedTrackMap((prev) => {
      if (prev[track.id] && prev[track.id].title === track.title) return prev;
      const next = {...prev, [track.id]: track};
      localStore.saveSavedTracks(next);
      return next;
    });
  }, []);

  const recordRecent = useCallback(
    (track: Track) => {
      registerTrack(track);
      setRecentIds((prev) => {
        const next = [track.id, ...prev.filter((id) => id !== track.id)].slice(0, 30);
        localStore.saveRecent(next);
        return next;
      });
    },
    [registerTrack],
  );

  const playTrack = useCallback(
    async (track: Track, newQueue: Track[] = [track]) => {
      recordRecent(track);
      setCurrentTrack(track);
      setQueue(newQueue.length > 0 ? newQueue : [track]);

      if (track.source === 'youtube') {
        // Pause local audio before switching to official YouTube player
        if (audioRef.current) {
          audioRef.current.pause();
        }
        setIsPlaying(true);
        setPlayerModalOpen(true);
        return;
      }

      // Local audio playback via IndexedDB Blob + HTML5 Audio + Media Session API
      if (track.localFileKey && audioRef.current) {
        const blob = await getLocalAudioBlob(track.localFileKey);
        if (!blob) return;
        if (activeObjectUrlRef.current) {
          URL.revokeObjectURL(activeObjectUrlRef.current);
        }
        const objectUrl = URL.createObjectURL(blob);
        activeObjectUrlRef.current = objectUrl;
        audioRef.current.src = objectUrl;
        audioRef.current.volume = volume;
        try {
          await audioRef.current.play();
          setIsPlaying(true);
        } catch {
          setIsPlaying(false);
        }
      }
    },
    [recordRecent, volume],
  );

  const handleNext = useCallback(() => {
    if (!currentTrack || queue.length === 0) return;
    if (repeatMode === 'one' && currentTrack.source === 'local' && audioRef.current) {
      audioRef.current.currentTime = 0;
      void audioRef.current.play();
      return;
    }
    const idx = queue.findIndex((item) => item.id === currentTrack.id);
    if (shuffle && queue.length > 1) {
      const candidates = queue.filter((item) => item.id !== currentTrack.id);
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      if (pick) void playTrack(pick, queue);
      return;
    }
    if (idx >= 0 && idx < queue.length - 1) {
      void playTrack(queue[idx + 1], queue);
    } else if (repeatMode === 'all' && queue.length > 0) {
      void playTrack(queue[0], queue);
    } else {
      setIsPlaying(false);
    }
  }, [currentTrack, playTrack, queue, repeatMode, shuffle]);

  const handlePrev = useCallback(() => {
    if (!currentTrack || queue.length === 0) return;
    if (currentTrack.source === 'local' && audioRef.current && audioRef.current.currentTime > 3) {
      audioRef.current.currentTime = 0;
      return;
    }
    const idx = queue.findIndex((item) => item.id === currentTrack.id);
    if (idx > 0) {
      void playTrack(queue[idx - 1], queue);
    }
  }, [currentTrack, playTrack, queue]);

  const handleTogglePlay = useCallback(() => {
    if (!currentTrack) return;
    if (currentTrack.source === 'youtube') {
      setPlayerModalOpen(true);
      return;
    }
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      void audio.play().then(() => setIsPlaying(true));
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  }, [currentTrack]);

  // Wire Browser Media Session API for local audio lock-screen / headset / Bluetooth controls
  useEffect(() => {
    if (
      !currentTrack ||
      currentTrack.source !== 'local' ||
      !settings.notificationsEnabled ||
      !('mediaSession' in navigator)
    ) {
      return;
    }
    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentTrack.title,
      artist: currentTrack.artist,
      album: 'NOVA MUSIC',
    });
    navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
    navigator.mediaSession.setActionHandler('play', handleTogglePlay);
    navigator.mediaSession.setActionHandler('pause', handleTogglePlay);
    navigator.mediaSession.setActionHandler('previoustrack', handlePrev);
    navigator.mediaSession.setActionHandler('nexttrack', handleNext);
    navigator.mediaSession.setActionHandler('seekto', (details) => {
      if (audioRef.current && typeof details.seekTime === 'number') {
        audioRef.current.currentTime = details.seekTime;
      }
    });
  }, [currentTrack, handleNext, handlePrev, handleTogglePlay, isPlaying, settings.notificationsEnabled]);

  const toggleFavorite = useCallback(
    (track: Track) => {
      registerTrack(track);
      setFavoriteIdsList((prev) => {
        const exists = prev.includes(track.id);
        const next = exists ? prev.filter((id) => id !== track.id) : [track.id, ...prev];
        localStore.saveFavorites(next);
        return next;
      });
    },
    [registerTrack],
  );

  const importLocalFiles = useCallback(async (files: FileList) => {
    const imported: Track[] = [];
    for (const file of Array.from(files)) {
      const key = `local_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      await saveLocalAudioBlob(key, file);
      const durSec = await readAudioDuration(file);
      const ext = file.name.includes('.') ? file.name.split('.').pop()!.toUpperCase() : 'AUDIO';
      const cleanName = file.name.replace(/\.[^/.]+$/, '');
      const track: Track = {
        id: key,
        title: cleanName,
        artist: 'Yerel Kütüphane',
        thumbnail: '',
        duration: formatDuration(durSec),
        durationSec: Math.round(durSec),
        contentType: `Yerel ${ext}`,
        category: 'Yerel',
        source: 'local',
        localFileKey: key,
        fileSizeBytes: file.size,
        addedAt: Date.now(),
      };
      imported.push(track);
    }

    setSavedTrackMap((prev) => {
      const next = {...prev};
      imported.forEach((tr) => {
        next[tr.id] = tr;
      });
      localStore.saveSavedTracks(next);
      return next;
    });
  }, []);

  const deleteLocalTrack = useCallback((track: Track) => {
    if (track.localFileKey) {
      void deleteLocalAudioBlob(track.localFileKey);
    }
    setSavedTrackMap((prev) => {
      const next = {...prev};
      delete next[track.id];
      localStore.saveSavedTracks(next);
      return next;
    });
  }, []);

  const createPlaylist = useCallback((name: string) => {
    const pl: Playlist = {
      id: `pl_${Date.now()}`,
      name,
      createdAt: Date.now(),
      trackIds: [],
    };
    setPlaylists((prev) => {
      const next = [pl, ...prev];
      localStore.savePlaylists(next);
      return next;
    });
    return pl.id;
  }, []);

  const addTrackToPlaylist = useCallback(
    (playlistId: string, track: Track) => {
      registerTrack(track);
      setPlaylists((prev) => {
        const next = prev.map((pl) =>
          pl.id === playlistId && !pl.trackIds.includes(track.id)
            ? {...pl, trackIds: [...pl.trackIds, track.id]}
            : pl,
        );
        localStore.savePlaylists(next);
        return next;
      });
    },
    [registerTrack],
  );

  const navItems: Array<{id: NavTab; label: string; icon: typeof Home}> = [
    {id: 'home', label: t.nav.home, icon: Home},
    {id: 'explore', label: t.nav.explore, icon: Compass},
    {id: 'library', label: t.nav.library, icon: Library},
    {id: 'favorites', label: t.nav.favorites, icon: Heart},
    {id: 'settings', label: t.nav.settings, icon: Settings},
  ];

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-[#09090B] text-zinc-950 dark:text-zinc-100 flex flex-col md:flex-row">
      {/* Hidden HTML5 Audio Engine for Local Files */}
      <audio
        ref={audioRef}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onEnded={handleNext}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
      />

      {/* Desktop Navigation Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-64 md:fixed md:inset-y-0 border-r border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-[#0C0C0F] z-30">
        <div className="h-16 px-6 flex items-center border-b border-zinc-200 dark:border-zinc-800/80">
          <NovaLogo />
        </div>

        <nav className="flex-1 p-4 space-y-1" aria-label="Ana gezinme">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 h-11 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-600/12 text-blue-600 dark:text-blue-400'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-900'
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-zinc-200 dark:border-zinc-800/80 space-y-2">
          <PWAInstallButton language={settings.language} />
          {directApkUrl ? (
            <a
              href={directApkUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-10 px-3.5 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-xs font-medium inline-flex items-center justify-center gap-2 hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              nova-music.apk
            </a>
          ) : (
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className="w-full h-10 px-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 text-xs font-medium inline-flex items-center justify-center gap-2 hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              {settings.language === 'tr' ? 'Android APK Kurulumu' : 'Android APK Setup'}
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Canvas */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen">
        {/* Mobile Compact Header with direct PWA Install button */}
        <header className="md:hidden sticky top-0 z-30 h-14 px-4 flex items-center justify-between bg-zinc-50/90 dark:bg-[#09090B]/90 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800/80">
          <NovaLogo />
          <div className="flex items-center gap-2">
            <PWAInstallButton language={settings.language} compact />
            {directApkUrl && (
              <a
                href={directApkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-9 px-3 rounded-lg bg-zinc-900 dark:bg-zinc-800 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                APK
              </a>
            )}
          </div>
        </header>

        <main
          className={`flex-1 w-full max-w-6xl mx-auto px-4 md:px-10 pt-6 md:pt-8 ${
            currentTrack ? 'pb-40 md:pb-28' : 'pb-24 md:pb-12'
          }`}
        >
          {activeTab === 'home' && (
            <HomeView
              language={settings.language}
              trending={trendingTracks}
              popular={popularTracks}
              discovered={discoveredTracks}
              recent={recentTracks}
              favorites={favorites}
              playlists={playlists}
              favoriteIds={favoriteIds}
              resolveTrack={resolveTrack}
              onPlayTrack={(tr, q) => void playTrack(tr, q)}
              onToggleFavorite={toggleFavorite}
              onOpenPlaylistPicker={setPlaylistPickerTrack}
              onQuickSearch={(q) => {
                setExploreQuery(q);
                setActiveTab('explore');
              }}
              onOpenLibraryPlaylist={(id) => {
                setSelectedLibraryPlaylistId(id);
                setActiveTab('library');
              }}
              directApkUrl={directApkUrl}
              onOpenApkSettings={() => setActiveTab('settings')}
            />
          )}

          {activeTab === 'explore' && (
            <ExploreView
              language={settings.language}
              initialQuery={exploreQuery}
              searchHistory={searchHistory}
              favoriteIds={favoriteIds}
              youtubeApiConfigured={youtubeApiConfigured}
              onAddSearchHistory={(q) => {
                setSearchHistory((prev) => {
                  const next = [q, ...prev.filter((item) => item.toLowerCase() !== q.toLowerCase())].slice(
                    0,
                    12,
                  );
                  localStore.saveSearchHistory(next);
                  return next;
                });
              }}
              onClearSearchHistory={() => {
                setSearchHistory([]);
                localStore.saveSearchHistory([]);
              }}
              onPlayTrack={(tr, q) => void playTrack(tr, q)}
              onToggleFavorite={toggleFavorite}
              onOpenPlaylistPicker={setPlaylistPickerTrack}
              onRegisterExternalTrack={registerTrack}
            />
          )}

          {activeTab === 'library' && (
            <LibraryView
              language={settings.language}
              localTracks={localTracks}
              playlists={playlists}
              recentTracks={recentTracks}
              favoriteIds={favoriteIds}
              selectedPlaylistId={selectedLibraryPlaylistId}
              resolveTrack={resolveTrack}
              onSelectPlaylist={setSelectedLibraryPlaylistId}
              onImportLocalFiles={importLocalFiles}
              onDeleteLocalTrack={deleteLocalTrack}
              onCreatePlaylist={createPlaylist}
              onRenamePlaylist={(id, name) => {
                setPlaylists((prev) => {
                  const next = prev.map((pl) => (pl.id === id ? {...pl, name} : pl));
                  localStore.savePlaylists(next);
                  return next;
                });
              }}
              onDeletePlaylist={(id) => {
                if (selectedLibraryPlaylistId === id) setSelectedLibraryPlaylistId(null);
                setPlaylists((prev) => {
                  const next = prev.filter((pl) => pl.id !== id);
                  localStore.savePlaylists(next);
                  return next;
                });
              }}
              onRemoveTrackFromPlaylist={(playlistId, trackId) => {
                setPlaylists((prev) => {
                  const next = prev.map((pl) =>
                    pl.id === playlistId
                      ? {...pl, trackIds: pl.trackIds.filter((id) => id !== trackId)}
                      : pl,
                  );
                  localStore.savePlaylists(next);
                  return next;
                });
              }}
              onPlayTrack={(tr, q) => void playTrack(tr, q)}
              onToggleFavorite={toggleFavorite}
            />
          )}

          {activeTab === 'favorites' && (
            <FavoritesView
              language={settings.language}
              favorites={favorites}
              onPlayTrack={(tr, q) => void playTrack(tr, q)}
              onToggleFavorite={toggleFavorite}
              onOpenPlaylistPicker={setPlaylistPickerTrack}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              settings={settings}
              localTrackCount={localTracks.length}
              serverGithubRepo={serverGithubRepo}
              onUpdateSettings={setSettings}
              onClearCache={() => {
                setSearchHistory([]);
                localStore.saveSearchHistory([]);
              }}
              onOpenAndroidInspector={() => setShowAndroidInspector(true)}
            />
          )}
        </main>
      </div>

      {/* Persistent Docked Mini Player Bar */}
      {currentTrack && !playerModalOpen && (
        <div className="fixed left-0 right-0 bottom-16 md:bottom-0 md:left-64 z-40 bg-white/95 dark:bg-[#121216]/95 backdrop-blur-md border-t border-zinc-200 dark:border-zinc-800 px-4 md:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setPlayerModalOpen(true)}
            className="flex items-center gap-3 min-w-0 flex-1 text-left"
          >
            <TrackArtwork
              src={currentTrack.thumbnail}
              alt={currentTrack.title}
              size="sm"
              className="w-10 h-10 rounded-lg"
            />
            <div className="min-w-0">
              <div className="text-sm font-medium text-zinc-950 dark:text-white truncate">
                {currentTrack.title}
              </div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                {currentTrack.artist} · {currentTrack.contentType}
              </div>
            </div>
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handlePrev}
              className="hidden sm:flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800"
              aria-label="Önceki"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleTogglePlay}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-blue-600 hover:bg-blue-500 text-white"
              aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
            >
              {isPlaying && currentTrack.source === 'local' ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4 ml-0.5 fill-current" />
              )}
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800"
              aria-label="Sonraki"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Mobile 5-Tab Bottom Navigation Bar */}
      <nav
        aria-label="Mobil alt menü"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-[#0C0C0F]/95 backdrop-blur-md border-t border-zinc-200 dark:border-zinc-800 grid grid-cols-5 items-center"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors ${
                active ? 'text-blue-600 dark:text-blue-400' : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium leading-none truncate max-w-full px-1">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      <NowPlayingModal
        open={playerModalOpen}
        track={currentTrack}
        queue={queue}
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        volume={volume}
        shuffle={shuffle}
        repeatMode={repeatMode}
        isFavorite={Boolean(currentTrack && favoriteIds.has(currentTrack.id))}
        onClose={() => setPlayerModalOpen(false)}
        onTogglePlay={handleTogglePlay}
        onSeek={(sec) => {
          if (audioRef.current) {
            audioRef.current.currentTime = sec;
            setCurrentTime(sec);
          }
        }}
        onVolumeChange={(val) => {
          setVolume(val);
          if (audioRef.current) audioRef.current.volume = val;
        }}
        onNext={handleNext}
        onPrev={handlePrev}
        onToggleShuffle={() => setShuffle((s) => !s)}
        onCycleRepeat={() =>
          setRepeatMode((m) => (m === 'off' ? 'all' : m === 'all' ? 'one' : 'off'))
        }
        onToggleFavorite={toggleFavorite}
        onOpenPlaylistPicker={setPlaylistPickerTrack}
        onSelectFromQueue={(tr) => void playTrack(tr, queue)}
        onYouTubePlayState={setIsPlaying}
        labels={t.player}
      />

      <PlaylistPickerModal
        track={playlistPickerTrack}
        playlists={playlists}
        onClose={() => setPlaylistPickerTrack(null)}
        onAddTrack={addTrackToPlaylist}
        onCreateAndAdd={(name, tr) => {
          const newId = createPlaylist(name);
          addTrackToPlaylist(newId, tr);
        }}
        labels={{
          title: t.player.addToPlaylist,
          newPlaylist: t.library.newPlaylist,
          create: t.library.create,
          tracksCount: t.library.tracksCount,
        }}
      />

      <AndroidProjectInspectorModal
        open={showAndroidInspector}
        onClose={() => setShowAndroidInspector(false)}
        language={settings.language}
      />

      <OfflineIndicator language={settings.language} />
    </div>
  );
}
