import { memo, useMemo, useState, type DragEvent } from 'react';
import { ArrowLeft, ArrowRight, Camera, Copy, Trash2, ZoomIn } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import type { Asset, Shot } from '../../types/models';
import { ImageLightbox } from '../common/ImageLightbox';
import { MediaImage } from '../common/MediaImage';

interface ShotCardGridProps {
  shot: Shot;
  shotIndex: number;
  shotCode: string;
  assetMap: ReadonlyMap<string, Asset>;
  isSelected: boolean;
  canMovePrev: boolean;
  canMoveNext: boolean;
  onSelect: (shotId: string) => void;
  onDuplicate: (shotId: string) => void;
  onDelete: (shotId: string) => void;
  onMove: (fromIndex: number, toIndex: number) => void;
  onDragStart: (index: number, e: DragEvent<HTMLDivElement>) => void;
  onDragOver: (e: DragEvent<HTMLDivElement>) => void;
  onDrop: (index: number, e: DragEvent<HTMLDivElement>) => void;
}

export const ShotCardGrid = memo(function ShotCardGrid({
  shot,
  shotIndex,
  shotCode,
  assetMap,
  isSelected,
  canMovePrev,
  canMoveNext,
  onSelect,
  onDuplicate,
  onDelete,
  onMove,
  onDragStart,
  onDragOver,
  onDrop,
}: ShotCardGridProps) {
  const { t } = useTranslation();
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const linkedAssets = useMemo(() => {
    const resolved: Asset[] = [];
    for (const id of shot.assetIds) {
      const asset = assetMap.get(id);
      if (asset) resolved.push(asset);
    }
    return resolved;
  }, [assetMap, shot.assetIds]);

  const motionLabel = t.cinematography.cameraMotions[shot.cameraMotion] ?? shot.cameraMotion;

  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(shotIndex, e)}
      onDragOver={onDragOver}
      onDrop={(e) => onDrop(shotIndex, e)}
      onClick={() => onSelect(shot.id)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(shot.id);
        }
      }}
      className={`group flex cursor-pointer flex-col overflow-hidden rounded-lg border transition-all ${
        isSelected
          ? 'border-indigo-500 bg-zinc-900 ring-1 ring-indigo-500/40'
          : 'border-zinc-800/90 bg-zinc-900/50 hover:border-zinc-700 hover:bg-zinc-900/80'
      }`}
    >
      <div className="relative aspect-video w-full overflow-hidden border-b border-zinc-800/80 bg-zinc-950">
        <MediaImage
          mediaId={shot.keyframeImageId}
          alt={shot.title}
          className="h-full w-full object-contain"
          placeholderClassName="flex h-full w-full items-center justify-center bg-zinc-950 text-zinc-700"
          iconClassName="h-6 w-6"
        />

        <div className="absolute top-2 left-2 flex items-center gap-1.5">
          <span className="rounded bg-black/75 px-1.5 py-0.5 font-mono-code text-[10px] font-semibold text-indigo-300 backdrop-blur-sm">
            {shotCode}
          </span>
          <span className="rounded bg-black/75 px-1.5 py-0.5 font-mono-code text-[10px] text-amber-300 backdrop-blur-sm">
            {shot.durationSec}s
          </span>
        </div>

        <div
          className="absolute top-2 right-2 flex items-center gap-0.5 rounded bg-black/75 p-0.5 opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100"
          onClick={(e) => e.stopPropagation()}
        >
          {shot.keyframeImageId && (
            <button
              type="button"
              onClick={() => setIsLightboxOpen(true)}
              className="rounded p-1 text-zinc-300 hover:bg-zinc-800 hover:text-indigo-300"
              title={t.imageUploader.zoomImage}
            >
              <ZoomIn className="h-3 w-3" />
            </button>
          )}
          <button
            type="button"
            disabled={!canMovePrev}
            onClick={() => onMove(shotIndex, shotIndex - 1)}
            className="rounded p-1 text-zinc-300 hover:bg-zinc-800 disabled:opacity-30"
            title={t.storyboard.moveEarlier}
          >
            <ArrowLeft className="h-3 w-3" />
          </button>
          <button
            type="button"
            disabled={!canMoveNext}
            onClick={() => onMove(shotIndex, shotIndex + 1)}
            className="rounded p-1 text-zinc-300 hover:bg-zinc-800 disabled:opacity-30"
            title={t.storyboard.moveLater}
          >
            <ArrowRight className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => onDuplicate(shot.id)}
            className="rounded p-1 text-zinc-300 hover:bg-zinc-800"
            title={t.storyboard.duplicateShot}
          >
            <Copy className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(shot.id)}
            className="rounded p-1 text-zinc-300 hover:bg-red-500/20 hover:text-red-400"
            title={t.storyboard.deleteShot}
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3">
        <div className="flex items-center justify-between gap-2">
          <h4 className="truncate text-xs font-semibold text-zinc-100">{shot.title}</h4>
          <span className="inline-flex max-w-[140px] shrink-0 items-center gap-1 rounded bg-zinc-800/80 px-1.5 py-0.5 text-[10px] text-zinc-400">
            <Camera className="h-2.5 w-2.5 shrink-0" />
            <span className="truncate">{motionLabel}</span>
          </span>
        </div>

        <p className="line-clamp-2 min-h-[2.25rem] text-[11px] leading-relaxed text-zinc-400">
          {shot.action || <span className="italic text-zinc-600">{t.storyboard.noActionYet}</span>}
        </p>

        {linkedAssets.length > 0 && (
          <div className="mt-auto flex flex-wrap gap-1 pt-1">
            {linkedAssets.slice(0, 3).map((asset) => (
              <span
                key={asset.id}
                className="max-w-[110px] truncate rounded bg-zinc-800/90 px-1.5 py-0.5 text-[10px] text-zinc-300"
              >
                {asset.name}
              </span>
            ))}
            {linkedAssets.length > 3 && (
              <span className="rounded bg-zinc-800/90 px-1.5 py-0.5 text-[10px] text-zinc-400">
                +{linkedAssets.length - 3}
              </span>
            )}
          </div>
        )}
      </div>

      <ImageLightbox
        open={isLightboxOpen}
        mediaId={shot.keyframeImageId}
        alt={`${shotCode} — ${shot.title}`}
        onClose={() => setIsLightboxOpen(false)}
      />
    </div>
  );
});
