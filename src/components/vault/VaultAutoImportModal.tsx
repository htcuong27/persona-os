import { useMemo, useRef, useState, type FormEvent } from 'react';
import { Check, Copy, Globe, Sparkles, Upload, Webhook } from 'lucide-react';
import { ACCEPTED_IMAGE_TYPES } from '../../constants/dnd';
import { useImagePaste } from '../../hooks/useImagePaste';
import { useTranslation } from '../../hooks/useTranslation';
import type { VaultItemType } from '../../types/models';
import { Button, Input, Modal, SegmentedControl, type SegmentedOption } from '../ui';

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
  const pasteContainerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [tab, setTab] = useState<ImportTab>('upload');
  const [imageUrl, setImageUrl] = useState('');
  const [isFetchingUrl, setIsFetchingUrl] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useImagePaste({
    containerRef: pasteContainerRef,
    enabled: open && tab === 'upload',
    onPasteFiles: (files) => {
      const accepted = files.filter((file) => ACCEPTED_IMAGE_TYPES.includes(file.type));
      if (accepted.length === 0) return;
      onClose();
      void onImportFiles(accepted);
    },
  });

  const tabOptions = useMemo<SegmentedOption<ImportTab>[]>(
    () => [
      {
        value: 'upload',
        label: t.vault.autoImportUploadTab,
        icon: <Upload className="h-3.5 w-3.5" />,
      },
      {
        value: 'url',
        label: t.vault.autoImportUrlTab,
        icon: <Globe className="h-3.5 w-3.5" />,
      },
      {
        value: 'api',
        label: t.vault.autoImportApiTab,
        icon: <Webhook className="h-3.5 w-3.5" />,
      },
    ],
    [t.vault.autoImportApiTab, t.vault.autoImportUploadTab, t.vault.autoImportUrlTab],
  );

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
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      icon={<Sparkles className="h-4 w-4 text-cyan-400" />}
      title={t.vault.autoImportModalTitle}
      subtitle={t.vault.autoImportModalDesc}
      bodyClassName="p-0"
    >
      <div ref={pasteContainerRef}>
        <div className="border-b border-zinc-800/80 bg-zinc-950/60 px-5 py-2">
          <SegmentedControl
            size="sm"
            value={tab}
            onChange={setTab}
            options={tabOptions}
            className="border-0 bg-transparent p-0"
          />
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
              <Input
                type="url"
                size="md"
                required
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder={t.vault.autoImportUrlPlaceholder}
                className="border-zinc-700 placeholder-zinc-500"
              />
              {urlError && (
                <p className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-300">
                  {urlError}
                </p>
              )}
              <Button
                type="submit"
                variant="primary"
                size="md"
                fullWidth
                loading={isFetchingUrl}
                disabled={!imageUrl.trim()}
                leftIcon={<Sparkles className="h-3.5 w-3.5" />}
              >
                {t.vault.autoImportUrlButton}
              </Button>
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
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void handleCopyPayload()}
                leftIcon={
                  copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )
                }
              >
                {copied ? t.vault.autoImportCopied : t.vault.autoImportCopyPayload}
              </Button>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
