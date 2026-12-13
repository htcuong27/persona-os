import { AddImage } from '../common/AddImage';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import type { ActivityShot } from '../../types/models';
import { MediaImage } from '../common/MediaImage';
import { resolveShotPreview } from '../storyboard/shotDisplay';
import { IconButton } from '../ui';

interface ShotPreviewProps {
  onFile: (shot: ActivityShot, file: File) => void;
  shots: ActivityShot[];
  index: number;
  onSelect: (id: string) => void;
}

export function ShotPreview({ shots, index, onSelect, onFile }: ShotPreviewProps) {
  const { t } = useTranslation();
  const shot = shots[index];
  const preview = resolveShotPreview(shot);

  return (
    <section className="flex min-h-0 min-w-0 shrink-0 flex-col items-center justify-center gap-4 rounded-(--panel-radius) bg-(--stage) p-4">
      <div className="relative flex min-h-0 max-w-full justify-center overflow-hidden rounded-lg">
        <span className="absolute top-2 left-2 z-10 rounded bg-black/70 px-2 py-1 text-xs text-white">
          {index + 1} / {shots.length}
        </span>
        {preview.remotePreviewUrl && !preview.previewMediaId ? (
          <img
            src={preview.remotePreviewUrl}
            alt={shot.title}
            className="max-h-[40dvh] max-w-full object-contain lg:max-h-full"
          />
        ) : !preview.previewMediaId ? (
          <div className="w-48">
            <AddImage name={shot.title} className="min-h-40" onFile={(file) => onFile(shot, file)} />
          </div>
        ) : (
          <MediaImage
            mediaId={preview.previewMediaId}
            alt={shot.title}
            className="max-h-[40dvh] max-w-full object-contain lg:max-h-full"
            placeholderClassName="flex min-h-40 w-40 items-center justify-center text-zinc-600"
          />
        )}
      </div>
      <div className="flex w-full shrink-0 items-center justify-evenly gap-3">
        <IconButton
          aria-label={t.studio.prevShot}
          disabled={index === 0}
          onClick={() => onSelect(shots[index - 1].id)}
          icon={<ChevronLeft className="size-4" />}
          className="rounded-full! bg-zinc-900"
        />
        <h2 className="truncate text-sm font-semibold">{shot.title}</h2>
        <IconButton
          aria-label={t.studio.nextShot}
          disabled={index === shots.length - 1}
          onClick={() => onSelect(shots[index + 1].id)}
          icon={<ChevronRight className="size-4" />}
          className="rounded-full! bg-zinc-900"
        />
      </div>
    </section>
  );
}
