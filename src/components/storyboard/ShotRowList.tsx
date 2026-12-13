import { AddImage } from '../common/AddImage';
import { memo, useState } from 'react';
import { ArrowDown, ArrowUp, BookmarkCheck, Copy, GripVertical, Trash2 } from 'lucide-react';
import { DND_SHOT_INDEX } from '../../constants/dnd';
import { useTranslation } from '../../hooks/useTranslation';
import type { ActivityShot, VaultItemType } from '../../types/models';
import { handleShotCardDrop } from '../../utils/dndDrop';
import { formatDuration, formatShotCode } from '../../utils/format';
import { MediaImage } from '../common/MediaImage';
import { IconButton } from '../ui';
import { resolveShotPreview, SHOT_ROLE_STYLES } from './shotDisplay';

interface ShotRowListProps {
  shot: ActivityShot;
  index: number;
  totalShots: number;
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

export const ShotRowList = memo(function ShotRowList({
  shot,
  index,
  totalShots,
  isSelected,
  onSelect,
  onReorder,
  onDuplicate,
  onDelete,
  onDropImageFile,
  onDropVideoFile,
  onDropVaultItem,
  onDropLocalFilePath,
}: ShotRowListProps) {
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
      className={`grid grid-cols-[auto_auto_minmax(0,1fr)_auto] cursor-pointer items-center gap-x-2 gap-y-1 rounded-lg border p-2.5 transition-colors focus-within:ring-2 focus-within:ring-cyan-500/60 ${isDragOver
          ? 'border-cyan-400 bg-cyan-500/10 ring-2 ring-cyan-400/50'
          : isSelected
            ? 'border-cyan-500 bg-cyan-500/10'
            : 'border-transparent bg-zinc-900 hover:border-zinc-700'
        }`}
    >
      <GripVertical className="row-span-2 h-4 w-4 shrink-0 cursor-grab text-zinc-600 active:cursor-grabbing" />
      <div className="row-span-2 h-20 w-14 shrink-0 overflow-hidden rounded border border-zinc-800 bg-zinc-950">
        {previewMediaId ? (
          <MediaImage
            mediaId={previewMediaId}
            alt={shot.title}
            className="h-full w-full object-cover"
          />
        ) : remotePreviewUrl ? (
          <img
            src={remotePreviewUrl}
            alt={shot.title}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        ) : (
          <AddImage name={shot.title} className="h-full flex-col" onFile={(file) => onDropImageFile(shot, file)} />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono-code text-[10px] font-semibold text-zinc-400">
            {formatShotCode(index)}
          </span>
          <span
            className={`rounded px-1.5 py-0.5 text-[10px] font-medium ring-1 ${SHOT_ROLE_STYLES[shot.role]}`}
          >
            {t.studio.shotRoles[shot.role]}
          </span>
          <h3 className="w-full truncate text-sm font-semibold text-zinc-100">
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
          {takesCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300 ring-1 ring-emerald-500/30">
              <BookmarkCheck className="h-3 w-3" />
              {takesCount > 1 ? `${t.take.finalBadge} · ${takesCount}` : t.studio.hasSavedTakeBadge}
            </span>
          )}
        </div>
        <p className="mt-1 truncate text-[11px] text-zinc-400">
          {shot.action.trim() || t.studio.noActionYet}
        </p>
      </div>

      <span className="shrink-0 font-mono-code text-xs text-amber-300">
        {formatDuration(shot.durationSec)}
      </span>

      <div className="col-span-2 col-start-3 flex items-center gap-0.5">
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
          icon={<ArrowUp className="h-3.5 w-3.5" />}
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
          icon={<ArrowDown className="h-3.5 w-3.5" />}
        />
        <IconButton
          aria-label={t.studio.duplicateShot}
          title={t.studio.duplicateShot}
          variant="ghost"
          size="xs"
          onClick={(e) => {
            e.stopPropagation();
            onDuplicate(shot.id);
          }}
          icon={<Copy className="h-3.5 w-3.5" />}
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
          icon={<Trash2 className="h-3.5 w-3.5" />}
          className="hover:bg-red-500/15 hover:text-red-400"
        />
      </div>
    </article>
  );
});
