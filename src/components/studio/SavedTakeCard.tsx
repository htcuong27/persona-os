import { memo, useMemo, useState } from 'react';
import {
  BookmarkCheck,
  Cloud,
  Eye,
  Film,
  Image as ImageIcon,
  Lock,
  Plus,
  Star,
  Trash2,
  Zap,
} from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import type { SavedTake } from '../../types/models';
import { COMPILER_METADATA } from '../../utils/compilers';
import { formatTimestamp } from '../../utils/format';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { MediaImage } from '../common/MediaImage';
import { Badge, Button, EmptyState, IconButton } from '../ui';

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
            <Button
              variant="accent-subtle"
              size="xs"
              onClick={onQuickSaveTake}
              leftIcon={<Zap className="h-3 w-3" />}
              className="px-2.5"
            >
              {t.take.quickSaveButton}
            </Button>
          )}
          <Button
            size="xs"
            onClick={onOpenSaveModal}
            leftIcon={<Plus className="h-3 w-3" />}
            className="bg-emerald-600 px-2.5 font-medium text-white hover:bg-emerald-500"
          >
            {t.take.addTakeButton}
          </Button>
        </div>
      </div>

      {takes.length === 0 ? (
        <EmptyState
          compact
          title={<span className="text-zinc-400">{t.take.noTakeYet}</span>}
          description={<span className="text-[11px] leading-relaxed">{t.take.noTakeHint}</span>}
        />
      ) : (
        <div className="space-y-2.5">
          {reversedTakes.map((take, idx) => {
            const takeName = take.label || `Take ${takes.length - idx}`;
            const isFinal = Boolean(take.isFinal);

            return (
              <div
                key={take.id}
                className={`space-y-2 rounded-md border p-3 transition-colors ${
                  isFinal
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
                        <Badge variant="emerald" icon={<Star className="h-2.5 w-2.5 fill-current" />}>
                          {t.take.finalBadge}
                        </Badge>
                      )}
                      {take.remoteMediaUrl && (
                        <Badge variant="sky" mono icon={<Cloud className="h-2.5 w-2.5" />}>
                          R2
                        </Badge>
                      )}
                      <Badge mono>{COMPILER_METADATA[take.target].shortLabel}</Badge>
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
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => onOpenSnapshot(take)}
                      leftIcon={<Eye className="h-3 w-3 text-cyan-400" />}
                      className="border-zinc-700 bg-zinc-900 text-zinc-200"
                    >
                      {t.take.viewSnapshotButton}
                    </Button>

                    {take.mode === 'image' &&
                      take.remoteMediaUrl &&
                      onUseAsRemoteKeyframe &&
                      activeRemoteKeyframeUrl !== take.remoteMediaUrl && (
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => {
                            if (take.remoteMediaUrl) {
                              onUseAsRemoteKeyframe(take.remoteMediaUrl);
                            }
                          }}
                          leftIcon={<ImageIcon className="h-3 w-3" />}
                          className="border-blue-500/35 bg-blue-500/10 text-blue-300 hover:bg-blue-500/20"
                        >
                          {t.referenceBoard.useAsVideoFrameButton}
                        </Button>
                      )}

                    {!isFinal && (
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => onSetFinalTake(take.id)}
                        leftIcon={<Star className="h-3 w-3" />}
                        className="border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                      >
                        {t.take.setFinalButton}
                      </Button>
                    )}
                  </div>

                  <IconButton
                    aria-label={t.take.deleteTakeButton}
                    title={t.take.deleteTakeButton}
                    variant="ghost"
                    size="xs"
                    onClick={() => setPendingDeleteId(take.id)}
                    icon={<Trash2 className="h-3.5 w-3.5" />}
                    className="hover:bg-red-500/15 hover:text-red-400"
                  />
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
