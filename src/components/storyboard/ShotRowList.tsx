import { ArrowDown, ArrowUp, BookmarkCheck, Copy, Trash2 } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { getFinalShotTake, getShotTakes } from '../../store/helpers';
import type { ActivityShot, ShotRole } from '../../types/models';
import { formatDuration, formatShotCode } from '../../utils/format';
import { MediaImage } from '../common/MediaImage';

interface ShotRowListProps {
  shot: ActivityShot;
  index: number;
  totalShots: number;
  isSelected: boolean;
  onSelect: () => void;
  onMoveEarlier: () => void;
  onMoveLater: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

const ROLE_STYLES: Record<ShotRole, string> = {
  hook: 'bg-rose-500/20 text-rose-300 ring-rose-500/35',
  body: 'bg-zinc-800/90 text-zinc-200 ring-zinc-700',
  twist: 'bg-violet-500/20 text-violet-300 ring-violet-500/35',
  cta: 'bg-emerald-500/20 text-emerald-300 ring-emerald-500/35',
};

export function ShotRowList({
  shot,
  index,
  totalShots,
  isSelected,
  onSelect,
  onMoveEarlier,
  onMoveLater,
  onDuplicate,
  onDelete,
}: ShotRowListProps) {
  const { t } = useTranslation();
  const takes = getShotTakes(shot);
  const finalTake = getFinalShotTake(shot);
  const previewMediaId = shot.keyframeImageId ?? finalTake?.resultThumbnailMediaId;
  const remotePreviewUrl =
    shot.remoteKeyframeUrl ??
    (finalTake?.mode === 'image' ? finalTake.remoteMediaUrl : undefined);

  return (
    <article
      onClick={onSelect}
      className={`flex cursor-pointer items-center gap-3 rounded-lg border p-2.5 transition-colors ${
        isSelected
          ? 'border-indigo-500 bg-zinc-900 ring-1 ring-indigo-500/35'
          : 'border-zinc-800/90 bg-zinc-900/60 hover:border-zinc-700'
      }`}
    >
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
            className={`rounded px-1.5 py-0.5 text-[10px] font-medium ring-1 ${ROLE_STYLES[shot.role]}`}
          >
            {t.studio.shotRoles[shot.role]}
          </span>
          <h3 className="truncate text-xs font-semibold text-zinc-100">{shot.title}</h3>
          {takes.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300 ring-1 ring-emerald-500/30">
              <BookmarkCheck className="h-3 w-3" />
              {takes.length > 1 ? `${t.take.finalBadge} · ${takes.length}` : t.studio.hasSavedTakeBadge}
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
            onMoveEarlier();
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
            onMoveLater();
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
            onDuplicate();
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
            onDelete();
          }}
          title={t.studio.deleteShot}
          className="rounded p-1 text-zinc-400 hover:bg-red-500/15 hover:text-red-400"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </article>
  );
}
