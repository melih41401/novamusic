export type TrackSource = 'youtube' | 'local' | 'stream';

export interface Track {
  id: string;
  title: string;
  artist: string;
  thumbnail: string;
  duration: string;
  durationSec: number;
  contentType: string;
  category: string;
  source: TrackSource;
  videoId?: string;
  streamUrl?: string;
  isLiveStream?: boolean;
  streamProvider?: 'audius' | 'radio';
  localFileKey?: string;
  fileSizeBytes?: number;
  addedAt?: number;
}

export interface Playlist {
  id: string;
  name: string;
  createdAt: number;
  trackIds: string[];
}

export interface AppSettings {
  theme: 'dark' | 'light';
  language: 'tr' | 'en';
  notificationsEnabled: boolean;
  audioNormalization: boolean;
  audioQuality: 'high' | 'standard';
  githubRepo?: string;
}

export type RepeatMode = 'off' | 'all' | 'one';

export type NavTab = 'home' | 'explore' | 'top' | 'library' | 'favorites' | 'settings';
