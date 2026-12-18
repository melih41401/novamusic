import {
  Check,
  Edit3,
  FolderPlus,
  Heart,
  ListMusic,
  Play,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {useRef, useState} from 'react';
import {COPY} from '../data/i18n';
import {Playlist, Track} from '../types';
import {TrackArtwork} from './TrackArtwork';

interface LibraryViewProps {
  language: 'tr' | 'en';
  localTracks: Track[];
  playlists: Playlist[];
  recentTracks: Track[];
  favoriteIds: Set<string>;
  selectedPlaylistId: string | null;
  resolveTrack: (id: string) => Track | undefined;
  onSelectPlaylist: (id: string | null) => void;
  onImportLocalFiles: (files: FileList) => Promise<void>;
  onDeleteLocalTrack: (track: Track) => void;
  onCreatePlaylist: (name: string) => void;
  onRenamePlaylist: (id: string, name: string) => void;
  onDeletePlaylist: (id: string) => void;
  onRemoveTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  onPlayTrack: (track: Track, queue: Track[]) => void;
  onToggleFavorite: (track: Track) => void;
}

export function LibraryView({
  language,
  localTracks,
  playlists,
  recentTracks,
  favoriteIds,
  selectedPlaylistId,
  resolveTrack,
  onSelectPlaylist,
  onImportLocalFiles,
  onDeleteLocalTrack,
  onCreatePlaylist,
  onRenamePlaylist,
  onDeletePlaylist,
  onRemoveTrackFromPlaylist,
  onPlayTrack,
  onToggleFavorite,
}: LibraryViewProps) {
  const t = COPY[language];
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingPlaylistId, setEditingPlaylistId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const totalLocalMb = (
    localTracks.reduce((acc, tr) => acc + (tr.fileSizeBytes || 0), 0) /
    (1024 * 1024)
  ).toFixed(1);

  const activePlaylist = playlists.find((p) => p.id === selectedPlaylistId) || null;
  const activePlaylistTracks = activePlaylist
    ? activePlaylist.trackIds.map(resolveTrack).filter((x): x is Track => Boolean(x))
    : [];

  return (
    <div className="space-y-10 pb-10">
      {/* Header + Primary Actions */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-zinc-950 dark:text-white tracking-tight">
            {t.library.title}
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">{t.library.localFormats}</p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="audio/*,.mp3,.flac,.wav,.aac,.ogg,.m4a,.opus,.webm"
            className="hidden"
            onChange={async (e) => {
              const files = e.target.files;
              if (!files || files.length === 0) return;
              setImportError(null);
              setImporting(true);
              try {
                await onImportLocalFiles(files);
              } catch {
                setImportError(
                  language === 'tr'
                    ? 'Ses dosyası çevrimdışı depolamaya kaydedilemedi. Cihaz hafızasını kontrol edip tekrar deneyin.'
                    : 'Could not save audio file to offline storage. Please check available device space.',
                );
              } finally {
                setImporting(false);
                e.target.value = '';
              }
            }}
          />
          <button
            type="button"
            disabled={importing}
            onClick={() => fileInputRef.current?.click()}
            className="h-11 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            {importing ? 'Yükleniyor...' : t.library.addLocal}
          </button>

          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="h-11 px-4 rounded-xl bg-zinc-200/80 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <FolderPlus className="w-4 h-4" />
            {t.library.newPlaylist}
          </button>
        </div>
      </div>

      {/* Inline Create Playlist Form */}
      {showCreateForm && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newPlaylistName.trim()) return;
            onCreatePlaylist(newPlaylistName.trim());
            setNewPlaylistName('');
            setShowCreateForm(false);
          }}
          className="flex flex-col sm:flex-row gap-2.5 p-4 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800"
        >
          <input
            type="text"
            value={newPlaylistName}
            onChange={(e) => setNewPlaylistName(e.target.value)}
            placeholder={t.library.newPlaylist}
            autoFocus
            className="flex-1 px-3.5 py-2.5 text-sm rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-950 dark:text-white placeholder:text-zinc-500 focus:outline-none focus:border-blue-500"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              {t.library.create}
            </button>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="px-4 py-2.5 rounded-xl bg-zinc-200 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 text-xs font-medium"
            >
              {t.library.cancel}
            </button>
          </div>
        </form>
      )}

      {/* Playlists Section */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-zinc-950 dark:text-white">
          {t.library.playlistsTitle} ({playlists.length})
        </h2>

        {playlists.length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">{t.library.emptyPlaylists}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {playlists.map((pl) => {
              const tracks = pl.trackIds.map(resolveTrack).filter((x): x is Track => Boolean(x));
              const isSelected = pl.id === selectedPlaylistId;
              const isEditing = editingPlaylistId === pl.id;

              return (
                <div
                  key={pl.id}
                  className={`p-4 rounded-2xl bg-white dark:bg-[#121216] border transition-colors ${
                    isSelected
                      ? 'border-blue-500'
                      : 'border-zinc-200 dark:border-zinc-800/80 hover:border-zinc-300 dark:hover:border-zinc-700'
                  }`}
                >
                  {isEditing ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (editingName.trim()) {
                          onRenamePlaylist(pl.id, editingName.trim());
                        }
                        setEditingPlaylistId(null);
                      }}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        autoFocus
                        className="flex-1 min-w-0 px-2.5 py-1.5 text-sm rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-zinc-950 dark:text-white focus:outline-none focus:border-blue-500"
                      />
                      <button
                        type="submit"
                        className="p-2 rounded-lg bg-blue-600 text-white"
                        aria-label={t.library.save}
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingPlaylistId(null)}
                        className="p-2 rounded-lg bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
                        aria-label={t.library.cancel}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </form>
                  ) : (
                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onSelectPlaylist(isSelected ? null : pl.id)}
                        className="flex items-center gap-3 min-w-0 flex-1 text-left"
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

                      <div className="flex items-center gap-1 shrink-0">
                        {tracks.length > 0 && (
                          <button
                            type="button"
                            onClick={() => onPlayTrack(tracks[0], tracks)}
                            className="p-2 rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-blue-600 hover:text-white transition-colors"
                            aria-label="Oynat"
                          >
                            <Play className="w-4 h-4 fill-current" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPlaylistId(pl.id);
                            setEditingName(pl.name);
                          }}
                          className="p-2 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors"
                          aria-label={t.library.rename}
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePlaylist(pl.id)}
                          className="p-2 rounded-lg text-zinc-500 hover:text-red-500 transition-colors"
                          aria-label={t.library.delete}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Selected Playlist Detail Tracks */}
        {activePlaylist && (
          <div className="rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
                {activePlaylist.name}
              </h3>
              <button
                type="button"
                onClick={() => onSelectPlaylist(null)}
                className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
              >
                Kapat
              </button>
            </div>
            {activePlaylistTracks.length === 0 ? (
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Bu çalma listesinde henüz parça yok. Keşfet veya Ana Sayfa üzerinden şarkı ekleyebilirsiniz.
              </p>
            ) : (
              <div className="divide-y divide-zinc-200 dark:divide-zinc-800/80">
                {activePlaylistTracks.map((track) => (
                  <div key={track.id} className="flex items-center gap-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => onPlayTrack(track, activePlaylistTracks)}
                      className="flex-1 min-w-0 flex items-center gap-3 text-left"
                    >
                      <TrackArtwork src={track.thumbnail} alt={track.title} size="sm" className="w-10 h-10 rounded-lg" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-zinc-950 dark:text-white truncate">
                          {track.title}
                        </div>
                        <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                          {track.artist} · <span className="font-mono-num">{track.duration}</span>
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveTrackFromPlaylist(activePlaylist.id, track.id)}
                      className="p-2 text-zinc-500 hover:text-red-500 transition-colors"
                      aria-label="Listeden çıkar"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Local Audio Files Section */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-zinc-950 dark:text-white">
              {t.library.localTitle} ({localTracks.length})
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              {language === 'tr'
                ? `Çevrimdışı & Ekran Kapalı Oynatma Hazır${localTracks.length > 0 ? ` · ${totalLocalMb} MB` : ''}`
                : `Offline & Screen-Off Playback Ready${localTracks.length > 0 ? ` · ${totalLocalMb} MB` : ''}`}
            </p>
          </div>
          {localTracks.length > 0 && (
            <button
              type="button"
              onClick={() => onPlayTrack(localTracks[0], localTracks)}
              className="h-9 px-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              {language === 'tr' ? 'Çevrimdışı Çal' : 'Play Offline'}
            </button>
          )}
        </div>

        {importError && (
          <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-600 dark:text-red-400">
            {importError}
          </div>
        )}

        {localTracks.length === 0 ? (
          <div className="p-6 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl leading-relaxed">
              {t.library.emptyLocal}
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2.5 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-xs font-medium whitespace-nowrap shrink-0"
            >
              {t.library.addLocal}
            </button>
          </div>
        ) : (
          <div className="divide-y divide-zinc-200 dark:divide-zinc-800/80 border-t border-b border-zinc-200 dark:border-zinc-800/80">
            {localTracks.map((track) => {
              const isFav = favoriteIds.has(track.id);
              return (
                <div
                  key={track.id}
                  className="flex items-center gap-3.5 py-3 px-2 hover:bg-zinc-100/80 dark:hover:bg-zinc-900/60 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onPlayTrack(track, localTracks)}
                    className="flex-1 min-w-0 flex items-center gap-3.5 text-left"
                  >
                    <TrackArtwork src={track.thumbnail} alt={track.title} size="sm" className="w-11 h-11 rounded-xl" />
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
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(track)}
                    className="p-2 rounded-lg hover:bg-zinc-200/70 dark:hover:bg-zinc-800"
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
                    onClick={() => onDeleteLocalTrack(track)}
                    className="p-2 rounded-lg text-zinc-500 hover:text-red-500"
                    aria-label="Dosyayı kaldır"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Recently Played */}
      {recentTracks.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-lg font-semibold text-zinc-950 dark:text-white">
            {t.library.recentTitle}
          </h2>
          <div className="divide-y divide-zinc-200 dark:divide-zinc-800/80 border-t border-b border-zinc-200 dark:border-zinc-800/80">
            {recentTracks.slice(0, 8).map((track) => (
              <button
                key={track.id}
                type="button"
                onClick={() => onPlayTrack(track, recentTracks)}
                className="w-full flex items-center gap-3.5 py-3 px-2 hover:bg-zinc-100/80 dark:hover:bg-zinc-900/60 text-left transition-colors"
              >
                <TrackArtwork src={track.thumbnail} alt={track.title} size="sm" className="w-10 h-10 rounded-lg" />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-zinc-950 dark:text-white truncate">
                    {track.title}
                  </div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                    {track.artist} · {track.contentType} ·{' '}
                    <span className="font-mono-num">{track.duration}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
