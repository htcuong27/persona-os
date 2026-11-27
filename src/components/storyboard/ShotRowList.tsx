import { memo, useMemo, type DragEvent } from 'react';
import { ArrowDown, ArrowUp, Copy, Trash2 } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import type { Asset, Shot } from '../../types/models';
import { MediaImage } from '../common/MediaImage';

interface ShotRowListProps {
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

export const ShotRowList = memo(function ShotRowList({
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
}: ShotRowListProps) {
  const { t } = useTranslation();

  const linkedAssets = useMemo(() => {
    const resolved: Asset[] = [];
    for (const id of shot.assetIds) {
      const asset = assetMap.get(id);
      if (asset) resolved.push(asset);
    }
    return resolved;
  }, [assetMap, shot.assetIds]);

  const angleLabel = t.cinematography.cameraAngles[shot.cameraAngle] ?? shot.cameraAngle;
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
      className={`group flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2 transition-colors ${
        isSelected
          ? 'border-indigo-500 bg-indigo-500/10 ring-1 ring-indigo-500/30'
          : 'border-zinc-800/80 bg-zinc-900/40 hover:border-zinc-700 hover:bg-zinc-900/80'
      }`}
    >
      <span className="w-16 shrink-0 font-mono-code text-[11px] font-semibold text-indigo-400">
        {shotCode}
      </span>

      <div className="h-10 w-16 shrink-0 overflow-hidden rounded border border-zinc-800 bg-zinc-950">
        <MediaImage
          mediaId={shot.keyframeImageId}
          alt={shot.title}
          iconClassName="h-3.5 w-3.5"
        />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-xs font-medium text-zinc-100">{shot.title}</span>
          <span className="hidden rounded bg-zinc-800/80 px-1.5 py-0.5 text-[10px] text-zinc-400 lg:inline">
            {angleLabel} · {motionLabel}
          </span>
        </div>
        <p className="mt-0.5 truncate text-[11px] text-zinc-400">
          {shot.action || <span className="italic text-zinc-600">{t.storyboard.noActionShort}</span>}
        </p>
      </div>

      <div className="hidden shrink-0 items-center gap-1 xl:flex">
        {linkedAssets.slice(0, 2).map((a) => (
          <span
            key={a.id}
            className="max-w-[90px] truncate rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-300"
          >
            {a.name}
          </span>
        ))}
        {linkedAssets.length > 2 && (
          <span className="text-[10px] text-zinc-500">+{linkedAssets.length - 2}</span>
        )}
      </div>

      <span className="w-9 shrink-0 text-right font-mono-code text-xs text-amber-400">
        {shot.durationSec}s
      </span>

      <div
        className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          disabled={!canMovePrev}
          onClick={() => onMove(shotIndex, shotIndex - 1)}
          className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 disabled:opacity-30"
          title={t.storyboard.moveUp}
        >
          <ArrowUp className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={!canMoveNext}
          onClick={() => onMove(shotIndex, shotIndex + 1)}
          className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 disabled:opacity-30"
          title={t.storyboard.moveDown}
        >
          <ArrowDown className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onDuplicate(shot.id)}
          className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
          title={t.storyboard.duplicateShot}
        >
          <Copy className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(shot.id)}
          className="rounded p-1 text-zinc-400 hover:bg-red-500/20 hover:text-red-400"
          title={t.storyboard.deleteShot}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
});
