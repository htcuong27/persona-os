import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type RefObject } from 'react';
import { ClipboardPaste, Trash2, Upload, ZoomIn } from 'lucide-react';
import { readImageFromClipboard, useImagePaste } from '../../hooks/useImagePaste';
import { useMediaUrl } from '../../hooks/useMediaUrl';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import { Button } from '../ui';
import { ImageLightbox } from './ImageLightbox';

interface ImageUploaderProps {
  existingMediaId?: string;
  pendingFile: File | null;
  removedExisting: boolean;
  onSelectFile: (file: File) => void;
  onClear: () => void;
  label?: string;
  aspectClassName?: string;
  enablePaste?: boolean;
  pasteFocusScopeRef?: RefObject<HTMLElement | null>;
  pastePriority?: number;
}

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function ImageUploader({
  existingMediaId,
  pendingFile,
  removedExisting,
  onSelectFile,
  onClear,
  label,
  aspectClassName = 'aspect-video',
  enablePaste = true,
  pasteFocusScopeRef,
  pastePriority = 0,
}: ImageUploaderProps) {
  const { t } = useTranslation();
  const addToast = usePersonaStore((s) => s.addToast);
  const resolvedLabel = label ?? t.imageUploader.defaultLabel;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingPreviewUrl, setPendingPreviewUrl] = useState<string | null>(null);

  const activeExistingId = removedExisting ? undefined : existingMediaId;
  const { url: existingUrl } = useMediaUrl(pendingFile ? undefined : activeExistingId);

  useEffect(() => {
    if (!pendingFile) {
      setPendingPreviewUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(pendingFile);
    setPendingPreviewUrl(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [pendingFile]);

  const previewUrl = pendingPreviewUrl ?? existingUrl;

  const handleFile = (file: File | undefined, fromPaste = false) => {
    if (!file) return;
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError(t.imageUploader.invalidType);
      return;
    }
    setError(null);
    onSelectFile(file);
    if (fromPaste) {
      addToast(t.imageUploader.pastedToast, 'success');
    }
  };

  useImagePaste({
    containerRef,
    focusScopeRef: pasteFocusScopeRef,
    enabled: enablePaste,
    priority: pastePriority,
    onPasteFile: (file) => handleFile(file, true),
  });

  const handlePasteClick = async () => {
    const result = await readImageFromClipboard(ACCEPTED_TYPES);
    if (result.status === 'ok') {
      handleFile(result.file, true);
      return;
    }
    if (result.status === 'no-image') {
      setError(t.imageUploader.noImageInClipboard);
    } else if (result.status === 'denied') {
      setError(t.imageUploader.pastePermissionDenied);
    } else {
      setError(t.imageUploader.pasteShortcutHint);
    }
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    handleFile(e.target.files?.[0]);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFile(e.dataTransfer.files?.[0]);
  };

  return (
    <div ref={containerRef}>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label className="text-xs font-medium text-zinc-300">{resolvedLabel}</label>
        <div className="flex items-center gap-1.5">
          {enablePaste && (
            <Button
              variant="ghost"
              size="xs"
              onClick={() => void handlePasteClick()}
              title={t.imageUploader.pasteTitle}
              leftIcon={<ClipboardPaste className="h-3 w-3" />}
              className="h-6 px-1.5 hover:bg-transparent hover:text-cyan-300"
            >
              {t.imageUploader.paste}
            </Button>
          )}
          {previewUrl && (
            <Button
              variant="ghost"
              size="xs"
              onClick={() => {
                setError(null);
                onClear();
              }}
              leftIcon={<Trash2 className="h-3 w-3" />}
              className="h-6 px-1.5 text-red-400 hover:bg-transparent hover:text-red-300"
            >
              {t.imageUploader.remove}
            </Button>
          )}
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleInputChange}
        className="hidden"
      />

      {previewUrl ? (
        <div
          onClick={() => setIsLightboxOpen(true)}
          className={`group relative cursor-zoom-in overflow-hidden rounded-md border border-zinc-800 bg-zinc-950 ${aspectClassName}`}
        >
          <img src={previewUrl} alt={resolvedLabel} className="h-full w-full object-contain" />
          <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/55 opacity-0 transition-opacity group-hover:opacity-100">
            <Button
              variant="secondary"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                setIsLightboxOpen(true);
              }}
              leftIcon={<ZoomIn className="h-3.5 w-3.5" />}
              className="bg-zinc-900/90 text-zinc-100"
            >
              {t.imageUploader.zoomImage}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                inputRef.current?.click();
              }}
              leftIcon={<Upload className="h-3.5 w-3.5" />}
              className="bg-zinc-900/90 text-zinc-100"
            >
              {t.imageUploader.replaceImage}
            </Button>
          </div>
        </div>
      ) : (
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed px-4 py-6 text-center transition-colors ${
            isDragging
              ? 'border-cyan-500 bg-cyan-500/10'
              : 'border-amber-400/60 bg-amber-500/5 hover:bg-amber-500/10'
          }`}
        >
          <Upload className="mb-2 h-5 w-5 text-amber-300" />
          <strong className="mb-1 text-xs text-amber-300">{t.imageUploader.addImage}</strong>
          <p className="text-xs font-medium text-zinc-300">{t.imageUploader.dropHint}</p>
          <p className="mt-0.5 text-[11px] text-zinc-500">{t.imageUploader.formatHint}</p>
        </div>
      )}

      {error && <p className="mt-1 text-[11px] text-red-400">{error}</p>}

      <ImageLightbox
        open={isLightboxOpen}
        src={previewUrl ?? undefined}
        alt={resolvedLabel}
        onClose={() => setIsLightboxOpen(false)}
      />
    </div>
  );
}
