import { memo, useMemo, useState } from 'react';
import { BookmarkCheck, Cloud, Eye, Film, Image as ImageIcon, Lock, Plus, Star, Trash2, Zap } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import type { SavedTake } from '../../types/models';
import { COMPILER_METADATA } from '../../utils/compilers';
import { formatTimestamp } from '../../utils/format';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { MediaImage } from '../common/MediaImage';

interface SavedTakeCardProps {
  takes: SavedTake[];
  activeRemoteKeyframeUrl?: string;
  onQuickSaveTake?: () => void;
  onOpenSaveModal: () => void;
  onOpenSnapshot: (take: SavedTake) => void;
  onSetFinalTake: (takeId: string) => void;
  onDeleteTake: (takeId: string) => void;
  onUseAsRemoteKeyframe?: (url: string) => void;
}

export const SavedTakeCard = memo(function SavedTakeCard({
  takes,
  activeRemoteKeyframeUrl,
  onQuickSaveTake,
  onOpenSaveModal,
  onOpenSnapshot,
  onSetFinalTake,
  onDeleteTake,
  onUseAsRemoteKeyframe,
}: SavedTakeCardProps) {
  const { t } = useTranslation();
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const reversedTakes = useMemo(() => [...takes].reverse(), [takes]);

  return (
    <section className="bg-zinc-900/30 p-4">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <BookmarkCheck className="h-3.5 w-3.5 text-emerald-400" />
          <h3 className="text-[11px] font-semibold tracking-wider text-zinc-300 uppercase">
            {t.take.historyHeading(takes.length)}
          </h3>
        </div>

        <div className="flex items-center gap-1.5">
          {onQuickSaveTake && (
            <button
              type="button"
              onClick={onQuickSaveTake}
              className="inline-flex items-center gap-1 rounded-md border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-medium text-cyan-200 transition-colors hover:bg-cyan-500/25"
            >
              <Zap className="h-3 w-3" />
              {t.take.quickSaveButton}
            </button>
          )}
          <button
            type="button"
            onClick={onOpenSaveModal}
            className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white transition-colors hover:bg-emerald-500"
          >
            <Plus className="h-3 w-3" />
            {t.take.addTakeButton}
          </button>
        </div>
      </div>

      {takes.length === 0 ? (
        <div className="rounded-md border border-dashed border-zinc-800 bg-zinc-950/60 p-3 text-center">
          <p className="text-xs font-medium text-zinc-400">{t.take.noTakeYet}</p>
          <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">{t.take.noTakeHint}</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {reversedTakes.map((take, idx) => {
            const takeName = take.label || `Take ${takes.length - idx}`;
            const isFinal = Boolean(take.isFinal);

            return (
              <div
                key={take.id}
                className={`space-y-2 rounded-md border p-3 transition-colors ${isFinal
                    ? 'border-emerald-500/40 bg-emerald-950/15'
                    : 'border-zinc-800 bg-zinc-950/80'
                  }`}
              >
                <div className="flex gap-3">
                  {take.resultThumbnailMediaId ? (
                    <div className="h-16 w-12 shrink-0 overflow-hidden rounded border border-zinc-800 bg-zinc-900">
                      <MediaImage
                        mediaId={take.resultThumbnailMediaId}
                        alt={takeName}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : take.remoteThumbnailUrl || (take.mode === 'image' && take.remoteMediaUrl) ? (
                    <div className="h-16 w-12 shrink-0 overflow-hidden rounded border border-zinc-800 bg-zinc-900">
                      <img
                        src={take.remoteThumbnailUrl ?? take.remoteMediaUrl}
                        alt={takeName}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : null}

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-semibold text-zinc-100">{takeName}</span>
                      {isFinal && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-500/40">
                          <Star className="h-2.5 w-2.5 fill-current" />
                          {t.take.finalBadge}
                        </span>
                      )}
                      {take.remoteMediaUrl && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-blue-500/15 px-1.5 py-0.5 font-mono-code text-[10px] font-semibold text-blue-300 ring-1 ring-blue-500/35">
                          <Cloud className="h-2.5 w-2.5" />
                          R2
                        </span>
                      )}
                      <span className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono-code text-[10px] text-zinc-300">
                        {COMPILER_METADATA[take.target].shortLabel}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[10px] text-zinc-500">
                        <Lock className="h-2.5 w-2.5" />
                        {take.snapshot.usedVaultItems.length}
                      </span>
                    </div>

                    <p className="mt-1 font-mono-code text-[10px] text-zinc-500">
                      {t.take.savedAtLabel(formatTimestamp(take.savedAt))}
                    </p>

                    {take.localMediaRelativePath && (
                      <p className="mt-1 flex items-center gap-1 truncate font-mono-code text-[10px] text-amber-300">
                        <Film className="h-3 w-3 shrink-0" />
                        <span className="truncate">{take.localMediaRelativePath}</span>
                      </p>
                    )}

                    {take.notes && (
                      <p className="mt-1 line-clamp-2 text-[11px] text-zinc-300">{take.notes}</p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/80 pt-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenSnapshot(take)}
                      className="inline-flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1 text-[11px] font-medium text-zinc-200 transition-colors hover:bg-zinc-800"
                    >
                      <Eye className="h-3 w-3 text-cyan-400" />
                      {t.take.viewSnapshotButton}
                    </button>

                    {take.mode === 'image' &&
                      take.remoteMediaUrl &&
                      onUseAsRemoteKeyframe &&
                      activeRemoteKeyframeUrl !== take.remoteMediaUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            if (take.remoteMediaUrl) {
                              onUseAsRemoteKeyframe(take.remoteMediaUrl);
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-blue-500/35 bg-blue-500/10 px-2 py-1 text-[11px] font-medium text-blue-300 transition-colors hover:bg-blue-500/20"
                        >
                          <ImageIcon className="h-3 w-3" />
                          {t.referenceBoard.useAsVideoFrameButton}
                        </button>
                      )}

                    {!isFinal && (
                      <button
                        type="button"
                        onClick={() => onSetFinalTake(take.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-emerald-500/35 bg-emerald-500/10 px-2 py-1 text-[11px] font-medium text-emerald-300 transition-colors hover:bg-emerald-500/20"
                      >
                        <Star className="h-3 w-3" />
                        {t.take.setFinalButton}
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setPendingDeleteId(take.id)}
                    title={t.take.deleteTakeButton}
                    className="rounded p-1 text-zinc-500 hover:bg-red-500/15 hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDeleteId)}
        title={t.take.deleteTakeTitle}
        description={t.take.deleteTakeDescription}
        onCancel={() => setPendingDeleteId(null)}
        onConfirm={() => {
          if (pendingDeleteId) {
            onDeleteTake(pendingDeleteId);
          }
          setPendingDeleteId(null);
        }}
      />
    </section>
  );
});
