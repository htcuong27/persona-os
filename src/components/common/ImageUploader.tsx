import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { useMediaUrl } from '../../hooks/useMediaUrl';
import { useTranslation } from '../../hooks/useTranslation';

interface ImageUploaderProps {
  existingMediaId?: string;
  pendingFile: File | null;
  removedExisting: boolean;
  onSelectFile: (file: File) => void;
  onClear: () => void;
  label?: string;
  aspectClassName?: string;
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
}: ImageUploaderProps) {
  const { t } = useTranslation();
  const resolvedLabel = label ?? t.imageUploader.defaultLabel;
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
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

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError(t.imageUploader.invalidType);
      return;
    }
    setError(null);
    onSelectFile(file);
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
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <label className="text-xs font-medium text-zinc-300">{resolvedLabel}</label>
        {previewUrl && (
          <button
            type="button"
            onClick={() => {
              setError(null);
              onClear();
            }}
            className="inline-flex items-center gap-1 text-[11px] text-red-400 transition-colors hover:text-red-300"
          >
            <Trash2 className="h-3 w-3" />
            {t.imageUploader.remove}
          </button>
        )}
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
          className={`group relative overflow-hidden rounded-md border border-zinc-800 bg-zinc-950 ${aspectClassName}`}
        >
          <img src={previewUrl} alt={resolvedLabel} className="h-full w-full object-cover" />
          <div className="absolute inset-0 flex items-center justify-center bg-black/55 opacity-0 transition-opacity group-hover:opacity-100">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900/90 px-3 py-1.5 text-xs font-medium text-zinc-100 hover:bg-zinc-800"
            >
              <Upload className="h-3.5 w-3.5" />
              {t.imageUploader.replaceImage}
            </button>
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
              ? 'border-indigo-500 bg-indigo-500/10'
              : 'border-zinc-700/80 bg-zinc-950/60 hover:border-zinc-600 hover:bg-zinc-900/60'
          }`}
        >
          <Upload className="mb-2 h-5 w-5 text-zinc-500" />
          <p className="text-xs font-medium text-zinc-300">{t.imageUploader.dropHint}</p>
          <p className="mt-0.5 text-[11px] text-zinc-500">{t.imageUploader.formatHint}</p>
        </div>
      )}

      {error && <p className="mt-1 text-[11px] text-red-400">{error}</p>}
    </div>
  );
}
