import { useState } from 'react';
import { BookmarkCheck, Eye, Lock, Trash2 } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import type { SavedTake } from '../../types/models';
import { COMPILER_METADATA } from '../../utils/compilers';
import { formatTimestamp } from '../../utils/format';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { MediaImage } from '../common/MediaImage';

interface SavedTakeCardProps {
  take: SavedTake | undefined;
  onOpenSaveModal: () => void;
  onOpenSnapshot: () => void;
  onDeleteTake: () => void;
}

export function SavedTakeCard({
  take,
  onOpenSaveModal,
  onOpenSnapshot,
  onDeleteTake,
}: SavedTakeCardProps) {
  const { t } = useTranslation();
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <section className="border-t border-zinc-800/90 bg-zinc-900/50 p-4">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <BookmarkCheck className="h-3.5 w-3.5 text-emerald-400" />
          <h3 className="text-[11px] font-semibold tracking-wider text-zinc-300 uppercase">
            {t.take.heading}
          </h3>
        </div>

        <button
          type="button"
          onClick={onOpenSaveModal}
          className="rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white transition-colors hover:bg-emerald-500"
        >
          {take ? t.take.replaceTakeButton : t.take.saveTakeButton}
        </button>
      </div>

      {!take ? (
        <div className="rounded-md border border-dashed border-zinc-800 bg-zinc-950/60 p-3 text-center">
          <p className="text-xs font-medium text-zinc-400">{t.take.noTakeYet}</p>
          <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">{t.take.noTakeHint}</p>
        </div>
      ) : (
        <div className="space-y-2.5 rounded-md border border-emerald-500/30 bg-zinc-950/80 p-3">
          <div className="flex gap-3">
            {take.resultThumbnailMediaId && (
              <div className="h-20 w-14 shrink-0 overflow-hidden rounded border border-zinc-800 bg-zinc-900">
                <MediaImage
                  mediaId={take.resultThumbnailMediaId}
                  alt={t.take.snapshotResultHeading}
                  className="h-full w-full object-cover"
                />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono-code text-[10px] font-medium text-emerald-300">
                  {COMPILER_METADATA[take.target].label}
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] text-zinc-500">
                  <Lock className="h-2.5 w-2.5" />
                  {take.snapshot.usedVaultItems.length} refs
                </span>
              </div>
              <p className="mt-1 font-mono-code text-[10px] text-zinc-500">
                {t.take.savedAtLabel(formatTimestamp(take.savedAt))}
              </p>
              {take.notes && (
                <p className="mt-1 line-clamp-2 text-[11px] text-zinc-300">{take.notes}</p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-zinc-800/80 pt-2">
            <button
              type="button"
              onClick={onOpenSnapshot}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-zinc-200 transition-colors hover:bg-zinc-800"
            >
              <Eye className="h-3 w-3 text-indigo-400" />
              {t.take.viewSnapshotButton}
            </button>

            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              title={t.take.deleteTakeButton}
              className="rounded p-1 text-zinc-500 hover:bg-red-500/15 hover:text-red-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete}
        title={t.take.deleteTakeTitle}
        description={t.take.deleteTakeDescription}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          onDeleteTake();
        }}
      />
    </section>
  );
}
