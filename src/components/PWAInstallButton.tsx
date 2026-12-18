import {Download, ExternalLink, Smartphone, WifiOff, X} from 'lucide-react';
import {useState} from 'react';
import {useOnlineStatus, usePWAInstall} from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  language: 'tr' | 'en';
  compact?: boolean;
}

export function PWAInstallButton({language, compact = false}: PWAInstallButtonProps) {
  const {isInstallable, isInstalled, isIOS, isInIframe, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const label = language === 'tr' ? (compact ? 'Yükle' : 'Uygulamayı Yükle') : compact ? 'Install' : 'Install App';

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className={
          compact
            ? 'h-9 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0'
            : 'w-full h-10 px-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0'
        }
      >
        <Smartphone className="w-3.5 h-3.5 shrink-0" />
        <span>{label}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
                {language === 'tr' ? 'NOVA MUSIC Uygulamasını Yükle' : 'Install NOVA MUSIC'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
                aria-label="Kapat"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isInIframe ? (
              <div className="space-y-3 text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                <p>
                  {language === 'tr'
                    ? 'Tarayıcı güvenlik kuralları gereği uygulama yükleme (Ana Ekrana Ekle) penceresi önizleme çerçevesi (iframe) içinde engellenir. Uygulamayı kendi sekmesinde açtığınızda Android ve Masaüstünde tek dokunuşla yüklenir.'
                    : 'Browsers block PWA installation prompts inside embedded preview frames. Open the app in its own browser tab to install directly to your home screen.'}
                </p>
                <a
                  href={window.location.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-11 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                  {language === 'tr' ? 'Yeni Sekmede Aç ve Yükle' : 'Open in New Tab to Install'}
                </a>
              </div>
            ) : isIOS ? (
              <ol className="list-decimal pl-5 space-y-2 text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                <li>
                  {language === 'tr'
                    ? 'Safari alt çubuğundaki Paylaş simgesine dokunun.'
                    : 'Tap the Share button in the Safari toolbar.'}
                </li>
                <li>
                  {language === 'tr'
                    ? 'Aşağı kaydırıp "Ana Ekrana Ekle" seçeneğine dokunun.'
                    : 'Scroll down and tap "Add to Home Screen".'}
                </li>
              </ol>
            ) : (
              <ol className="list-decimal pl-5 space-y-2 text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                <li>
                  {language === 'tr'
                    ? 'Chrome sağ üst köşedeki üç nokta (⋮) menüsüne dokunun.'
                    : 'Tap the three-dot (⋮) menu in Chrome.'}
                </li>
                <li>
                  {language === 'tr'
                    ? '"Ana ekrana ekle" > "Uygulamayı yükle" seçeneğine dokunun.'
                    : 'Tap "Add to Home screen" > "Install app".'}
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full h-10 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors"
            >
              {language === 'tr' ? 'Tamam' : 'Close'}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator({
  language,
  localTrackCount = 0,
  onOpenLibrary,
}: {
  language: 'tr' | 'en';
  localTrackCount?: number;
  onOpenLibrary?: () => void;
}) {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 md:bottom-5 left-4 right-4 sm:right-auto z-50 flex items-center justify-between gap-3 rounded-xl bg-amber-600 px-3.5 py-2.5 text-xs font-medium text-white shadow-lg">
      <div className="flex items-center gap-2 min-w-0">
        <WifiOff className="w-3.5 h-3.5 shrink-0" />
        <span className="truncate">
          {language === 'tr'
            ? `Çevrimdışı Mod · ${localTrackCount} yerel şarkı hazır`
            : `Offline Mode · ${localTrackCount} local tracks ready`}
        </span>
      </div>
      {onOpenLibrary && (
        <button
          type="button"
          onClick={onOpenLibrary}
          className="px-2.5 py-1 rounded-lg bg-black/25 hover:bg-black/35 text-white text-[11px] font-semibold whitespace-nowrap shrink-0"
        >
          {language === 'tr' ? 'Çevrimdışı Çal' : 'Play Offline'}
        </button>
      )}
    </div>
  );
}

export function DirectApkBadgeIcon() {
  return <Download className="w-4 h-4 shrink-0" />;
}
