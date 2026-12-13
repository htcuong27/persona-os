import { ImagePlus } from 'lucide-react';
import { useRef } from 'react';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';

type AddImageProps = { name: string; className?: string } & (
  | { onEdit: () => void; onFile?: never }
  | { onFile: (file: File) => void; onEdit?: never }
);

export function AddImage({ name, className = '', onEdit, onFile }: AddImageProps) {
  const { t } = useTranslation();
  const addToast = usePersonaStore((s) => s.addToast);
  const input = useRef<HTMLInputElement>(null);
  const label = t.imageUploader.addImage;
  return (
    <>
      <button
        type="button"
        aria-label={`${label} · ${name}`}
        title={`${label} · ${name}`}
        className={`nodrag flex w-full cursor-pointer flex-wrap items-center justify-center gap-1 rounded-md border border-dashed border-amber-400/60 bg-amber-500/10 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-300 ${className}`}
        onClick={(event) => {
          event.stopPropagation();
          if (onEdit) onEdit();
          else input.current?.click();
        }}
      >
        <ImagePlus className="size-4 shrink-0" />
        {label}
      </button>
      {onFile && (
        <input
          hidden
          type="file"
          ref={input}
          accept="image/jpeg,image/png,image/webp"
          onClick={(event) => event.stopPropagation()}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (!file) return;
            if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
              addToast(t.imageUploader.invalidType, 'error');
              return;
            }
            onFile(file);
          }}
        />
      )}
    </>
  );
}
