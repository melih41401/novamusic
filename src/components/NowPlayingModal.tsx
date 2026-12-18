import {
  ChevronDown,
  Heart,
  Info,
  ListMusic,
  ListPlus,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import {useState} from 'react';
import {formatDuration} from '../lib/localDb';
import {RepeatMode, Track} from '../types';
import {TrackArtwork} from './TrackArtwork';
import {YouTubeOfficialPlayer} from './YouTubeOfficialPlayer';

interface NowPlayingModalProps {
  open: boolean;
  track: Track | null;
  queue: Track[];
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  shuffle: boolean;
  repeatMode: RepeatMode;
  isFavorite: boolean;
  isOnline: boolean;
  localTrackCount: number;
  playbackError: string | null;
  onClose: () => void;
  onTogglePlay: () => void;
  onSeek: (sec: number) => void;
  onVolumeChange: (val: number) => void;
  onNext: () => void;
  onPrev: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleFavorite: (track: Track) => void;
  onOpenPlaylistPicker: (track: Track) => void;
  onSelectFromQueue: (track: Track) => void;
  onYouTubePlayState: (playing: boolean) => void;
  onOpenLocalLibrary: () => void;
  labels: {
    nowPlaying: string;
    queue: string;
    addToPlaylist: string;
    ytPolicyTitle: string;
    ytPolicyBody: string;
    localPolicyTitle: string;
    localPolicyBody: string;
    errorFallback: string;
    openOnYouTube: string;
  };
}

export function NowPlayingModal({
  open,
  track,
  queue,
  isPlaying,
  currentTime,
  duration,
  volume,
  shuffle,
  repeatMode,
  isFavorite,
  isOnline,
  localTrackCount,
  playbackError,
  onClose,
  onTogglePlay,
  onSeek,
  onVolumeChange,
  onNext,
  onPrev,
  onToggleShuffle,
  onCycleRepeat,
  onToggleFavorite,
  onOpenPlaylistPicker,
  onSelectFromQueue,
  onYouTubePlayState,
  onOpenLocalLibrary,
  labels,
}: NowPlayingModalProps) {
  const [showQueue, setShowQueue] = useState(false);

  if (!open || !track) return null;

  const isLocal = track.source === 'local';
  const isStream = track.source === 'stream';
  const isDirectAudio = isLocal || isStream;
  const isLiveRadio = Boolean(track.isLiveStream);

  return (
    <div
      className="fixed inset-0 z-50 bg-zinc-50 dark:bg-[#09090B] flex flex-col overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={labels.nowPlaying}
    >
      {/* Top Bar */}
      <div className="sticky top-0 z-10 flex items-center justify-between px-4 md:px-8 h-16 bg-zinc-50/90 dark:bg-[#09090B]/90 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800/80">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800/70 transition-colors"
          aria-label="Oynatıcıyı küçült"
        >
          <ChevronDown className="w-6 h-6" />
        </button>

        <div className="text-center min-w-0 px-3">
          <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            {labels.nowPlaying} · {track.contentType}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowQueue((prev) => !prev)}
          className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors ${
            showQueue
              ? 'bg-blue-600 text-white'
              : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800/70'
          }`}
          aria-label={labels.queue}
        >
          <ListMusic className="w-5 h-5" />
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-1 w-full max-w-6xl mx-auto px-4 md:px-8 py-6 md:py-10 grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-8 items-start">
        <div className="space-y-6">
          {/* Visual / Official Player Stage */}
          {track.source === 'youtube' && track.videoId ? (
            isOnline ? (
              <YouTubeOfficialPlayer
                videoId={track.videoId}
                onEnded={onNext}
                onPlayStateChange={onYouTubePlayState}
                errorFallbackText={labels.errorFallback}
                openOnYouTubeLabel={labels.openOnYouTube}
              />
            ) : (
              <div className="w-full aspect-video rounded-3xl bg-zinc-900 border border-zinc-800 p-6 flex flex-col items-center justify-center text-center gap-4">
                <WifiOff className="w-10 h-10 text-amber-400" />
                <div className="space-y-1.5 max-w-md">
                  <div className="font-display text-base font-semibold text-white">
                    İnternet Bağlantısı Yok
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    YouTube içerikleri YouTube kullanım şartları gereği yalnızca çevrimiçi oynatılabilir.
                    İnternetsiz dinlemek için cihazınıza eklediğiniz yerel müzikleri çalabilirsiniz.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenLocalLibrary();
                  }}
                  className="h-10 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors"
                >
                  Çevrimdışı Kütüphaneye Git ({localTrackCount})
                </button>
              </div>
            )
          ) : isStream && !isOnline ? (
            <div className="w-full max-w-md mx-auto aspect-square rounded-3xl bg-zinc-900 border border-zinc-800 p-6 flex flex-col items-center justify-center text-center gap-4">
              <WifiOff className="w-10 h-10 text-amber-400" />
              <div className="space-y-1.5">
                <div className="font-display text-base font-semibold text-white">
                  İnternet Bağlantısı Yok
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Çevrimiçi ses akışı için internet gerekir. İnternetsiz dinlemek için yerel müzik kütüphanenize geçebilirsiniz.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenLocalLibrary();
                }}
                className="h-10 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors"
              >
                Çevrimdışı Kütüphaneye Git ({localTrackCount})
              </button>
            </div>
          ) : (
            <div className="w-full max-w-md mx-auto aspect-square rounded-3xl overflow-hidden border border-zinc-200 dark:border-zinc-800 shadow-2xl">
              <TrackArtwork src={track.thumbnail} alt={track.title} size="lg" className="w-full h-full" />
            </div>
          )}

          {isDirectAudio && playbackError && (
            <div className="rounded-xl p-3.5 bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-3">
              <p className="text-xs text-amber-700 dark:text-amber-300">{playbackError}</p>
              <button
                type="button"
                onClick={onTogglePlay}
                className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-medium shrink-0"
              >
                Oynat
              </button>
            </div>
          )}

          {/* Track Header & Actions */}
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 className="font-display text-2xl md:text-3xl font-bold text-zinc-950 dark:text-white leading-tight [text-wrap:balance]">
                {track.title}
              </h2>
              <p className="text-sm md:text-base text-zinc-600 dark:text-zinc-400 mt-1">
                {track.artist} · {track.duration}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => onToggleFavorite(track)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-zinc-200/70 dark:hover:bg-zinc-800/70 transition-colors"
                aria-label="Favori"
              >
                <Heart
                  className={`w-5 h-5 ${
                    isFavorite ? 'fill-blue-500 text-blue-500' : 'text-zinc-600 dark:text-zinc-300'
                  }`}
                />
              </button>
              <button
                type="button"
                onClick={() => onOpenPlaylistPicker(track)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800/70 transition-colors"
                aria-label={labels.addToPlaylist}
              >
                <ListPlus className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Direct Audio Controls (Local Files + Audius + Live Radio — Full Background Support) */}
          {isDirectAudio ? (
            <div className="space-y-5 pt-2">
              {isLiveRadio ? (
                <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 py-1">
                  <span className="font-medium text-blue-600 dark:text-blue-400">
                    Canlı Yayın · Arka Plan &amp; Ekran Kapalı Aktif
                  </span>
                  <span className="font-mono-num">CANLI</span>
                </div>
              ) : (
                <div className="space-y-2">
                  <input
                    type="range"
                    min={0}
                    max={Math.max(duration, 1)}
                    step={0.5}
                    value={Math.min(currentTime, duration || 0)}
                    onChange={(e) => onSeek(Number(e.target.value))}
                    aria-label="İlerleme çubuğu"
                    className="nova-slider w-full bg-zinc-200 dark:bg-zinc-800 rounded-full h-1.5"
                  />
                  <div className="flex items-center justify-between text-xs font-mono-num text-zinc-500 dark:text-zinc-400">
                    <span>{formatDuration(currentTime)}</span>
                    <span>{formatDuration(duration)}</span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-center gap-3 md:gap-5">
                <button
                  type="button"
                  onClick={onToggleShuffle}
                  className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors ${
                    shuffle ? 'text-blue-500' : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                  aria-label="Karışık"
                >
                  <Shuffle className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={onPrev}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200/70 dark:hover:bg-zinc-800/70 transition-colors"
                  aria-label="Önceki"
                >
                  <SkipBack className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={onTogglePlay}
                  className="w-14 h-14 flex items-center justify-center rounded-full bg-blue-600 hover:bg-blue-500 text-white shadow-lg transition-transform active:scale-95"
                  aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
                >
                  {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-0.5" />}
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200/70 dark:hover:bg-zinc-800/70 transition-colors"
                  aria-label="Sonraki"
                >
                  <SkipForward className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={onCycleRepeat}
                  className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors ${
                    repeatMode !== 'off'
                      ? 'text-blue-500'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                  aria-label="Tekrar"
                >
                  {repeatMode === 'one' ? <Repeat1 className="w-5 h-5" /> : <Repeat className="w-5 h-5" />}
                </button>
              </div>

              <div className="flex items-center justify-center gap-3 max-w-xs mx-auto pt-1">
                <button
                  type="button"
                  onClick={() => onVolumeChange(volume > 0 ? 0 : 0.85)}
                  className="text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                  aria-label="Ses"
                >
                  {volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={volume}
                  onChange={(e) => onVolumeChange(Number(e.target.value))}
                  aria-label="Ses seviyesi"
                  className="nova-slider flex-1 bg-zinc-200 dark:bg-zinc-800 rounded-full h-1.5"
                />
              </div>
            </div>
          ) : (
            /* Queue navigation below official YouTube player (never hiding YouTube's own controls) */
            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onPrev}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-xl bg-zinc-200/80 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors"
                >
                  <SkipBack className="w-4 h-4" />
                  Önceki
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-xl bg-zinc-200/80 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors"
                >
                  Sonraki
                  <SkipForward className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Honest Policy Note (subtle hairline surface, no thick left border) */}
          <div className="rounded-2xl p-4 bg-zinc-100 dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800/80 flex items-start gap-3">
            <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                {isLocal
                  ? labels.localPolicyTitle
                  : isStream
                    ? 'Arka Plan & Kilit Ekranı Aktif'
                    : labels.ytPolicyTitle}
              </div>
              <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                {isLocal
                  ? labels.localPolicyBody
                  : isStream
                    ? 'Bu doğrudan ses akışı telefon ekranı kapandığında, başka uygulamaya geçtiğinizde ve Bluetooth/kilit ekranı medya kontrolleriyle kesintisiz devam eder.'
                    : labels.ytPolicyBody}
              </p>
            </div>
          </div>
        </div>

        {/* Queue Sidebar (always visible on lg, toggleable on mobile) */}
        <div
          className={`${
            showQueue ? 'block' : 'hidden lg:block'
          } rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800/80 p-5`}
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-sm font-semibold text-zinc-950 dark:text-white">
              {labels.queue}
            </h3>
            <span className="text-xs font-mono-num text-zinc-500 dark:text-zinc-400">
              {queue.length}
            </span>
          </div>
          <div className="space-y-1.5 max-h-[55vh] overflow-y-auto">
            {queue.map((item) => {
              const active = item.id === track.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectFromQueue(item)}
                  className={`w-full flex items-center gap-3 p-2 rounded-xl text-left transition-colors ${
                    active
                      ? 'bg-blue-600/10 text-blue-600 dark:text-blue-400'
                      : 'hover:bg-zinc-100 dark:hover:bg-zinc-900/80 text-zinc-900 dark:text-zinc-100'
                  }`}
                >
                  <TrackArtwork src={item.thumbnail} alt={item.title} size="sm" className="w-10 h-10 rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium truncate">{item.title}</div>
                    <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                      {item.artist} · <span className="font-mono-num">{item.duration}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
