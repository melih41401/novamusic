import {User} from 'firebase/auth';
import {
  Check,
  Code2,
  Download,
  ExternalLink,
  LogIn,
  LogOut,
  Moon,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import {useState} from 'react';
import {COPY} from '../data/i18n';
import {localStore} from '../lib/localDb';
import {AppSettings} from '../types';
import {PWAInstallButton} from './PWAInstallButton';

interface SettingsViewProps {
  settings: AppSettings;
  localTrackCount: number;
  serverGithubRepo: string;
  user: User | null;
  myTotalPlays: number;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onUpdateSettings: (next: AppSettings) => void;
  onClearCache: () => void;
  onOpenAndroidInspector: () => void;
}

const REPO_PATTERN = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

function normalizeRepoInput(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/^\/+|\/+$/g, '');
  const parts = cleaned.split('/').filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]}/${parts[1]}`;
  }
  return cleaned;
}

export function SettingsView({
  settings,
  localTrackCount,
  serverGithubRepo,
  user,
  myTotalPlays,
  onSignIn,
  onSignOut,
  onUpdateSettings,
  onClearCache,
  onOpenAndroidInspector,
}: SettingsViewProps) {
  const t = COPY[settings.language];
  const [cacheMessage, setCacheMessage] = useState<string | null>(null);
  const [activeDoc, setActiveDoc] = useState<'privacy' | 'license' | 'limitations' | null>(null);
  const [repoInput, setRepoInput] = useState(settings.githubRepo || serverGithubRepo || '');
  const [repoSaved, setRepoSaved] = useState(false);

  const storageKb = localStore.estimateUsageKb();
  const effectiveRepo = settings.githubRepo || serverGithubRepo || '';
  const validRepo = REPO_PATTERN.test(effectiveRepo) ? effectiveRepo : '';
  const directApkUrl = validRepo
    ? `https://github.com/${validRepo}/releases/download/latest/nova-music.apk`
    : '';
  const releasesPageUrl = validRepo ? `https://github.com/${validRepo}/releases` : '';

  return (
    <div className="space-y-10 pb-10 max-w-4xl">
      <h1 className="font-display text-2xl md:text-3xl font-bold text-zinc-950 dark:text-white tracking-tight">
        {t.settings.title}
      </h1>

      {/* User Account Card */}
      <section className="rounded-2xl p-6 bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || 'Profil'}
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-full object-cover bg-zinc-200 dark:bg-zinc-800 shrink-0"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-zinc-100 dark:bg-zinc-900 text-zinc-500 flex items-center justify-center shrink-0">
              <UserIcon className="w-5 h-5" />
            </div>
          )}
          <div className="min-w-0">
            <div className="font-display text-base font-semibold text-zinc-950 dark:text-white truncate">
              {user
                ? user.displayName || user.email
                : settings.language === 'tr'
                  ? 'NOVA MUSIC Hesabı'
                  : 'NOVA MUSIC Account'}
            </div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">
              {user
                ? `${user.email} · ${myTotalPlays} ${settings.language === 'tr' ? 'dinleme' : 'plays'}`
                : settings.language === 'tr'
                  ? 'Top Dinleyiciler listesine katılmak için Google hesabınla giriş yap.'
                  : 'Sign in with Google to join the Top Listeners leaderboard.'}
            </div>
          </div>
        </div>

        {user ? (
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="h-10 px-4 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-800 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            {settings.language === 'tr' ? 'Çıkış Yap' : 'Sign Out'}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void onSignIn()}
            className="h-10 px-5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            <LogIn className="w-4 h-4" />
            {settings.language === 'tr' ? 'Google ile Giriş Yap' : 'Sign In with Google'}
          </button>
        )}
      </section>

      {/* Direct Android APK & Instant Home Screen Install Hub */}
      <section className="rounded-2xl p-6 bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 space-y-5">
        <div className="flex items-start gap-4">
          <div className="w-11 h-11 rounded-xl bg-blue-600/10 text-blue-500 flex items-center justify-center shrink-0">
            <Smartphone className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-zinc-950 dark:text-white">
              {settings.language === 'tr'
                ? 'Android Direkt APK ve Uygulama Kurulumu'
                : 'Direct Android APK & App Installation'}
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              {settings.language === 'tr'
                ? 'Uygulamayı şu an tek dokunuşla telefonunuzun ana ekranına yükleyebilir (PWA) veya GitHub deponuzdaki otomatik derlenen nova-music.apk dosyasını ZIP olmadan doğrudan indirebilirsiniz.'
                : 'Install NOVA MUSIC directly to your home screen now (PWA), or link your GitHub repository to download nova-music.apk directly without any ZIP.'}
            </p>
          </div>
        </div>

        {/* Direct APK Repo Binding */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const normalized = normalizeRepoInput(repoInput);
            if (!normalized || REPO_PATTERN.test(normalized)) {
              onUpdateSettings({...settings, githubRepo: normalized});
              setRepoInput(normalized);
              setRepoSaved(true);
              setTimeout(() => setRepoSaved(false), 2500);
            }
          }}
          className="space-y-2"
        >
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
            {settings.language === 'tr'
              ? 'GitHub Depo Adresi (Direkt nova-music.apk indirmesi için)'
              : 'GitHub Repository (for direct nova-music.apk downloads)'}
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={repoInput}
              onChange={(e) => setRepoInput(e.target.value)}
              placeholder="kullanici-adi/nova-music"
              className="flex-1 h-10 px-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-mono text-zinc-950 dark:text-white placeholder:text-zinc-500 focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              className="h-10 px-4 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
            >
              {repoSaved && <Check className="w-3.5 h-3.5" />}
              {repoSaved
                ? settings.language === 'tr'
                  ? 'Bağlandı'
                  : 'Saved'
                : settings.language === 'tr'
                  ? 'APK Linkini Bağla'
                  : 'Link APK'}
            </button>
          </div>
        </form>

        <div className="flex flex-wrap items-center gap-3">
          {directApkUrl && (
            <a
              href={directApkUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-11 px-5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              nova-music.apk İndir (Direkt)
            </a>
          )}

          {releasesPageUrl && (
            <a
              href={releasesPageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-11 px-4 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <ExternalLink className="w-4 h-4" />
              GitHub Releases
            </a>
          )}

          <div className="w-auto">
            <PWAInstallButton language={settings.language} />
          </div>

          <button
            type="button"
            onClick={onOpenAndroidInspector}
            className="h-10 px-4 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Code2 className="w-4 h-4" />
            {t.settings.inspectCode}
          </button>

          <a
            href="/api/download/android-zip"
            download="nova-music-android.zip"
            className="text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white underline underline-offset-4 whitespace-nowrap"
          >
            {settings.language === 'tr' ? 'Android Studio Kaynak Kodu (.zip)' : 'Android Studio Source (.zip)'}
          </a>
        </div>
      </section>

      {/* Appearance & Language */}
      <section className="space-y-4">
        <h2 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
          {t.settings.appearance}
        </h2>
        <div className="divide-y divide-zinc-200 dark:divide-zinc-800/80 border-t border-b border-zinc-200 dark:border-zinc-800/80">
          <div className="flex items-center justify-between gap-4 py-4">
            <div>
              <div className="text-sm font-medium text-zinc-950 dark:text-white">
                {t.settings.darkTheme}
              </div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                {t.settings.darkThemeDesc}
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  ...settings,
                  theme: settings.theme === 'dark' ? 'light' : 'dark',
                })
              }
              className="h-10 px-4 rounded-xl bg-zinc-200/80 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-900 dark:text-zinc-100 inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              {settings.theme === 'dark' ? (
                <>
                  <Moon className="w-3.5 h-3.5 text-blue-500" />
                  Koyu
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-500" />
                  Açık
                </>
              )}
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 py-4">
            <div>
              <div className="text-sm font-medium text-zinc-950 dark:text-white">
                {t.settings.language}
              </div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                {settings.language === 'tr' ? 'Türkçe' : 'English'}
              </div>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-zinc-200/70 dark:bg-zinc-900">
              <button
                type="button"
                onClick={() => onUpdateSettings({...settings, language: 'tr'})}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                  settings.language === 'tr'
                    ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                Türkçe
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({...settings, language: 'en'})}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                  settings.language === 'en'
                    ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                English
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Audio & Notifications */}
      <section className="space-y-4">
        <h2 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
          {t.settings.playback}
        </h2>
        <div className="divide-y divide-zinc-200 dark:divide-zinc-800/80 border-t border-b border-zinc-200 dark:border-zinc-800/80">
          <ToggleRow
            title={t.settings.notifications}
            description={t.settings.notificationsDesc}
            checked={settings.notificationsEnabled}
            onChange={(val) => onUpdateSettings({...settings, notificationsEnabled: val})}
          />
          <ToggleRow
            title={t.settings.normalization}
            description={t.settings.normalizationDesc}
            checked={settings.audioNormalization}
            onChange={(val) => onUpdateSettings({...settings, audioNormalization: val})}
          />
        </div>
      </section>

      {/* Cache & Storage */}
      <section className="space-y-4">
        <h2 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
          {t.settings.storage}
        </h2>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-4 border-t border-b border-zinc-200 dark:border-zinc-800/80">
          <div>
            <div className="text-sm font-medium text-zinc-950 dark:text-white font-mono-num">
              {storageKb} KB meta veri · {localTrackCount} yerel ses dosyası
            </div>
            {cacheMessage && (
              <div className="text-xs text-blue-600 dark:text-blue-400 mt-1">{cacheMessage}</div>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              onClearCache();
              setCacheMessage(
                settings.language === 'tr'
                  ? 'Arama geçmişi temizlendi.'
                  : 'Search history cleared.',
              );
            }}
            className="h-10 px-4 rounded-xl bg-zinc-200/80 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:text-red-500 text-xs font-medium text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {t.settings.clearCache}
          </button>
        </div>
      </section>

      {/* Privacy, License, Known Limitations, Version */}
      <section className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveDoc(activeDoc === 'privacy' ? null : 'privacy')}
            className="px-3.5 py-2 text-xs font-medium rounded-lg bg-zinc-200/70 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors"
          >
            {t.settings.privacy}
          </button>
          <button
            type="button"
            onClick={() => setActiveDoc(activeDoc === 'license' ? null : 'license')}
            className="px-3.5 py-2 text-xs font-medium rounded-lg bg-zinc-200/70 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors"
          >
            {t.settings.license}
          </button>
          <button
            type="button"
            onClick={() => setActiveDoc(activeDoc === 'limitations' ? null : 'limitations')}
            className="px-3.5 py-2 text-xs font-medium rounded-lg bg-zinc-200/70 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors"
          >
            {t.settings.limitations}
          </button>
        </div>

        {activeDoc && (
          <div className="p-5 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300 space-y-2">
            {activeDoc === 'privacy' && (
              <>
                <div className="flex items-center gap-2 font-semibold text-zinc-950 dark:text-white">
                  <ShieldCheck className="w-4 h-4 text-blue-500" />
                  {t.settings.privacy}
                </div>
                <p>
                  NOVA MUSIC kullanıcı davranışlarını izlemez, reklam profili oluşturmaz ve harici bir sunucuya kişisel kütüphane verisi göndermez. Favoriler, çalma listeleri, son dinlenenler ve eklediğiniz yerel ses dosyaları yalnızca cihazınızda (web sürümünde IndexedDB/localStorage, Android sürümünde Room Database &amp; DataStore) saklanır. API anahtarları kaynak kodda yer almaz.
                </p>
              </>
            )}
            {activeDoc === 'license' && (
              <>
                <div className="font-semibold text-zinc-950 dark:text-white">MIT License — NOVA MUSIC</div>
                <p>
                  Copyright (c) 2026 NOVA MUSIC Contributors. Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files to use, copy, modify, merge, publish, and distribute subject to the MIT license terms included in LICENSE.
                </p>
              </>
            )}
            {activeDoc === 'limitations' && (
              <>
                <div className="font-semibold text-zinc-950 dark:text-white">{t.settings.limitations}</div>
                <ul className="list-disc pl-4 space-y-1">
                  <li>
                    Resmi YouTube oynatıcısı, YouTube Hizmet Şartları gereği ekran kilitlendiğinde arka plan ses akışını desteklemez. Arka plan ve kilit ekranı oynatma, yerel ses dosyalarında (MP3, FLAC, WAV, AAC, OGG, M4A) Android Media3 üzerinden tam olarak çalışır.
                  </li>
                  <li>
                    Telefonun gücü tamamen kapatıldığında işletim sistemi gereği hiçbir uygulama ses çalamaz.
                  </li>
                  <li>
                    Doğrudan kurulabilir Android APK derlemesi için Android SDK ve JDK 17 gerekir; indirilebilir ZIP paketi içindeki GitHub Actions iş akışı (`android-ci.yml`) projeyi GitHub&apos;a yüklediğinizde otomatik olarak kurulabilir Debug ve Release APK üretir.
                  </li>
                </ul>
              </>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 text-xs text-zinc-500 dark:text-zinc-400">
          <span className="font-mono-num">
            {t.settings.version}: 1.0.0 · MIT Open Source
          </span>
          <a
            href="https://github.com/new"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-blue-600 dark:text-blue-400 hover:underline"
          >
            GitHub Deposu Oluştur
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </section>
    </div>
  );
}

interface ToggleRowProps {
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function ToggleRow({title, description, checked, onChange}: ToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-4">
      <div>
        <div className="text-sm font-medium text-zinc-950 dark:text-white">{title}</div>
        <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{description}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
          checked ? 'bg-blue-600' : 'bg-zinc-300 dark:bg-zinc-700'
        }`}
      >
        <span
          className={`block w-4 h-4 rounded-full bg-white transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}
