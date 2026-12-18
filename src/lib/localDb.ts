import {AppSettings, Playlist, Track} from '../types';

const DB_NAME = 'nova_music_room_web_v1';
const DB_VERSION = 1;
const AUDIO_STORE = 'local_audio_blobs';

const STORAGE_KEYS = {
  tracks: 'nova_music_tracks_v1',
  favorites: 'nova_music_favorites_v1',
  playlists: 'nova_music_playlists_v1',
  recent: 'nova_music_recent_v1',
  history: 'nova_music_search_history_v1',
  settings: 'nova_music_settings_v1',
};

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  language: 'tr',
  notificationsEnabled: true,
  audioNormalization: true,
  audioQuality: 'high',
};

function openAudioDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(AUDIO_STORE)) {
        db.createObjectStore(AUDIO_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

interface StoredAudioRecord {
  buffer: ArrayBuffer;
  mimeType: string;
  fileName?: string;
  size: number;
}

function guessMimeType(fileName?: string, fallback?: string): string {
  if (fallback && fallback.startsWith('audio/')) return fallback;
  const ext = (fileName || '').split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'mp3':
      return 'audio/mpeg';
    case 'flac':
      return 'audio/flac';
    case 'wav':
      return 'audio/wav';
    case 'aac':
      return 'audio/aac';
    case 'm4a':
      return 'audio/mp4';
    case 'ogg':
    case 'opus':
      return 'audio/ogg';
    case 'webm':
      return 'audio/webm';
    default:
      return 'audio/mpeg';
  }
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      const already = await navigator.storage.persisted();
      if (already) return true;
      return await navigator.storage.persist();
    }
  } catch {
    // Ignore on browsers without StorageManager persist API
  }
  return false;
}

export async function saveLocalAudioBlob(key: string, fileOrBlob: Blob): Promise<void> {
  // Read raw bytes immediately so Android Chrome content:// File handles never expire offline
  const buffer = await fileOrBlob.arrayBuffer();
  const fileName = 'name' in fileOrBlob ? String((fileOrBlob as File).name || '') : '';
  const record: StoredAudioRecord = {
    buffer,
    mimeType: guessMimeType(fileName, fileOrBlob.type),
    fileName,
    size: buffer.byteLength,
  };

  void requestPersistentStorage();

  const db = await openAudioDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(AUDIO_STORE, 'readwrite');
    tx.objectStore(AUDIO_STORE).put(record, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getLocalAudioBlob(key: string): Promise<Blob | null> {
  const db = await openAudioDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(AUDIO_STORE, 'readonly');
    const req = tx.objectStore(AUDIO_STORE).get(key);
    req.onsuccess = () => {
      const result = req.result as StoredAudioRecord | Blob | undefined;
      if (!result) {
        resolve(null);
        return;
      }
      if (result instanceof Blob) {
        resolve(result);
        return;
      }
      if (result.buffer instanceof ArrayBuffer) {
        resolve(new Blob([result.buffer], {type: result.mimeType || 'audio/mpeg'}));
        return;
      }
      resolve(null);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deleteLocalAudioBlob(key: string): Promise<void> {
  const db = await openAudioDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(AUDIO_STORE, 'readwrite');
    tx.objectStore(AUDIO_STORE).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export const localStore = {
  loadSavedTracks: (): Record<string, Track> => readJson<Record<string, Track>>(STORAGE_KEYS.tracks, {}),
  saveSavedTracks: (map: Record<string, Track>) => writeJson(STORAGE_KEYS.tracks, map),

  loadFavorites: (): string[] => readJson<string[]>(STORAGE_KEYS.favorites, ['yt_jfKfPfyJRdk', 'yt_4NRXx6U8ABQ']),
  saveFavorites: (ids: string[]) => writeJson(STORAGE_KEYS.favorites, ids),

  loadPlaylists: (): Playlist[] =>
    readJson<Playlist[]>(STORAGE_KEYS.playlists, [
      {
        id: 'pl_gece_odak',
        name: 'Gece Odak & Stüdyo',
        createdAt: Date.now() - 86400000,
        trackIds: ['yt_jfKfPfyJRdk', 'yt_4xDzrJKXOOY', 'yt_5qap5aO4i9A'],
      },
      {
        id: 'pl_klasikler',
        name: 'Yüksek Enerji Seçkisi',
        createdAt: Date.now() - 43200000,
        trackIds: ['yt_4NRXx6U8ABQ', 'yt_fJ9rUzIMcZQ', 'yt_7wtfhZwyrcc'],
      },
    ]),
  savePlaylists: (playlists: Playlist[]) => writeJson(STORAGE_KEYS.playlists, playlists),

  loadRecent: (): string[] => readJson<string[]>(STORAGE_KEYS.recent, ['yt_jfKfPfyJRdk', 'yt_4NRXx6U8ABQ', 'yt_60ItHLz5WEA']),
  saveRecent: (ids: string[]) => writeJson(STORAGE_KEYS.recent, ids),

  loadSearchHistory: (): string[] => readJson<string[]>(STORAGE_KEYS.history, ['The Weeknd', 'Lofi Beats', 'Queen', 'Alan Walker']),
  saveSearchHistory: (items: string[]) => writeJson(STORAGE_KEYS.history, items),

  loadSettings: (): AppSettings => ({
    ...DEFAULT_SETTINGS,
    ...readJson<Partial<AppSettings>>(STORAGE_KEYS.settings, {}),
  }),
  saveSettings: (settings: AppSettings) => writeJson(STORAGE_KEYS.settings, settings),

  estimateUsageKb: (): number => {
    let bytes = 0;
    for (const k of Object.values(STORAGE_KEYS)) {
      const val = localStorage.getItem(k);
      if (val) bytes += val.length * 2;
    }
    return Math.max(1, Math.round(bytes / 1024));
  },
};

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}
