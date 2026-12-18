import {ListMusic, Plus, X} from 'lucide-react';
import {useState} from 'react';
import {Playlist, Track} from '../types';

interface PlaylistPickerModalProps {
  track: Track | null;
  playlists: Playlist[];
  onClose: () => void;
  onAddTrack: (playlistId: string, track: Track) => void;
  onCreateAndAdd: (playlistName: string, track: Track) => void;
  labels: {
    title: string;
    newPlaylist: string;
    create: string;
    tracksCount: string;
  };
}

export function PlaylistPickerModal({
  track,
  playlists,
  onClose,
  onAddTrack,
  onCreateAndAdd,
  labels,
}: PlaylistPickerModalProps) {
  const [name, setName] = useState('');
  if (!track) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={labels.title}
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
          <div className="min-w-0">
            <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
              {labels.title}
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">{track.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors"
            aria-label="Kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim()) return;
              onCreateAndAdd(name.trim(), track);
              setName('');
              onClose();
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={labels.newPlaylist}
              className="flex-1 min-w-0 px-3.5 py-2.5 text-sm rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-950 dark:text-white placeholder:text-zinc-500 focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              className="px-4 py-2.5 text-xs font-medium rounded-xl bg-blue-600 hover:bg-blue-500 text-white transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              {labels.create}
            </button>
          </form>

          <div className="divide-y divide-zinc-200 dark:divide-zinc-800/80 max-h-64 overflow-y-auto">
            {playlists.map((pl) => {
              const alreadyIn = pl.trackIds.includes(track.id);
              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => {
                    onAddTrack(pl.id, track);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between py-3 px-2 text-left hover:bg-zinc-100 dark:hover:bg-zinc-900/70 rounded-lg transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center text-zinc-500 shrink-0">
                      <ListMusic className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-zinc-950 dark:text-white truncate">
                        {pl.name}
                      </div>
                      <div className="text-xs text-zinc-500 dark:text-zinc-400 font-mono-num">
                        {pl.trackIds.length} {labels.tracksCount}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-medium text-blue-600 dark:text-blue-400 shrink-0 ml-3">
                    {alreadyIn ? 'Eklendi' : 'Ekle'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
