import { useState } from 'react';
import { ArrowLeft, ArrowRight, BookmarkCheck, Copy, GripVertical, Trash2 } from 'lucide-react';
import { DND_SHOT_INDEX } from '../../constants/dnd';
import { useTranslation } from '../../hooks/useTranslation';
import { getFinalShotTake, getShotTakes } from '../../store/helpers';
import type { ActivityShot, AspectRatio, ShotRole, VaultItemType } from '../../types/models';
import { handleShotCardDrop } from '../../utils/dndDrop';
import { formatDuration, formatShotCode } from '../../utils/format';
import { MediaImage } from '../common/MediaImage';

interface ShotCardGridProps {
  shot: ActivityShot;
  index: number;
  totalShots: number;
  aspectRatio: AspectRatio;
  isSelected: boolean;
  onSelect: () => void;
  onMoveEarlier: () => void;
  onMoveLater: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onReorderDrop?: (fromIndex: number, toIndex: number) => void;
  onDropImageFile?: (file: File) => void;
  onDropVideoFile?: (file: File) => void;
  onDropVaultItem?: (itemId: string, itemType: VaultItemType) => void;
  onDropLocalFilePath?: (relativePath: string) => void;
}

const ROLE_STYLES: Record<ShotRole, string> = {
  hook: 'bg-rose-500/20 text-rose-300 ring-rose-500/35',
  body: 'bg-zinc-800/90 text-zinc-200 ring-zinc-700',
  twist: 'bg-violet-500/20 text-violet-300 ring-violet-500/35',
  cta: 'bg-emerald-500/20 text-emerald-300 ring-emerald-500/35',
};

const ASPECT_CLASSES: Record<AspectRatio, string> = {
  '9:16': 'aspect-[9/16]',
  '16:9': 'aspect-video',
  '1:1': 'aspect-square',
  '2.39:1': 'aspect-[21/9]',
};

export function ShotCardGrid({
  shot,
  index,
  totalShots,
  aspectRatio,
  isSelected,
  onSelect,
  onMoveEarlier,
  onMoveLater,
  onDuplicate,
  onDelete,
  onReorderDrop,
  onDropImageFile,
  onDropVideoFile,
  onDropVaultItem,
  onDropLocalFilePath,
}: ShotCardGridProps) {
  const { t } = useTranslation();
  const [isDragOver, setIsDragOver] = useState(false);
  const takes = getShotTakes(shot);
  const finalTake = getFinalShotTake(shot);
  const previewMediaId = shot.keyframeImageId ?? finalTake?.resultThumbnailMediaId;
  const remotePreviewUrl =
    shot.remoteKeyframeUrl ??
    (finalTake?.mode === 'image' ? finalTake.remoteMediaUrl : undefined);

  return (
    <article
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData(DND_SHOT_INDEX, String(index));
        e.dataTransfer.effectAllowed = 'move';
      }}
      onDragOver={(e) => {
        e.preventDefault();
        if (!isDragOver) setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        setIsDragOver(false);
        handleShotCardDrop(e, {
          targetIndex: index,
          onReorderDrop,
          onDropImageFile,
          onDropVideoFile,
          onDropVaultItem,
          onDropLocalFilePath,
        });
      }}
      onClick={onSelect}
      className={`group flex cursor-pointer flex-col overflow-hidden rounded-xl border transition-all ${
        isDragOver
          ? 'border-cyan-400 bg-cyan-500/10 ring-2 ring-cyan-400/50'
          : isSelected
            ? 'border-cyan-500 bg-zinc-900 ring-1 ring-cyan-500/45 shadow-lg shadow-cyan-950/30'
            : 'border-zinc-800/90 bg-zinc-900/65 hover:border-zinc-700'
      }`}
    >
      <div
        className={`relative w-full overflow-hidden border-b border-zinc-800/80 bg-zinc-950 ${ASPECT_CLASSES[aspectRatio]}`}
      >
        {previewMediaId ? (
          <MediaImage
            mediaId={previewMediaId}
            alt={shot.title}
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
          />
        ) : remotePreviewUrl ? (
          <img
            src={remotePreviewUrl}
            alt={shot.title}
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
          />
        ) : (
          <MediaImage
            mediaId={undefined}
            alt={shot.title}
            className="h-full w-full object-cover"
          />
        )}

        <div className="absolute top-2 left-2 flex flex-wrap items-center gap-1">
          <span
            title={t.studio.dragReorderHint}
            className="inline-flex cursor-grab items-center gap-0.5 rounded bg-zinc-950/90 px-1.5 py-0.5 font-mono-code text-[10px] font-semibold text-zinc-200 ring-1 ring-zinc-700 active:cursor-grabbing"
          >
            <GripVertical className="h-2.5 w-2.5 text-zinc-500" />
            {formatShotCode(index)}
          </span>
          <span
            className={`rounded px-1.5 py-0.5 text-[10px] font-medium ring-1 ${ROLE_STYLES[shot.role]}`}
          >
            {t.studio.shotRoles[shot.role]}
          </span>
        </div>

        <span className="absolute top-2 right-2 rounded bg-zinc-950/90 px-1.5 py-0.5 font-mono-code text-[10px] text-amber-300 ring-1 ring-zinc-800">
          {formatDuration(shot.durationSec)}
        </span>

        {remotePreviewUrl && !previewMediaId && (
          <span className="absolute bottom-2 left-2 rounded bg-emerald-600/90 px-1.5 py-0.5 font-mono-code text-[9px] font-bold text-white shadow">
            R2
          </span>
        )}

        {takes.length > 0 && (
          <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded bg-emerald-600/90 px-1.5 py-0.5 text-[10px] font-medium text-white shadow">
            <BookmarkCheck className="h-3 w-3" />
            {takes.length > 1 ? `${t.take.finalBadge} · ${takes.length}` : t.studio.hasSavedTakeBadge}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-2.5">
        <h3 className="truncate text-xs font-semibold text-zinc-100">{shot.title}</h3>
        <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-zinc-400">
          {shot.action.trim() || t.studio.noActionYet}
        </p>

        <div className="mt-auto flex items-center justify-between gap-1 border-t border-zinc-800/70 pt-2">
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              disabled={index === 0}
              onClick={(e) => {
                e.stopPropagation();
                onMoveEarlier();
              }}
              title={t.studio.moveEarlier}
              className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 disabled:opacity-30"
            >
              <ArrowLeft className="h-3 w-3" />
            </button>
            <button
              type="button"
              disabled={index === totalShots - 1}
              onClick={(e) => {
                e.stopPropagation();
                onMoveLater();
              }}
              title={t.studio.moveLater}
              className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 disabled:opacity-30"
            >
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDuplicate();
              }}
              title={t.studio.duplicateShot}
              className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
            >
              <Copy className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              title={t.studio.deleteShot}
              className="rounded p-1 text-zinc-400 hover:bg-red-500/15 hover:text-red-400"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
