import { memo, useState } from 'react';
import { ArrowDown, ArrowUp, BookmarkCheck, Copy, GripVertical, Trash2 } from 'lucide-react';
import { DND_SHOT_INDEX } from '../../constants/dnd';
import { useTranslation } from '../../hooks/useTranslation';
import type { ActivityShot, VaultItemType } from '../../types/models';
import { handleShotCardDrop } from '../../utils/dndDrop';
import { formatDuration, formatShotCode } from '../../utils/format';
import { MediaImage } from '../common/MediaImage';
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
  onDropImageFile?: (shot: ActivityShot, file: File) => void;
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
          onDropImageFile: onDropImageFile ? (file) => onDropImageFile(shot, file) : undefined,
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
      className={`flex cursor-pointer items-center gap-3 rounded-lg border p-2.5 transition-colors ${isDragOver
          ? 'border-cyan-400 bg-cyan-500/10 ring-2 ring-cyan-400/50'
          : isSelected
            ? 'border-cyan-500 bg-zinc-900 ring-1 ring-cyan-500/35'
            : 'border-zinc-800/90 bg-zinc-900/60 hover:border-zinc-700'
        }`}
    >
      <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-zinc-600 active:cursor-grabbing" />
      <div className="h-16 w-10 shrink-0 overflow-hidden rounded border border-zinc-800 bg-zinc-950">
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
          <MediaImage
            mediaId={undefined}
            alt={shot.title}
            className="h-full w-full object-cover"
          />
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
          <h3 className="truncate text-xs font-semibold text-zinc-100">{shot.title}</h3>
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

      <div className="flex shrink-0 items-center gap-0.5">
        <button
          type="button"
          disabled={index === 0}
          onClick={(e) => {
            e.stopPropagation();
            onReorder(index, index - 1);
          }}
          title={t.studio.moveEarlier}
          className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 disabled:opacity-30"
        >
          <ArrowUp className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={index === totalShots - 1}
          onClick={(e) => {
            e.stopPropagation();
            onReorder(index, index + 1);
          }}
          title={t.studio.moveLater}
          className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 disabled:opacity-30"
        >
          <ArrowDown className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDuplicate(shot.id);
          }}
          title={t.studio.duplicateShot}
          className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
        >
          <Copy className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(shot);
          }}
          title={t.studio.deleteShot}
          className="rounded p-1 text-zinc-400 hover:bg-red-500/15 hover:text-red-400"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </article>
  );
});
