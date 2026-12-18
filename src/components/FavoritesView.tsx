import {Heart, ListPlus, Play} from 'lucide-react';
import {COPY} from '../data/i18n';
import {Track} from '../types';
import {TrackArtwork} from './TrackArtwork';

interface FavoritesViewProps {
  language: 'tr' | 'en';
  favorites: Track[];
  onPlayTrack: (track: Track, queue: Track[]) => void;
  onToggleFavorite: (track: Track) => void;
  onOpenPlaylistPicker: (track: Track) => void;
}

export function FavoritesView({
  language,
  favorites,
  onPlayTrack,
  onToggleFavorite,
  onOpenPlaylistPicker,
}: FavoritesViewProps) {
  const t = COPY[language];

  return (
    <div className="space-y-8 pb-10">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-zinc-950 dark:text-white tracking-tight">
            {t.favorites.title}
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono-num mt-1">
            {favorites.length} {t.library.tracksCount}
          </p>
        </div>

        {favorites.length > 0 && (
          <button
            type="button"
            onClick={() => onPlayTrack(favorites[0], favorites)}
            className="h-11 px-5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" />
            {t.favorites.playAll}
          </button>
        )}
      </div>

      {favorites.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800/80 text-center">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">{t.favorites.empty}</p>
        </div>
      ) : (
        <div className="divide-y divide-zinc-200 dark:divide-zinc-800/80 border-t border-b border-zinc-200 dark:border-zinc-800/80">
          {favorites.map((track) => (
            <div
              key={track.id}
              className="flex items-center gap-4 py-3.5 px-2 hover:bg-zinc-100/80 dark:hover:bg-zinc-900/60 transition-colors"
            >
              <button
                type="button"
                onClick={() => onPlayTrack(track, favorites)}
                className="flex-1 min-w-0 flex items-center gap-3.5 text-left"
              >
                <TrackArtwork src={track.thumbnail} alt={track.title} size="sm" className="w-12 h-12 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-zinc-950 dark:text-white truncate">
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
                  onClick={() => onOpenPlaylistPicker(track)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
                  aria-label="Listeye ekle"
                >
                  <ListPlus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleFavorite(track)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
                  aria-label="Favoriden çıkar"
                >
                  <Heart className="w-4 h-4 fill-blue-500 text-blue-500" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
