import {AlertCircle, ExternalLink} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';

interface YTPlayerInstance {
  destroy: () => void;
  loadVideoById: (id: string) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement,
        options: {
          videoId: string;
          width?: string;
          height?: string;
          playerVars?: Record<string, number | string>;
          events?: {
            onReady?: () => void;
            onStateChange?: (e: {data: number}) => void;
            onError?: (e: {data: number}) => void;
          };
        },
      ) => YTPlayerInstance;
      PlayerState?: {
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<void> | null = null;

function loadYouTubeIframeApi(): Promise<void> {
  if (window.YT?.Player) return Promise.resolve();
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<void>((resolve) => {
    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevCallback?.();
      resolve();
    };
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

interface YouTubeOfficialPlayerProps {
  videoId: string;
  onEnded: () => void;
  onPlayStateChange: (playing: boolean) => void;
  errorFallbackText: string;
  openOnYouTubeLabel: string;
}

export function YouTubeOfficialPlayer({
  videoId,
  onEnded,
  onPlayStateChange,
  errorFallbackText,
  openOnYouTubeLabel,
}: YouTubeOfficialPlayerProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const [errorCode, setErrorCode] = useState<number | null>(null);
  const [ready, setReady] = useState(false);

  const onEndedRef = useRef(onEnded);
  const onPlayStateRef = useRef(onPlayStateChange);
  onEndedRef.current = onEnded;
  onPlayStateRef.current = onPlayStateChange;

  useEffect(() => {
    let cancelled = false;
    setErrorCode(null);

    if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
      setErrorCode(2);
      return;
    }

    void loadYouTubeIframeApi().then(() => {
      if (cancelled || !hostRef.current || !window.YT?.Player) return;

      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore
        }
        playerRef.current = null;
      }

      const mountNode = document.createElement('div');
      mountNode.className = 'w-full h-full';
      hostRef.current.innerHTML = '';
      hostRef.current.appendChild(mountNode);

      playerRef.current = new window.YT.Player(mountNode, {
        videoId,
        width: '100%',
        height: '100%',
        playerVars: {
          autoplay: 1,
          controls: 1,
          rel: 0,
          playsinline: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: () => {
            if (!cancelled) setReady(true);
          },
          onStateChange: (event) => {
            if (cancelled) return;
            if (event.data === 1) {
              onPlayStateRef.current(true);
            } else if (event.data === 2) {
              onPlayStateRef.current(false);
            } else if (event.data === 0) {
              onPlayStateRef.current(false);
              onEndedRef.current();
            }
          },
          onError: (event) => {
            if (!cancelled) {
              setErrorCode(event.data);
              onPlayStateRef.current(false);
            }
          },
        },
      });
    });

    return () => {
      cancelled = true;
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore
        }
        playerRef.current = null;
      }
    };
  }, [videoId]);

  if (errorCode !== null) {
    return (
      <div className="w-full aspect-video rounded-2xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex flex-col items-center justify-center p-6 text-center gap-3">
        <AlertCircle className="w-8 h-8 text-amber-500" />
        <p className="text-sm text-zinc-700 dark:text-zinc-300 max-w-md">{errorFallbackText}</p>
        <a
          href={`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-colors whitespace-nowrap"
        >
          {openOnYouTubeLabel}
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    );
  }

  return (
    <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black border border-zinc-200 dark:border-zinc-800">
      <div ref={hostRef} className="w-full h-full" />
      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center bg-zinc-950/70 pointer-events-none">
          <div className="w-6 h-6 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
        </div>
      )}
    </div>
  );
}
