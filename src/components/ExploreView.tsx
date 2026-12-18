import {Clock, Headphones, Heart, Info, Link2, ListPlus, Play, Search, Trash2} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {CURATED_YOUTUBE_CATALOG, MUSIC_CATEGORIES} from '../data/catalog';
import {COPY} from '../data/i18n';
import {Track} from '../types';
import {TrackArtwork} from './TrackArtwork';

interface ExploreViewProps {
  language: 'tr' | 'en';
  initialQuery: string;
  searchHistory: string[];
  favoriteIds: Set<string>;
  youtubeApiConfigured: boolean;
  defaultStreamTracks: Track[];
  defaultRadioStations: Track[];
  onAddSearchHistory: (q: string) => void;
  onClearSearchHistory: () => void;
  onPlayTrack: (track: Track, queue: Track[]) => void;
  onToggleFavorite: (track: Track) => void;
  onOpenPlaylistPicker: (track: Track) => void;
  onRegisterExternalTrack: (track: Track) => void;
}

function looksLikeYouTubeUrl(input: string): boolean {
  const s = input.trim();
  return /youtube\.com|youtu\.be/i.test(s) || /^[A-Za-z0-9_-]{11}$/.test(s);
}

export function ExploreView({
  language,
  initialQuery,
  searchHistory,
  favoriteIds,
  youtubeApiConfigured,
  defaultStreamTracks,
  defaultRadioStations,
  onAddSearchHistory,
  onClearSearchHistory,
  onPlayTrack,
  onToggleFavorite,
  onOpenPlaylistPicker,
  onRegisterExternalTrack,
}: ExploreViewProps) {
  const t = COPY[language];
  const [query, setQuery] = useState(initialQuery);
  const [sourceFilter, setSourceFilter] = useState<'all' | 'stream' | 'youtube'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('Tümü');
  const [ytResults, setYtResults] = useState<Track[]>(CURATED_YOUTUBE_CATALOG);
  const [streamResults, setStreamResults] = useState<Track[]>([
    ...defaultStreamTracks,
    ...defaultRadioStations,
  ]);
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchMode, setSearchMode] = useState<'live' | 'curated'>(
    youtubeApiConfigured ? 'live' : 'curated',
  );

  useEffect(() => {
    if (!hasSearched) {
      setStreamResults([...defaultStreamTracks, ...defaultRadioStations]);
    }
  }, [defaultRadioStations, defaultStreamTracks, hasSearched]);

  const runSearch = async (raw: string) => {
    const cleaned = raw.trim();
    setError(null);
    if (!cleaned) {
      setHasSearched(false);
      setYtResults(CURATED_YOUTUBE_CATALOG);
      setStreamResults([...defaultStreamTracks, ...defaultRadioStations]);
      return;
    }

    setHasSearched(true);
    onAddSearchHistory(cleaned);
    setLoading(true);

    try {
      // Support pasting any official YouTube video URL or 11-char ID directly
      if (looksLikeYouTubeUrl(cleaned)) {
        const resp = await fetch(`/api/youtube/oembed?url=${encodeURIComponent(cleaned)}`);
        const data = (await resp.json()) as {track?: Track; error?: string};
        if (resp.ok && data.track) {
          onRegisterExternalTrack(data.track);
          setYtResults([data.track]);
          setStreamResults([]);
          setSourceFilter('youtube');
          onPlayTrack(data.track, [data.track]);
          setLoading(false);
          return;
        }
        setError(data.error || 'YouTube bağlantısı çözümlenemedi.');
        setLoading(false);
        return;
      }

      const [streamResp, ytResp] = await Promise.allSettled([
        fetch(`/api/stream/search?q=${encodeURIComponent(cleaned)}`).then((r) => r.json()),
        fetch(`/api/youtube/search?q=${encodeURIComponent(cleaned)}`).then((r) => r.json()),
      ]);

      if (streamResp.status === 'fulfilled') {
        const sData = streamResp.value as {tracks?: Track[]; stations?: Track[]};
        const combinedStreams = [
          ...(Array.isArray(sData.tracks) ? sData.tracks : []),
          ...(Array.isArray(sData.stations) ? sData.stations : []),
        ];
        combinedStreams.forEach(onRegisterExternalTrack);
        setStreamResults(combinedStreams);
      } else {
        setStreamResults([]);
      }

      if (ytResp.status === 'fulfilled') {
        const data = ytResp.value as {
          mode?: 'live' | 'curated' | 'error';
          items?: Track[];
          error?: string;
        };
        if (data.mode === 'live' && Array.isArray(data.items)) {
          setSearchMode('live');
          data.items.forEach(onRegisterExternalTrack);
          setYtResults(data.items);
        } else if (data.mode === 'error') {
          setError(data.error || 'YouTube araması sırasında hata oluştu.');
          setYtResults([]);
        } else {
          setSearchMode('curated');
          const lower = cleaned.toLowerCase();
          setYtResults(
            CURATED_YOUTUBE_CATALOG.filter(
              (item) =>
                item.title.toLowerCase().includes(lower) ||
                item.artist.toLowerCase().includes(lower) ||
                item.category.toLowerCase().includes(lower),
            ),
          );
        }
      }
    } catch {
      setError('Sunucu bağlantısı kurulamadı.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      void runSearch(initialQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  const combinedResults = useMemo(() => {
    if (sourceFilter === 'stream') return streamResults;
    if (sourceFilter === 'youtube') return ytResults;
    // Show background-capable streams first so phone screen-off listening is always 1 tap away
    return [...streamResults, ...ytResults];
  }, [sourceFilter, streamResults, ytResults]);

  const displayedResults =
    selectedCategory === 'Tümü'
      ? combinedResults
      : combinedResults.filter((item) => item.category.toLowerCase() === selectedCategory.toLowerCase());

  return (
    <div className="space-y-8 pb-10">
      <div className="space-y-4">
        <h1 className="font-display text-2xl md:text-3xl font-bold text-zinc-950 dark:text-white tracking-tight">
          {t.explore.title}
        </h1>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runSearch(query);
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="flex-1 flex items-center gap-3 px-4 h-12 rounded-xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 focus-within:border-blue-500 transition-colors">
            {looksLikeYouTubeUrl(query) ? (
              <Link2 className="w-4 h-4 text-blue-500 shrink-0" />
            ) : (
              <Search className="w-4 h-4 text-zinc-400 shrink-0" />
            )}
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.explore.searchPlaceholder}
              className="w-full bg-transparent text-sm text-zinc-950 dark:text-white placeholder:text-zinc-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="h-12 px-6 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            {looksLikeYouTubeUrl(query) ? t.explore.urlButton : t.explore.searchButton}
          </button>
        </form>

        {/* Source Filter Tabs (Background Audio Streams vs YouTube) */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {(
            [
              {
                id: 'all',
                label: language === 'tr' ? 'Tümü' : 'All',
              },
              {
                id: 'stream',
                label:
                  language === 'tr'
                    ? `Arka Plan Ses Akışı (${streamResults.length})`
                    : `Background Audio (${streamResults.length})`,
              },
              {
                id: 'youtube',
                label: `YouTube (${ytResults.length})`,
              },
            ] as const
          ).map((tab) => {
            const active = sourceFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSourceFilter(tab.id)}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'bg-zinc-200/70 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800'
                }`}
              >
                {tab.id === 'stream' && <Headphones className="w-3.5 h-3.5" />}
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Category Filter Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {MUSIC_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-zinc-950 text-white dark:bg-white dark:text-zinc-950'
                    : 'bg-zinc-200/70 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Honest API Status Info */}
        <div className="flex items-start gap-2.5 text-xs text-zinc-600 dark:text-zinc-400">
          <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            {sourceFilter === 'stream'
              ? language === 'tr'
                ? 'Arka Plan Ses Akışı (Audius ve Canlı Radyo) parçaları telefon ekranı kapalıyken ve başka uygulamalardayken kesintisiz çalar.'
                : 'Background Audio streams (Audius & Live Radio) continue playing with screen locked or in other apps.'
              : searchMode === 'live'
                ? t.explore.liveNotice
                : t.explore.curatedNotice}
          </p>
        </div>
      </div>

      {/* Search History */}
      {searchHistory.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-200">
              {t.explore.history}
            </h2>
            <button
              type="button"
              onClick={onClearSearchHistory}
              className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {t.explore.clearHistory}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {searchHistory.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setQuery(item);
                  void runSearch(item);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg bg-zinc-200/60 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-blue-500 transition-colors"
              >
                <Clock className="w-3 h-3 opacity-60" />
                {item}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Results List */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-zinc-950 dark:text-white">
            {query.trim() ? t.explore.results : t.explore.recommended}
          </h2>
          <span className="text-xs font-mono-num text-zinc-500 dark:text-zinc-400">
            {displayedResults.length}
          </span>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-sm text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-12 flex items-center justify-center">
            <div className="w-6 h-6 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
          </div>
        ) : displayedResults.length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400 py-8">{t.explore.noResults}</p>
        ) : (
          <div className="divide-y divide-zinc-200 dark:divide-zinc-800/80 border-t border-b border-zinc-200 dark:border-zinc-800/80">
            {displayedResults.map((track) => {
              const isFav = favoriteIds.has(track.id);
              return (
                <div
                  key={track.id}
                  className="group flex items-center gap-4 py-3.5 px-2 hover:bg-zinc-100/80 dark:hover:bg-zinc-900/60 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onPlayTrack(track, displayedResults)}
                    className="flex-1 min-w-0 flex items-center gap-4 text-left"
                  >
                    <div className="relative w-16 h-12 sm:w-20 sm:h-12 rounded-xl overflow-hidden shrink-0">
                      <TrackArtwork src={track.thumbnail} alt={track.title} size="sm" className="w-full h-full" />
                      <span className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center">
                        <Play className="w-4 h-4 text-white fill-current opacity-0 group-hover:opacity-100 transition-opacity" />
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-zinc-950 dark:text-white truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                        {track.title}
                      </div>
                      <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                        {track.artist} · {track.contentType} ·{' '}
                        <span className="font-mono-num">{track.duration}</span>
                      </div>
                    </div>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(track)}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
                      aria-label="Favori"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          isFav ? 'fill-blue-500 text-blue-500' : 'text-zinc-500 dark:text-zinc-400'
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenPlaylistPicker(track)}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
                      aria-label="Listeye ekle"
                    >
                      <ListPlus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
