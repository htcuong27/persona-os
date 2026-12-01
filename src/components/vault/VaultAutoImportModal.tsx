import { useRef, useState, type FormEvent } from 'react';
import { Check, Copy, Globe, Loader2, Sparkles, Upload, Webhook, X } from 'lucide-react';
import { ACCEPTED_IMAGE_TYPES } from '../../constants/dnd';
import { useImagePaste } from '../../hooks/useImagePaste';
import { useTranslation } from '../../hooks/useTranslation';
import type { VaultItemType } from '../../types/models';

type ImportTab = 'upload' | 'url' | 'api';

interface VaultAutoImportModalProps {
  open: boolean;
  personaId: string;
  hintType?: VaultItemType;
  onClose: () => void;
  onImportFiles: (files: File[]) => Promise<void>;
}

export function VaultAutoImportModal({
  open,
  personaId,
  hintType,
  onClose,
  onImportFiles,
}: VaultAutoImportModalProps) {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [tab, setTab] = useState<ImportTab>('upload');
  const [imageUrl, setImageUrl] = useState('');
  const [isFetchingUrl, setIsFetchingUrl] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useImagePaste({
    containerRef: dialogRef,
    enabled: open && tab === 'upload',
    onPasteFiles: (files) => {
      const accepted = files.filter((file) => ACCEPTED_IMAGE_TYPES.includes(file.type));
      if (accepted.length === 0) return;
      onClose();
      void onImportFiles(accepted);
    },
  });

  if (!open) return null;

  const samplePayload = JSON.stringify(
    {
      personaId,
      event: 'vault.asset.ingest',
      asset: {
        type: hintType ?? 'wardrobe',
        imageUrl: 'https://cdn.example.com/generated-asset.webp',
        name: 'Auto-generated Asset (optional — Vision will infer if omitted)',
        promptDescription: 'Optional English prompt description',
        source: 'custom-ai-generator',
      },
    },
    null,
    2,
  );

  const handleSelectFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList).filter((file) => ACCEPTED_IMAGE_TYPES.includes(file.type));
    if (files.length === 0) return;
    onClose();
    await onImportFiles(files);
  };

  const handleImportUrl = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = imageUrl.trim();
    if (!trimmed) return;

    setIsFetchingUrl(true);
    setUrlError(null);
    try {
      const response = await fetch(trimmed);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const blob = await response.blob();
      if (!blob.type.startsWith('image/')) {
        throw new Error('Not an image');
      }
      const ext = blob.type.split('/')[1] || 'webp';
      const file = new File([blob], `imported-${Date.now()}.${ext}`, { type: blob.type });
      setImageUrl('');
      onClose();
      await onImportFiles([file]);
    } catch {
      setUrlError(t.vault.autoImportUrlFailed);
    } finally {
      setIsFetchingUrl(false);
    }
  };

  const handleCopyPayload = async () => {
    await navigator.clipboard.writeText(samplePayload);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      ref={dialogRef}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="flex w-full max-w-lg flex-col rounded-lg border border-zinc-800 bg-zinc-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-zinc-800 px-5 py-3.5">
          <div>
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-zinc-100">
              <Sparkles className="h-4 w-4 text-cyan-400" />
              {t.vault.autoImportModalTitle}
            </h2>
            <p className="mt-0.5 text-[11px] text-zinc-400">{t.vault.autoImportModalDesc}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-1 border-b border-zinc-800/80 bg-zinc-950/60 px-5 py-2">
          <button
            type="button"
            onClick={() => setTab('upload')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
              tab === 'upload'
                ? 'bg-cyan-500 font-semibold text-zinc-950'
                : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
            }`}
          >
            <Upload className="h-3.5 w-3.5" />
            {t.vault.autoImportUploadTab}
          </button>
          <button
            type="button"
            onClick={() => setTab('url')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
              tab === 'url'
                ? 'bg-cyan-500 font-semibold text-zinc-950'
                : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            {t.vault.autoImportUrlTab}
          </button>
          <button
            type="button"
            onClick={() => setTab('api')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
              tab === 'api'
                ? 'bg-cyan-500 font-semibold text-zinc-950'
                : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
            }`}
          >
            <Webhook className="h-3.5 w-3.5" />
            {t.vault.autoImportApiTab}
          </button>
        </div>

        <div className="p-5">
          {tab === 'upload' && (
            <div className="space-y-3">
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_IMAGE_TYPES.join(',')}
                multiple
                className="hidden"
                onChange={(e) => void handleSelectFiles(e.target.files)}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full flex-col items-center justify-center rounded-lg border-2 border-dashed border-zinc-700 bg-zinc-950/70 px-4 py-10 text-center transition-colors hover:border-cyan-500/60 hover:bg-cyan-950/20"
              >
                <Upload className="mb-2 h-7 w-7 text-cyan-400" />
                <span className="text-xs font-semibold text-zinc-100">
                  {t.vault.autoImportDropCta}
                </span>
                <span className="mt-1 text-[11px] text-zinc-400">{t.vault.pasteHint}</span>
              </button>
            </div>
          )}

          {tab === 'url' && (
            <form onSubmit={(e) => void handleImportUrl(e)} className="space-y-3">
              <input
                type="url"
                required
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder={t.vault.autoImportUrlPlaceholder}
                className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:border-cyan-500 focus:outline-none"
              />
              {urlError && (
                <p className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-300">
                  {urlError}
                </p>
              )}
              <button
                type="submit"
                disabled={isFetchingUrl || !imageUrl.trim()}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-cyan-500 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-cyan-400 disabled:opacity-50"
              >
                {isFetchingUrl ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                {t.vault.autoImportUrlButton}
              </button>
            </form>
          )}

          {tab === 'api' && (
            <div className="space-y-3">
              <p className="text-[11px] leading-relaxed text-zinc-400">
                {t.vault.autoImportApiHint}
              </p>
              <pre className="max-h-52 overflow-auto rounded-md border border-zinc-800 bg-zinc-950 p-3 font-mono-code text-[11px] leading-relaxed text-cyan-200">
                {samplePayload}
              </pre>
              <button
                type="button"
                onClick={() => void handleCopyPayload()}
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-700"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    {t.vault.autoImportCopied}
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    {t.vault.autoImportCopyPayload}
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
