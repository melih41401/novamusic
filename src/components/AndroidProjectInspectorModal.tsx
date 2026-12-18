import {Download, FileCode2, FolderTree, X} from 'lucide-react';
import {useEffect, useState} from 'react';

interface AndroidFileItem {
  path: string;
  size: number;
}

interface AndroidProjectInspectorModalProps {
  open: boolean;
  onClose: () => void;
  language: 'tr' | 'en';
}

export function AndroidProjectInspectorModal({
  open,
  onClose,
  language,
}: AndroidProjectInspectorModalProps) {
  const [files, setFiles] = useState<AndroidFileItem[]>([]);
  const [selectedPath, setSelectedPath] = useState<string>('README.md');
  const [fileContent, setFileContent] = useState<string>('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    void fetch('/api/android-files')
      .then((r) => r.json())
      .then((data: {files?: AndroidFileItem[]}) => {
        const list = data.files || [];
        setFiles(list);
        if (list.length > 0 && !list.some((f) => f.path === selectedPath)) {
          setSelectedPath(list[0].path);
        }
      });
  }, [open, selectedPath]);

  useEffect(() => {
    if (!open || !selectedPath) return;
    setLoading(true);
    void fetch(`/api/android-files/content?path=${encodeURIComponent(selectedPath)}`)
      .then((r) => r.json())
      .then((data: {content?: string}) => {
        setFileContent(data.content || '');
      })
      .finally(() => setLoading(false));
  }, [open, selectedPath]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-6xl h-[85vh] rounded-2xl bg-white dark:bg-[#0D0D11] border border-zinc-200 dark:border-zinc-800 flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-3 min-w-0">
            <FolderTree className="w-5 h-5 text-blue-500 shrink-0" />
            <div className="min-w-0">
              <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-white truncate">
                {language === 'tr'
                  ? 'NOVA MUSIC — Android Studio Projesi (Kotlin · Compose · Media3 · Room)'
                  : 'NOVA MUSIC — Android Studio Project (Kotlin · Compose · Media3 · Room)'}
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono-num">
                {files.length} {language === 'tr' ? 'kaynak dosya · GitHub Actions CI/CD hazır' : 'source files · GitHub Actions CI/CD ready'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href="/api/download/android-zip"
              download="nova-music-android.zip"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              nova-music-android.zip
            </a>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
              aria-label="Kapat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[300px_1fr]">
          <div className="border-b md:border-b-0 md:border-r border-zinc-200 dark:border-zinc-800 overflow-y-auto p-3 space-y-1 bg-zinc-50 dark:bg-[#09090B]">
            {files.map((file) => {
              const active = file.path === selectedPath;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left text-xs transition-colors ${
                    active
                      ? 'bg-blue-600/15 text-blue-600 dark:text-blue-400 font-medium'
                      : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800/60'
                  }`}
                >
                  <FileCode2 className="w-3.5 h-3.5 shrink-0 opacity-70" />
                  <span className="truncate">{file.path}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col min-h-0 overflow-hidden bg-white dark:bg-[#0D0D11]">
            <div className="px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 text-xs font-mono text-zinc-500 dark:text-zinc-400 truncate">
              nova-music-android/{selectedPath}
            </div>
            <div className="flex-1 overflow-auto p-4">
              {loading ? (
                <div className="text-xs text-zinc-500">Yükleniyor...</div>
              ) : (
                <pre className="text-xs leading-relaxed font-mono text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap break-words">
                  {fileContent}
                </pre>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
