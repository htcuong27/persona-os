import { AddImage } from '../common/AddImage';
import { memo, useState } from 'react';
import { ArrowLeft, ArrowRight, BookmarkCheck, Copy, GripVertical, Trash2 } from 'lucide-react';
import { DND_SHOT_INDEX } from '../../constants/dnd';
import { useTranslation } from '../../hooks/useTranslation';
import type { ActivityShot, AspectRatio, VaultItemType } from '../../types/models';
import { handleShotCardDrop } from '../../utils/dndDrop';
import { formatDuration, formatShotCode } from '../../utils/format';
import { MediaImage } from '../common/MediaImage';
import { IconButton } from '../ui';
import { resolveShotPreview, SHOT_ASPECT_CLASSES, SHOT_ROLE_STYLES } from './shotDisplay';

interface ShotCardGridProps {
  shot: ActivityShot;
  index: number;
  totalShots: number;
  aspectRatio: AspectRatio;
  isSelected: boolean;
  onSelect: (shotId: string) => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
  onDuplicate: (shotId: string) => void;
  onDelete: (shot: ActivityShot) => void;
  onDropImageFile: (shot: ActivityShot, file: File) => void;
  onDropVideoFile?: (shot: ActivityShot, file: File) => void;
  onDropVaultItem?: (shot: ActivityShot, itemId: string, itemType: VaultItemType) => void;
  onDropLocalFilePath?: (shot: ActivityShot, relativePath: string) => void;
}

export const ShotCardGrid = memo(function ShotCardGrid({
  shot,
  index,
  totalShots,
  aspectRatio,
  isSelected,
  onSelect,
  onReorder,
  onDuplicate,
  onDelete,
  onDropImageFile,
  onDropVideoFile,
  onDropVaultItem,
  onDropLocalFilePath,
}: ShotCardGridProps) {
  const { t } = useTranslation();
  const [isDragOver, setIsDragOver] = useState(false);
  const { takesCount, previewMediaId, remotePreviewUrl } = resolveShotPreview(shot);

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
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsDragOver(false);
        }
      }}
      onDrop={(e) => {
        setIsDragOver(false);
        handleShotCardDrop(e, {
          targetIndex: index,
          onReorderDrop: onReorder,
          onDropImageFile: (file) => onDropImageFile(shot, file),
          onDropVideoFile: onDropVideoFile ? (file) => onDropVideoFile(shot, file) : undefined,
          onDropVaultItem: onDropVaultItem
            ? (itemId, itemType) => onDropVaultItem(shot, itemId, itemType)
            : undefined,
          onDropLocalFilePath: onDropLocalFilePath
            ? (relativePath) => onDropLocalFilePath(shot, relativePath)
            : undefined,
        });
      }}
      onClick={() => onSelect(shot.id)}
      className={`group flex cursor-pointer flex-col overflow-hidden rounded-xl border transition-all focus-within:ring-2 focus-within:ring-cyan-500/60 ${isDragOver
          ? 'border-cyan-400 bg-cyan-500/10 ring-2 ring-cyan-400/50'
          : isSelected
            ? 'border-cyan-500 bg-zinc-900 ring-1 ring-cyan-500/45 shadow-lg shadow-cyan-950/30'
            : 'border-zinc-800/90 bg-zinc-900/65 hover:border-zinc-700'
        }`}
    >
      <div
        className={`relative max-h-32 w-full overflow-hidden border-b border-zinc-800/80 bg-zinc-950 ${SHOT_ASPECT_CLASSES[aspectRatio]}`}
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
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
          />
        ) : (
          <AddImage name={shot.title} className="h-full pt-6" onFile={(file) => onDropImageFile(shot, file)} />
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
            className={`rounded px-1.5 py-0.5 text-[10px] font-medium ring-1 ${SHOT_ROLE_STYLES[shot.role]}`}
          >
            {t.studio.shotRoles[shot.role]}
          </span>
        </div>

        <span className="absolute top-2 right-2 rounded bg-zinc-950/90 px-1.5 py-0.5 font-mono-code text-[10px] text-amber-300 ring-1 ring-zinc-800">
          {formatDuration(shot.durationSec)}
        </span>

        {remotePreviewUrl && !previewMediaId && (
          <span className="absolute bottom-2 left-2 rounded bg-emerald-600/90 px-1.5 py-0.5 font-mono-code text-[10px] font-bold text-white shadow">
            R2
          </span>
        )}

        {takesCount > 0 && (
          <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded bg-emerald-600/90 px-1.5 py-0.5 text-[10px] font-medium text-white shadow">
            <BookmarkCheck className="h-3 w-3" />
            {takesCount > 1 ? `${t.take.finalBadge} · ${takesCount}` : t.studio.hasSavedTakeBadge}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-2.5">
        <h3 className="truncate text-xs font-semibold text-zinc-100">
          <button
            type="button"
            aria-pressed={isSelected}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(shot.id);
            }}
            className="max-w-full truncate text-left hover:text-cyan-200"
          >
            {shot.title}
          </button>
        </h3>
        <p className="mt-1 line-clamp-2 break-words text-[11px] leading-relaxed text-zinc-400">
          {shot.action.trim() || t.studio.noActionYet}
        </p>

        <div className="mt-auto flex items-center justify-between gap-1 border-t border-zinc-800/70 pt-2">
          <div className="flex items-center gap-0.5">
            <IconButton
              aria-label={t.studio.moveEarlier}
              title={t.studio.moveEarlier}
              variant="ghost"
              size="xs"
              disabled={index === 0}
              onClick={(e) => {
                e.stopPropagation();
                onReorder(index, index - 1);
              }}
              icon={<ArrowLeft className="h-3 w-3" />}
            />
            <IconButton
              aria-label={t.studio.moveLater}
              title={t.studio.moveLater}
              variant="ghost"
              size="xs"
              disabled={index === totalShots - 1}
              onClick={(e) => {
                e.stopPropagation();
                onReorder(index, index + 1);
              }}
              icon={<ArrowRight className="h-3 w-3" />}
            />
          </div>

          <div className="flex items-center gap-0.5">
            <IconButton
              aria-label={t.studio.duplicateShot}
              title={t.studio.duplicateShot}
              variant="ghost"
              size="xs"
              onClick={(e) => {
                e.stopPropagation();
                onDuplicate(shot.id);
              }}
              icon={<Copy className="h-3 w-3" />}
            />
            <IconButton
              aria-label={t.studio.deleteShot}
              title={t.studio.deleteShot}
              variant="ghost"
              size="xs"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(shot);
              }}
              icon={<Trash2 className="h-3 w-3" />}
              className="hover:bg-red-500/15 hover:text-red-400"
            />
          </div>
        </div>
      </div>
    </article>
  );
});
