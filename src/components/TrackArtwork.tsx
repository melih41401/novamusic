import {Music2} from 'lucide-react';
import {useState} from 'react';

interface TrackArtworkProps {
  src?: string;
  alt: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function TrackArtwork({src, alt, className = '', size = 'md'}: TrackArtworkProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    const iconSize = size === 'sm' ? 16 : size === 'lg' ? 40 : 24;
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-zinc-200 to-zinc-300 dark:from-zinc-800 dark:to-zinc-900 text-zinc-500 dark:text-zinc-400 shrink-0 ${className}`}
        aria-label={alt}
      >
        <Music2 size={iconSize} strokeWidth={1.6} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover bg-zinc-200 dark:bg-zinc-900 shrink-0 ${className}`}
    />
  );
}
