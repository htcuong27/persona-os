import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  BookmarkPlus,
  Film,
  FolderOpen,
  Image as ImageIcon,
  RefreshCw,
  Search,
  ShieldCheck,
  Unlink,
  X,
} from 'lucide-react';
import type { LocalMediaFileEntry, LocalMediaKind } from '../../db/localFolderService';
import type { LocalMediaFolderState } from '../../hooks/useLocalMediaFolder';
import { useTranslation } from '../../hooks/useTranslation';
import { formatFileSize } from '../../utils/format';

interface LocalMediaFolderDrawerProps {
  open: boolean;
  folder: LocalMediaFolderState;
  hasSelectedShot: boolean;
  onAttachToNewTake: (entry: LocalMediaFileEntry) => void;
  onClose: () => void;
}

export function LocalMediaFolderDrawer({
  open,
  folder,
  hasSelectedShot,
  onAttachToNewTake,
  onClose,
}: LocalMediaFolderDrawerProps) {
  const { t } = useTranslation();
  const [kindFilter, setKindFilter] = useState<'all' | LocalMediaKind>('all');
  const [search, setSearch] = useState('');
  const [previewEntry, setPreviewEntry] = useState<LocalMediaFileEntry | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fallbackInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!previewEntry?.file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(previewEntry.file);
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [previewEntry]);

  useEffect(() => {
    if (!open) {
      setPreviewEntry(null);
    }
  }, [open]);

  const filteredFiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return folder.files.filter((file) => {
      if (kindFilter !== 'all' && file.kind !== kindFilter) return false;
      if (!q) return true;
      return (
        file.name.toLowerCase().includes(q) || file.relativePath.toLowerCase().includes(q)
      );
    });
  }, [folder.files, kindFilter, search]);

  if (!open) return null;

  const handleFallbackChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      void folder.connectFallback(e.target.files);
    }
    e.target.value = '';
  };

  const handleConnectClick = () => {
    if (folder.isSupported) {
      void folder.connectDirectory();
    } else {
      fallbackInputRef.current?.click();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-xl flex-col border-l border-zinc-800 bg-zinc-900 shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-zinc-800 px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <FolderOpen className="h-4 w-4 text-indigo-400" />
              <h2 className="text-sm font-semibold text-zinc-100">{t.localFolder.drawerTitle}</h2>
            </div>
            <p className="mt-0.5 text-[11px] text-zinc-400">{t.localFolder.drawerSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
            aria-label={t.common.close}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-zinc-800/80 bg-zinc-950/60 px-5 py-3">
          {!folder.folderName ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-zinc-400">{t.localFolder.notConnected}</p>
              <button
                type="button"
                onClick={handleConnectClick}
                className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
              >
                <FolderOpen className="h-3.5 w-3.5" />
                {t.localFolder.connectButton}
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-mono-code text-xs font-semibold text-emerald-300">
                  {folder.folderName}
                </p>
                <p className="text-[10px] text-zinc-500">
                  {t.localFolder.fileCount(folder.files.length)}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {folder.needsPermission ? (
                  <button
                    type="button"
                    onClick={() => void folder.grantAndRefresh()}
                    className="inline-flex items-center gap-1 rounded-md bg-amber-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-amber-500"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {t.localFolder.reauthorizeButton}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void folder.grantAndRefresh()}
                    title={t.localFolder.refreshButton}
                    className="rounded-md border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 hover:border-zinc-700 hover:text-zinc-100"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${folder.isScanning ? 'animate-spin' : ''}`} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleConnectClick}
                  className="rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-zinc-300 hover:border-zinc-700"
                >
                  {t.localFolder.changeButton}
                </button>
                <button
                  type="button"
                  onClick={() => void folder.disconnect()}
                  title={t.localFolder.disconnectButton}
                  className="rounded-md border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 hover:border-red-500/40 hover:text-red-400"
                >
                  <Unlink className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          <input
            ref={fallbackInputRef}
            type="file"
            multiple
            accept="video/*,image/*"
            onChange={handleFallbackChange}
            className="hidden"
          />
        </div>

        {previewEntry && previewUrl && (
          <div className="border-b border-zinc-800 bg-zinc-950 p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-mono-code text-xs font-medium text-zinc-100">
                  {previewEntry.relativePath}
                </p>
                <p className="text-[10px] text-zinc-500">
                  {previewEntry.mimeType} · {formatFileSize(previewEntry.sizeBytes)}
                </p>
              </div>
              {hasSelectedShot && (
                <button
                  type="button"
                  onClick={() => onAttachToNewTake(previewEntry)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-emerald-500"
                >
                  <BookmarkPlus className="h-3.5 w-3.5" />
                  {t.localFolder.attachToTakeButton}
                </button>
              )}
            </div>

            <div className="flex max-h-64 items-center justify-center overflow-hidden rounded-md border border-zinc-800 bg-black">
              {previewEntry.kind === 'video' ? (
                <video
                  key={previewUrl}
                  src={previewUrl}
                  controls
                  playsInline
                  className="max-h-64 w-full object-contain"
                />
              ) : (
                <img
                  src={previewUrl}
                  alt={previewEntry.name}
                  className="max-h-64 w-full object-contain"
                />
              )}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/70 px-5 py-2.5">
          <div className="inline-flex rounded-md border border-zinc-800 bg-zinc-950 p-0.5 text-[11px]">
            {(['all', 'video', 'image'] as const).map((kind) => (
              <button
                key={kind}
                type="button"
                onClick={() => setKindFilter(kind)}
                className={`rounded px-2 py-0.5 font-medium transition-colors ${
                  kindFilter === kind
                    ? 'bg-indigo-600 text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {t.localFolder.filters[kind]}
              </button>
            ))}
          </div>

          <div className="relative flex-1 sm:max-w-[200px]">
            <Search className="pointer-events-none absolute top-1/2 left-2 h-3 w-3 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.localFolder.searchPlaceholder}
              className="w-full rounded-md border border-zinc-800 bg-zinc-950 py-1 pr-2 pl-7 text-[11px] text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {filteredFiles.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-zinc-800 py-12 text-center">
              <FolderOpen className="mb-2 h-6 w-6 text-zinc-600" />
              <p className="text-xs font-medium text-zinc-400">{t.localFolder.emptyListTitle}</p>
              <p className="mt-1 max-w-xs text-[11px] text-zinc-500">
                {t.localFolder.emptyListHint}
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {filteredFiles.map((entry) => {
                const isSelected = previewEntry?.relativePath === entry.relativePath;
                return (
                  <div
                    key={entry.relativePath}
                    onClick={() => setPreviewEntry(entry)}
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-md border px-3 py-2 transition-colors ${
                      isSelected
                        ? 'border-indigo-500/70 bg-indigo-500/12'
                        : 'border-zinc-800/80 bg-zinc-950/70 hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      {entry.kind === 'video' ? (
                        <Film className="h-4 w-4 shrink-0 text-amber-400" />
                      ) : (
                        <ImageIcon className="h-4 w-4 shrink-0 text-sky-400" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-zinc-100">{entry.name}</p>
                        <p className="truncate font-mono-code text-[10px] text-zinc-500">
                          {entry.relativePath} · {formatFileSize(entry.sizeBytes)}
                        </p>
                      </div>
                    </div>

                    {hasSelectedShot && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onAttachToNewTake(entry);
                        }}
                        className="shrink-0 rounded border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-[10px] font-medium text-emerald-300 hover:bg-emerald-500/20"
                      >
                        {t.localFolder.useForTake}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
