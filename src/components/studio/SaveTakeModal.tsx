import { useEffect, useState, type FormEvent } from 'react';
import { BookmarkCheck, Lock, X } from 'lucide-react';
import { saveMediaFile } from '../../db/mediaService';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { CompilerMode, CompilerTarget, SavedTake } from '../../types/models';
import { COMPILER_METADATA } from '../../utils/compilers';
import { ImageUploader } from '../common/ImageUploader';

interface SaveTakeModalProps {
  open: boolean;
  personaId: string;
  activityId: string;
  shotId: string;
  mode: CompilerMode;
  target: CompilerTarget;
  promptText: string;
  negativePrompt?: string;
  existingTake?: SavedTake;
  onClose: () => void;
}

export function SaveTakeModal({
  open,
  personaId,
  activityId,
  shotId,
  mode,
  target,
  promptText,
  negativePrompt,
  existingTake,
  onClose,
}: SaveTakeModalProps) {
  const saveTake = usePersonaStore((s) => s.saveTake);
  const addToast = usePersonaStore((s) => s.addToast);
  const { t } = useTranslation();

  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [removedExisting, setRemovedExisting] = useState(false);
  const [notes, setNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPendingFile(null);
    setRemovedExisting(false);
    setNotes(existingTake?.notes ?? '');
  }, [open, existingTake]);

  if (!open) return null;

  const meta = COMPILER_METADATA[target];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      let resultThumbnailMediaId = removedExisting
        ? undefined
        : existingTake?.resultThumbnailMediaId;
      if (pendingFile) {
        const saved = await saveMediaFile(personaId, pendingFile);
        resultThumbnailMediaId = saved.id;
      }

      await saveTake(activityId, shotId, {
        mode,
        target,
        promptText,
        negativePrompt,
        resultThumbnailMediaId,
        notes,
      });
      onClose();
    } catch (err) {
      addToast(err instanceof Error ? err.message : t.inspector.uploadFailed, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-lg border border-zinc-800 bg-zinc-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <BookmarkCheck className="h-4 w-4 text-emerald-400" />
            <h2 className="text-sm font-semibold text-zinc-100">{t.take.saveModalTitle}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
            aria-label={t.common.close}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="rounded-md border border-indigo-500/25 bg-indigo-500/8 p-3 text-[11px] leading-relaxed text-indigo-200">
            <div className="flex items-start gap-2">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-400" />
              <p>{t.take.snapshotFreezeHint}</p>
            </div>
          </div>

          <ImageUploader
            label={t.take.thumbnailLabel}
            existingMediaId={existingTake?.resultThumbnailMediaId}
            pendingFile={pendingFile}
            removedExisting={removedExisting}
            onSelectFile={(file) => {
              setPendingFile(file);
              setRemovedExisting(false);
            }}
            onClear={() => {
              setPendingFile(null);
              setRemovedExisting(true);
            }}
          />

          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-300">
                {t.take.snapshotPromptHeading}
              </span>
              <span className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono-code text-[10px] text-zinc-300">
                {meta.label}
              </span>
            </div>
            <pre className="max-h-36 overflow-y-auto rounded-md border border-zinc-800 bg-zinc-950 p-2.5 font-mono-code text-[10px] leading-relaxed whitespace-pre-wrap text-zinc-300">
              {promptText}
            </pre>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">
              {t.take.notesLabel} <span className="text-zinc-500">({t.common.optional})</span>
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.take.notesPlaceholder}
              className="w-full resize-none rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-zinc-800 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-zinc-700 bg-zinc-800/70 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-md bg-emerald-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              {t.take.confirmSaveButton}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
