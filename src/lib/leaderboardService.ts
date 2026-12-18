import {User} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {Track} from '../types';
import {db, handleFirestoreError, OperationType} from './firebase';

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  photoURL: string;
  totalPlays: number;
  lastTrackTitle: string;
  lastTrackArtist: string;
  isPublic: boolean;
  updatedAtMs: number;
}

export interface UserListenEvent {
  id: string;
  trackId: string;
  trackTitle: string;
  trackArtist: string;
  source: 'youtube' | 'local';
  playedAtMs: number;
}

function clampString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

function safeDisplayName(user: User): string {
  const raw = user.displayName || user.email?.split('@')[0] || 'Nova Dinleyici';
  const cleaned = clampString(raw, 60);
  return cleaned.length > 0 ? cleaned : 'Nova Dinleyici';
}

function safePhotoUrl(url: string | null | undefined): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed.startsWith('https://')) return '';
  return trimmed.slice(0, 500);
}

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

/**
 * Ensures both the public leaderboard entry (zero PII) and private profile doc exist
 * for the signed-in user.
 */
export async function ensureUserAccountDocs(user: User): Promise<void> {
  if (!user.emailVerified) return;
  const uid = user.uid;
  const displayName = safeDisplayName(user);
  const photoURL = safePhotoUrl(user.photoURL);
  const email = clampString(user.email || '', 180);

  const leaderboardPath = `leaderboard/${uid}`;
  const leaderboardRef = doc(db, 'leaderboard', uid);

  try {
    const snap = await getDoc(leaderboardRef);
    if (!snap.exists()) {
      await setDoc(leaderboardRef, {
        uid,
        displayName,
        photoURL,
        totalPlays: 0,
        lastTrackTitle: '',
        lastTrackArtist: '',
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, leaderboardPath);
  }

  const privatePath = `users/${uid}/private/profile`;
  const privateRef = doc(db, 'users', uid, 'private', 'profile');
  try {
    const snap = await getDoc(privateRef);
    if (!snap.exists()) {
      await setDoc(privateRef, {
        uid,
        email,
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, privatePath);
  }
}

/**
 * Updates the user's public display name on the leaderboard and private profile.
 */
export async function updateListenerDisplayName(user: User, nextName: string): Promise<void> {
  const cleaned = clampString(nextName, 60);
  if (!cleaned) return;
  const uid = user.uid;
  const photoURL = safePhotoUrl(user.photoURL);

  try {
    await updateDoc(doc(db, 'leaderboard', uid), {
      displayName: cleaned,
      photoURL,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `leaderboard/${uid}`);
  }

  try {
    await updateDoc(doc(db, 'users', uid, 'private', 'profile'), {
      displayName: cleaned,
      email: clampString(user.email || '', 180),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/private/profile`);
  }
}

/**
 * Atomically records a song listen event and increments the user's leaderboard totalPlays by +1.
 */
export async function recordCloudListen(user: User, track: Track): Promise<void> {
  if (!user.emailVerified) return;
  const uid = user.uid;

  // Ensure leaderboard doc exists before batch increment
  await ensureUserAccountDocs(user);

  const eventId = makeSafeId('evt');
  const eventRef = doc(db, 'users', uid, 'listenEvents', eventId);
  const leaderboardRef = doc(db, 'leaderboard', uid);

  const safeTrackId = clampString(track.id || 'track', 128) || 'track';
  const safeTitle = clampString(track.title || 'Bilinmeyen Şarkı', 160) || 'Bilinmeyen Şarkı';
  const safeArtist = clampString(track.artist || 'Bilinmeyen Sanatçı', 120) || 'Bilinmeyen Sanatçı';

  const batch = writeBatch(db);
  batch.set(eventRef, {
    uid,
    trackId: safeTrackId,
    trackTitle: safeTitle,
    trackArtist: safeArtist,
    source: track.source === 'local' ? 'local' : 'youtube',
    playedAt: serverTimestamp(),
  });
  batch.update(leaderboardRef, {
    totalPlays: increment(1),
    lastTrackTitle: safeTitle,
    lastTrackArtist: safeArtist,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `leaderboard/${uid}`);
  }
}

/**
 * Subscribes to the live public Top Listeners leaderboard (sorted by totalPlays desc).
 */
export function subscribeTopListeners(
  onData: (entries: LeaderboardEntry[]) => void,
  onError?: (err: Error) => void,
): () => void {
  const q = query(collection(db, 'leaderboard'), where('isPublic', '==', true), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: LeaderboardEntry[] = snapshot.docs.map((d) => {
        const data = d.data();
        const updatedTs = data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : 0;
        return {
          uid: String(data.uid || d.id),
          displayName: String(data.displayName || 'Nova Dinleyici'),
          photoURL: String(data.photoURL || ''),
          totalPlays: typeof data.totalPlays === 'number' ? data.totalPlays : 0,
          lastTrackTitle: String(data.lastTrackTitle || ''),
          lastTrackArtist: String(data.lastTrackArtist || ''),
          isPublic: Boolean(data.isPublic),
          updatedAtMs: updatedTs,
        };
      });
      items.sort((a, b) => b.totalPlays - a.totalPlays || b.updatedAtMs - a.updatedAtMs);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'leaderboard');
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

/**
 * Subscribes to the signed-in user's personal cloud listening history.
 */
export function subscribeMyListenEvents(
  uid: string,
  onData: (events: UserListenEvent[]) => void,
): () => void {
  const path = `users/${uid}/listenEvents`;
  const q = query(collection(db, 'users', uid, 'listenEvents'), where('uid', '==', uid), limit(30));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: UserListenEvent[] = snapshot.docs.map((d) => {
        const data = d.data();
        const ts = data.playedAt instanceof Timestamp ? data.playedAt.toMillis() : 0;
        return {
          id: d.id,
          trackId: String(data.trackId || ''),
          trackTitle: String(data.trackTitle || ''),
          trackArtist: String(data.trackArtist || ''),
          source: data.source === 'local' ? 'local' : 'youtube',
          playedAtMs: ts,
        };
      });
      items.sort((a, b) => b.playedAtMs - a.playedAtMs);
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}
