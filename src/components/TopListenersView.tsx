import {User} from 'firebase/auth';
import {Check, Edit3, Headphones, LogIn, LogOut, Trophy, User as UserIcon, X} from 'lucide-react';
import {useState} from 'react';
import {LeaderboardEntry, UserListenEvent} from '../lib/leaderboardService';

interface TopListenersViewProps {
  language: 'tr' | 'en';
  user: User | null;
  authReady: boolean;
  authError: string | null;
  leaderboard: LeaderboardEntry[];
  myEvents: UserListenEvent[];
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onUpdateDisplayName: (name: string) => Promise<void>;
}

export function TopListenersView({
  language,
  user,
  authReady,
  authError,
  leaderboard,
  myEvents,
  onSignIn,
  onSignOut,
  onUpdateDisplayName,
}: TopListenersViewProps) {
  const isTr = language === 'tr';
  const [signingIn, setSigningIn] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [savingName, setSavingName] = useState(false);

  const myIndex = user ? leaderboard.findIndex((item) => item.uid === user.uid) : -1;
  const myEntry = myIndex >= 0 ? leaderboard[myIndex] : null;
  const topThree = leaderboard.slice(0, 3);

  return (
    <div className="space-y-10 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-zinc-950 dark:text-white tracking-tight">
            {isTr ? 'Top Dinleyiciler' : 'Top Listeners'}
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            {isTr
              ? 'Hesabınızla dinlediğiniz her şarkı canlı sıralamaya otomatik yansır.'
              : 'Every track you listen to while signed in counts automatically toward the live rankings.'}
          </p>
        </div>

        {authReady && (
          <div className="shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="h-10 px-4 rounded-xl bg-zinc-200/80 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-800 inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                {isTr ? 'Çıkış Yap' : 'Sign Out'}
              </button>
            ) : (
              <button
                type="button"
                disabled={signingIn}
                onClick={async () => {
                  setSigningIn(true);
                  try {
                    await onSignIn();
                  } finally {
                    setSigningIn(false);
                  }
                }}
                className="h-11 px-5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <LogIn className="w-4 h-4" />
                {signingIn
                  ? isTr
                    ? 'Bağlanıyor...'
                    : 'Signing in...'
                  : isTr
                    ? 'Google ile Hesap Aç / Giriş Yap'
                    : 'Sign In / Create Account with Google'}
              </button>
            )}
          </div>
        )}
      </div>

      {authError && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-600 dark:text-red-400">
          {authError}
        </div>
      )}

      {/* Signed-in User Summary Card */}
      {user ? (
        <section className="rounded-2xl p-5 bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <AvatarCircle
              photoURL={myEntry?.photoURL || user.photoURL || ''}
              name={myEntry?.displayName || user.displayName || 'N'}
              size="lg"
            />
            <div className="min-w-0">
              {editingName ? (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!nameDraft.trim()) return;
                    setSavingName(true);
                    try {
                      await onUpdateDisplayName(nameDraft.trim());
                      setEditingName(false);
                    } finally {
                      setSavingName(false);
                    }
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    maxLength={60}
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    autoFocus
                    className="h-9 px-3 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="submit"
                    disabled={savingName}
                    className="h-9 w-9 flex items-center justify-center rounded-lg bg-blue-600 text-white"
                    aria-label="Kaydet"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingName(false)}
                    className="h-9 w-9 flex items-center justify-center rounded-lg bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
                    aria-label="İptal"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="font-display text-lg font-semibold text-zinc-950 dark:text-white truncate">
                    {myEntry?.displayName || user.displayName || 'Nova Dinleyici'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setNameDraft(myEntry?.displayName || user.displayName || '');
                      setEditingName(true);
                    }}
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors"
                    aria-label={isTr ? 'Görünen adı düzenle' : 'Edit display name'}
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                {user.email} ·{' '}
                <span className="font-mono-num">
                  {myIndex >= 0
                    ? isTr
                      ? `Sıra #${myIndex + 1}`
                      : `Rank #${myIndex + 1}`
                    : isTr
                      ? 'Sıralamaya katılmaya hazır'
                      : 'Ready to rank'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-6 shrink-0 border-t sm:border-t-0 pt-3 sm:pt-0 border-zinc-200 dark:border-zinc-800">
            <div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400">
                {isTr ? 'Toplam Dinleme' : 'Total Plays'}
              </div>
              <div className="font-display text-2xl font-bold font-mono-num text-zinc-950 dark:text-white">
                {myEntry?.totalPlays ?? 0}
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="rounded-2xl p-6 bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
              {isTr ? 'Sıralamada Yerini Al' : 'Join the Leaderboard'}
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {isTr
                ? 'Google hesabınla giriş yaparak dinlediğin şarkıları kaydet ve Top List sıralamasına katıl.'
                : 'Sign in with Google to track every song you play and compete on the live Top List.'}
            </p>
          </div>
          <button
            type="button"
            disabled={signingIn}
            onClick={async () => {
              setSigningIn(true);
              try {
                await onSignIn();
              } finally {
                setSigningIn(false);
              }
            }}
            className="h-11 px-5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            <LogIn className="w-4 h-4" />
            {isTr ? 'Hesap Aç / Giriş Yap' : 'Sign In'}
          </button>
        </section>
      )}

      {/* Top 3 Podium Cards */}
      {topThree.length > 0 && (
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {topThree.map((entry, idx) => {
            const isMe = user?.uid === entry.uid;
            return (
              <div
                key={entry.uid}
                className={`rounded-2xl p-5 bg-white dark:bg-[#121216] border flex flex-col justify-between gap-4 ${
                  idx === 0
                    ? 'border-blue-500/60'
                    : 'border-zinc-200 dark:border-zinc-800/80'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-num text-xs font-semibold text-blue-600 dark:text-blue-400">
                    #{idx + 1}
                  </span>
                  {idx === 0 && <Trophy className="w-4 h-4 text-amber-500" />}
                </div>
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarCircle photoURL={entry.photoURL} name={entry.displayName} size="md" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-zinc-950 dark:text-white truncate">
                      {entry.displayName}
                      {isMe ? (isTr ? ' (Sen)' : ' (You)') : ''}
                    </div>
                    <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                      {entry.lastTrackTitle
                        ? `${entry.lastTrackTitle}`
                        : isTr
                          ? 'Henüz parça çalınmadı'
                          : 'No plays yet'}
                    </div>
                  </div>
                </div>
                <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800/80 flex items-baseline justify-between">
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    {isTr ? 'Dinlenen Şarkı' : 'Songs Played'}
                  </span>
                  <span className="font-display text-xl font-bold font-mono-num text-zinc-950 dark:text-white">
                    {entry.totalPlays}
                  </span>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Full Leaderboard Table */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-zinc-950 dark:text-white">
            {isTr ? 'Tüm Sıralama' : 'All Rankings'}
          </h2>
          <span className="text-xs font-mono-num text-zinc-500 dark:text-zinc-400">
            {leaderboard.length} {isTr ? 'dinleyici' : 'listeners'}
          </span>
        </div>

        {leaderboard.length === 0 ? (
          <div className="p-8 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 text-center space-y-2">
            <Headphones className="w-7 h-7 text-zinc-400 mx-auto" />
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {isTr
                ? 'Sıralamada henüz kimse yok. Giriş yapıp ilk şarkıyı çalarak 1. sıraya yerleşin!'
                : 'No listeners ranked yet. Sign in and play a track to take #1!'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-zinc-200 dark:divide-zinc-800/80 border-t border-b border-zinc-200 dark:border-zinc-800/80">
            {leaderboard.map((entry, idx) => {
              const isMe = user?.uid === entry.uid;
              return (
                <div
                  key={entry.uid}
                  className={`flex items-center gap-4 py-3.5 px-2 ${
                    isMe ? 'bg-blue-600/5' : ''
                  }`}
                >
                  <span className="w-8 text-right font-mono-num text-xs font-semibold text-zinc-500 dark:text-zinc-400 shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <AvatarCircle photoURL={entry.photoURL} name={entry.displayName} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-zinc-950 dark:text-white truncate">
                      {entry.displayName}
                      {isMe ? (isTr ? ' (Sen)' : ' (You)') : ''}
                    </div>
                    <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                      {entry.lastTrackTitle
                        ? `${entry.lastTrackTitle}${entry.lastTrackArtist ? ` · ${entry.lastTrackArtist}` : ''}`
                        : isTr
                          ? 'Yeni üye'
                          : 'New member'}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono-num text-sm font-semibold text-zinc-950 dark:text-white">
                      {entry.totalPlays}
                    </div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      {isTr ? 'şarkı' : 'plays'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Personal Cloud Listening History */}
      {user && myEvents.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-lg font-semibold text-zinc-950 dark:text-white">
            {isTr ? 'Hesabına Kaydedilen Son Dinlemeler' : 'Your Recent Recorded Plays'}
          </h2>
          <div className="divide-y divide-zinc-200 dark:divide-zinc-800/80 border-t border-b border-zinc-200 dark:border-zinc-800/80">
            {myEvents.slice(0, 10).map((evt) => (
              <div key={evt.id} className="flex items-center justify-between gap-4 py-3 px-2">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-zinc-950 dark:text-white truncate">
                    {evt.trackTitle}
                  </div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                    {evt.trackArtist} · {evt.source === 'local' ? 'Yerel Ses' : 'YouTube'}
                  </div>
                </div>
                {evt.playedAtMs > 0 && (
                  <span className="text-xs font-mono-num text-zinc-500 dark:text-zinc-400 shrink-0">
                    {new Date(evt.playedAtMs).toLocaleTimeString(isTr ? 'tr-TR' : 'en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function AvatarCircle({
  photoURL,
  name,
  size,
}: {
  photoURL: string;
  name: string;
  size: 'sm' | 'md' | 'lg';
}) {
  const dims = size === 'lg' ? 'w-12 h-12' : size === 'md' ? 'w-10 h-10' : 'w-9 h-9';
  const [err, setErr] = useState(false);

  if (photoURL && !err) {
    return (
      <img
        src={photoURL}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setErr(true)}
        className={`${dims} rounded-full object-cover bg-zinc-200 dark:bg-zinc-800 shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${dims} rounded-full bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 flex items-center justify-center shrink-0`}
      aria-label={name}
    >
      <UserIcon className="w-4 h-4" />
    </div>
  );
}
