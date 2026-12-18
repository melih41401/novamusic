import {Download, Heart, Headphones, ListMusic, ListPlus, Play, Radio, Search, Trophy} from 'lucide-react';
import {useState} from 'react';
import {HERO_STAGE_IMAGE} from '../data/catalog';
import {COPY} from '../data/i18n';
import {LeaderboardEntry} from '../lib/leaderboardService';
import {Playlist, Track} from '../types';
import {TrackArtwork} from './TrackArtwork';

interface HomeViewProps {
  language: 'tr' | 'en';
  trending: Track[];
  streamTracks: Track[];
  radioStations: Track[];
  popular: Track[];
  discovered: Track[];
  recent: Track[];
  favorites: Track[];
  playlists: Playlist[];
  favoriteIds: Set<string>;
  topListeners: LeaderboardEntry[];
  resolveTrack: (id: string) => Track | undefined;
  onPlayTrack: (track: Track, queue: Track[]) => void;
  onToggleFavorite: (track: Track) => void;
  onOpenPlaylistPicker: (track: Track) => void;
  onQuickSearch: (query: string) => void;
  onOpenLibraryPlaylist: (playlistId: string) => void;
  directApkUrl: string;
  onOpenApkSettings: () => void;
  onOpenTopList: () => void;
}

export function HomeView({
  language,
  trending,
  streamTracks,
  radioStations,
  popular,
  discovered,
  recent,
  favorites,
  playlists,
  favoriteIds,
  topListeners,
  resolveTrack,
  onPlayTrack,
  onToggleFavorite,
  onOpenPlaylistPicker,
  onQuickSearch,
  onOpenLibraryPlaylist,
  directApkUrl,
  onOpenApkSettings,
  onOpenTopList,
}: HomeViewProps) {
  const t = COPY[language];
  const [query, setQuery] = useState('');

  const hour = new Date().getHours();
  const greeting =
    hour >= 5 && hour < 12
      ? t.greetings.morning
      : hour >= 12 && hour < 18
        ? t.greetings.afternoon
        : t.greetings.evening;

  const spotlight = trending[0] || popular[0];

  return (
    <div className="space-y-12 pb-10">
      {/* Editorial Dark Stage Hero */}
      <section className="relative rounded-3xl overflow-hidden border border-zinc-200 dark:border-zinc-800/80 min-h-[290px] md:min-h-[340px] flex items-end">
        <img
          src={HERO_STAGE_IMAGE}
          alt="NOVA MUSIC Studio Stage"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/60 to-black/25" />

        <div className="relative z-10 w-full p-6 md:p-10 space-y-6">
          <div className="max-w-2xl space-y-2">
            <h1 className="font-display text-3xl md:text-5xl font-bold tracking-tight text-white [text-wrap:balance]">
              {greeting}
            </h1>
            <p className="text-sm md:text-base text-zinc-200 max-w-xl leading-relaxed">
              {t.home.subtitle}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 max-w-2xl">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onQuickSearch(query);
              }}
              className="flex-1 flex items-center gap-2.5 px-4 h-12 rounded-xl bg-black/60 backdrop-blur-md border border-white/15 focus-within:border-blue-400 transition-colors"
            >
              <Search className="w-4 h-4 text-zinc-300 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.home.searchPlaceholder}
                className="w-full bg-transparent text-sm text-white placeholder:text-zinc-400 focus:outline-none"
              />
            </form>

            {spotlight && (
              <button
                type="button"
                onClick={() => onPlayTrack(spotlight, trending)}
                className="h-12 px-5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4 fill-current" />
                {t.home.playNow}
              </button>
            )}

            {directApkUrl ? (
              <a
                href={directApkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-12 px-4 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/15 text-white text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4" />
                {language === 'tr' ? 'APK İndir' : 'Download APK'}
              </a>
            ) : (
              <button
                type="button"
                onClick={onOpenApkSettings}
                className="h-12 px-4 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/15 text-white text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4" />
                {language === 'tr' ? 'Android APK' : 'Android APK'}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Top Listeners Preview Strip */}
      <section className="rounded-2xl p-5 bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800/80 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-blue-500 shrink-0" />
            <h2 className="font-display text-lg font-semibold text-zinc-950 dark:text-white tracking-tight">
              {language === 'tr' ? 'Top Dinleyiciler' : 'Top Listeners'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onOpenTopList}
            className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
          >
            {language === 'tr' ? 'Tüm Top List' : 'View Full Top List'}
          </button>
        </div>

        {topListeners.length === 0 ? (
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {language === 'tr'
              ? 'Google hesabınla giriş yap ve dinlediğin şarkılarla canlı sıralamada 1. sıraya yerleş.'
              : 'Sign in with Google and climb the live listening leaderboard.'}
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {topListeners.slice(0, 3).map((entry, idx) => (
              <button
                key={entry.uid}
                type="button"
                onClick={onOpenTopList}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200/80 dark:border-zinc-800/70 hover:border-blue-500/50 text-left transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono-num text-xs font-semibold text-blue-600 dark:text-blue-400 shrink-0">
                    #{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-zinc-950 dark:text-white truncate">
                      {entry.displayName}
                    </div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                      {entry.lastTrackTitle || (language === 'tr' ? 'Aktif dinleyici' : 'Active listener')}
                    </div>
                  </div>
                </div>
                <span className="font-mono-num text-sm font-bold text-zinc-950 dark:text-white shrink-0">
                  {entry.totalPlays}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Background-Ready Online Direct Audio Streams (Audius) */}
      {streamTracks.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Headphones className="w-4 h-4 text-blue-500 shrink-0" />
                <h2 className="font-display text-xl font-semibold text-zinc-950 dark:text-white tracking-tight">
                  {language === 'tr' ? 'Arka Plan & Ekran Kapalı Müzik' : 'Background & Screen-Off Music'}
                </h2>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                {language === 'tr'
                  ? 'Doğrudan ses akışı — ekran kilitlendiğinde veya başka uygulamaya geçtiğinizde kesintisiz çalar.'
                  : 'Direct audio streams — plays continuously with screen locked or in other apps.'}
              </p>
            </div>
          </div>
          <TrackGridSection
            title=""
            tracks={streamTracks.slice(0, 5)}
            favoriteIds={favoriteIds}
            onPlayTrack={onPlayTrack}
            onToggleFavorite={onToggleFavorite}
            onOpenPlaylistPicker={onOpenPlaylistPicker}
          />
        </section>
      )}

      {/* Live Radio Stations (Background & Lock-Screen Ready) */}
      {radioStations.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-blue-500 shrink-0" />
            <h2 className="font-display text-xl font-semibold text-zinc-950 dark:text-white tracking-tight">
              {language === 'tr' ? 'Canlı Radyo · Arka Plan Destekli' : 'Live Radio · Background Ready'}
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {radioStations.slice(0, 8).map((station) => (
              <button
                key={station.id}
                type="button"
                onClick={() => onPlayTrack(station, radioStations)}
                className="group p-3.5 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800/80 hover:border-blue-500/50 flex items-center gap-3 text-left transition-colors"
              >
                <div className="relative w-12 h-12 rounded-xl overflow-hidden shrink-0">
                  <TrackArtwork src={station.thumbnail} alt={station.title} size="sm" className="w-full h-full" />
                  <span className="absolute inset-0 bg-black/0 group-hover:bg-black/45 transition-colors flex items-center justify-center">
                    <Play className="w-4 h-4 text-white fill-current opacity-0 group-hover:opacity-100 transition-opacity" />
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-zinc-950 dark:text-white truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                    {station.title}
                  </div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                    {station.artist} · CANLI
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Recently Played */}
      {recent.length > 0 && (
        <TrackGridSection
          title={t.home.recent}
          tracks={recent.slice(0, 5)}
          favoriteIds={favoriteIds}
          onPlayTrack={onPlayTrack}
          onToggleFavorite={onToggleFavorite}
          onOpenPlaylistPicker={onOpenPlaylistPicker}
        />
      )}

      {/* Trending Music */}
      <TrackGridSection
        title={t.home.trending}
        tracks={trending.slice(0, 5)}
        favoriteIds={favoriteIds}
        onPlayTrack={onPlayTrack}
        onToggleFavorite={onToggleFavorite}
        onOpenPlaylistPicker={onOpenPlaylistPicker}
      />

      {/* Popular Tracks (Dense Editorial List) */}
      <section className="space-y-4">
        <h2 className="font-display text-xl md:text-2xl font-semibold text-zinc-950 dark:text-white tracking-tight">
          {t.home.popular}
        </h2>
        <div className="divide-y divide-zinc-200 dark:divide-zinc-800/80 border-t border-b border-zinc-200 dark:border-zinc-800/80">
          {popular.slice(0, 6).map((track, idx) => {
            const isFav = favoriteIds.has(track.id);
            return (
              <div
                key={track.id}
                className="group flex items-center gap-4 py-3 px-2 hover:bg-zinc-100/80 dark:hover:bg-zinc-900/60 transition-colors"
              >
                <span className="w-6 text-right text-xs font-mono-num text-zinc-400 dark:text-zinc-500 shrink-0">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  onClick={() => onPlayTrack(track, popular)}
                  className="flex-1 min-w-0 flex items-center gap-3.5 text-left"
                >
                  <TrackArtwork src={track.thumbnail} alt={track.title} size="sm" className="w-12 h-12 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-zinc-950 dark:text-white truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {track.title}
                    </div>
                    <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                      {track.artist} · {track.contentType}
                    </div>
                  </div>
                </button>
                <span className="hidden sm:inline text-xs font-mono-num text-zinc-500 dark:text-zinc-400 shrink-0">
                  {track.duration}
                </span>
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
      </section>

      {/* Newly Discovered */}
      <TrackGridSection
        title={t.home.discovered}
        tracks={discovered.slice(0, 5)}
        favoriteIds={favoriteIds}
        onPlayTrack={onPlayTrack}
        onToggleFavorite={onToggleFavorite}
        onOpenPlaylistPicker={onOpenPlaylistPicker}
      />

      {/* Favorites + Playlists Split Row */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* User Playlists */}
        <div className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-zinc-950 dark:text-white tracking-tight">
            {t.home.playlists}
          </h2>
          <div className="space-y-2.5">
            {playlists.slice(0, 4).map((pl) => {
              const tracks = pl.trackIds.map(resolveTrack).filter((x): x is Track => Boolean(x));
              return (
                <div
                  key={pl.id}
                  className="flex items-center justify-between gap-4 p-3.5 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800/80 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onOpenLibraryPlaylist(pl.id)}
                    className="flex items-center gap-3.5 min-w-0 flex-1 text-left"
                  >
                    <div className="w-12 h-12 rounded-xl bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center text-blue-500 shrink-0 overflow-hidden">
                      {tracks[0] ? (
                        <TrackArtwork src={tracks[0].thumbnail} alt={pl.name} size="sm" className="w-full h-full" />
                      ) : (
                        <ListMusic className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-zinc-950 dark:text-white truncate">
                        {pl.name}
                      </div>
                      <div className="text-xs text-zinc-500 dark:text-zinc-400 font-mono-num mt-0.5">
                        {tracks.length} {t.library.tracksCount}
                      </div>
                    </div>
                  </button>
                  {tracks.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onPlayTrack(tracks[0], tracks)}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-blue-600 hover:text-white text-zinc-700 dark:text-zinc-300 transition-colors shrink-0"
                      aria-label={`${pl.name} oynat`}
                    >
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Favorites Preview */}
        <div className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-zinc-950 dark:text-white tracking-tight">
            {t.home.favorites}
          </h2>
          {favorites.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">{t.favorites.empty}</p>
          ) : (
            <div className="space-y-2.5">
              {favorites.slice(0, 4).map((track) => (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => onPlayTrack(track, favorites)}
                  className="w-full flex items-center gap-3.5 p-3 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800/80 hover:border-zinc-300 dark:hover:border-zinc-700 text-left transition-colors"
                >
                  <TrackArtwork src={track.thumbnail} alt={track.title} size="sm" className="w-12 h-12 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-zinc-950 dark:text-white truncate">
                      {track.title}
                    </div>
                    <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                      {track.artist} · <span className="font-mono-num">{track.duration}</span>
                    </div>
                  </div>
                  <Heart className="w-4 h-4 fill-blue-500 text-blue-500 shrink-0 mr-1" />
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

interface TrackGridSectionProps {
  title: string;
  tracks: Track[];
  favoriteIds: Set<string>;
  onPlayTrack: (track: Track, queue: Track[]) => void;
  onToggleFavorite: (track: Track) => void;
  onOpenPlaylistPicker: (track: Track) => void;
}

function TrackGridSection({
  title,
  tracks,
  favoriteIds,
  onPlayTrack,
  onToggleFavorite,
  onOpenPlaylistPicker,
}: TrackGridSectionProps) {
  return (
    <section className="space-y-4">
      {title && (
        <h2 className="font-display text-xl md:text-2xl font-semibold text-zinc-950 dark:text-white tracking-tight">
          {title}
        </h2>
      )}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
        {tracks.map((track) => {
          const isFav = favoriteIds.has(track.id);
          return (
            <div key={track.id} className="group flex flex-col">
              <div className="relative aspect-square rounded-2xl overflow-hidden bg-zinc-200 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 mb-3">
                <button
                  type="button"
                  onClick={() => onPlayTrack(track, tracks)}
                  className="w-full h-full block text-left"
                  aria-label={`${track.title} oynat`}
                >
                  <TrackArtwork
                    src={track.thumbnail}
                    alt={track.title}
                    size="md"
                    className="w-full h-full transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/35 transition-colors flex items-end justify-end p-3">
                    <span className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all shadow-lg">
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    </span>
                  </div>
                </button>
              </div>
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onPlayTrack(track, tracks)}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="text-sm font-semibold text-zinc-950 dark:text-white truncate">
                    {track.title}
                  </div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                    {track.artist} · <span className="font-mono-num">{track.duration}</span>
                  </div>
                </button>
                <div className="flex items-center shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(track)}
                    className="p-1.5 text-zinc-400 hover:text-blue-500 transition-colors"
                    aria-label="Favori"
                  >
                    <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-blue-500 text-blue-500' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenPlaylistPicker(track)}
                    className="p-1.5 text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors"
                    aria-label="Listeye ekle"
                  >
                    <ListPlus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
