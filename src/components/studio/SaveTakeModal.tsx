import { useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import { BookmarkCheck, Film, FolderOpen, Lock, Star } from 'lucide-react';
import {
  extractVideoThumbnailFile,
  type LocalMediaFileEntry,
} from '../../db/localFolderService';
import { saveMediaFile } from '../../db/mediaService';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { CompilerMode, CompilerTarget } from '../../types/models';
import { COMPILER_METADATA } from '../../utils/compilers';
import { ImageUploader } from '../common/ImageUploader';
import {
  Badge,
  Button,
  FormField,
  Input,
  Modal,
  Select,
  Textarea,
  type SelectOption,
} from '../ui';

interface SaveTakeModalProps {
  open: boolean;
  personaId: string;
  activityId: string;
  shotId: string;
  nextTakeNumber: number;
  mode: CompilerMode;
  target: CompilerTarget;
  promptText: string;
  negativePrompt?: string;
  localFiles: LocalMediaFileEntry[];
  preselectedLocalEntry?: LocalMediaFileEntry | null;
  onClose: () => void;
}

export function SaveTakeModal({
  open,
  personaId,
  activityId,
  shotId,
  nextTakeNumber,
  mode,
  target,
  promptText,
  negativePrompt,
  localFiles,
  preselectedLocalEntry,
  onClose,
}: SaveTakeModalProps) {
  const saveTake = usePersonaStore((s) => s.saveTake);
  const addToast = usePersonaStore((s) => s.addToast);
  const { t } = useTranslation();
  const formId = useId();

  const [label, setLabel] = useState(`Take ${nextTakeNumber}`);
  const [markAsFinal, setMarkAsFinal] = useState(true);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [selectedLocalPath, setSelectedLocalPath] = useState('');
  const [notes, setNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLabel(`Take ${nextTakeNumber}`);
    setMarkAsFinal(true);
    setPendingFile(null);
    setSelectedLocalPath(preselectedLocalEntry?.relativePath ?? '');
    setNotes('');
  }, [open, nextTakeNumber, preselectedLocalEntry]);

  const localFileOptions = useMemo<SelectOption<string>[]>(
    () => [
      { value: '', label: t.take.noLocalFileOption },
      ...localFiles.map((file) => ({
        value: file.relativePath,
        label: `[${file.kind === 'video' ? 'MP4' : 'IMG'}] ${file.relativePath}`,
      })),
    ],
    [localFiles, t.take.noLocalFileOption],
  );

  const meta = COMPILER_METADATA[target];
  const matchedLocalEntry =
    (preselectedLocalEntry && preselectedLocalEntry.relativePath === selectedLocalPath
      ? preselectedLocalEntry
      : localFiles.find((f) => f.relativePath === selectedLocalPath)) ?? null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      let resultThumbnailMediaId: string | undefined;

      if (pendingFile) {
        const saved = await saveMediaFile(personaId, pendingFile);
        resultThumbnailMediaId = saved.id;
      } else if (matchedLocalEntry?.file) {
        if (matchedLocalEntry.kind === 'image') {
          const saved = await saveMediaFile(personaId, matchedLocalEntry.file);
          resultThumbnailMediaId = saved.id;
        } else if (matchedLocalEntry.kind === 'video') {
          const thumb = await extractVideoThumbnailFile(matchedLocalEntry.file);
          if (thumb) {
            const saved = await saveMediaFile(personaId, thumb);
            resultThumbnailMediaId = saved.id;
          }
        }
      }

      await saveTake(activityId, shotId, {
        label: label.trim() || `Take ${nextTakeNumber}`,
        markAsFinal,
        mode,
        target,
        promptText,
        negativePrompt,
        resultThumbnailMediaId,
        localMediaRelativePath: matchedLocalEntry?.relativePath || selectedLocalPath || undefined,
        localMediaFileName: matchedLocalEntry?.name || undefined,
        localMediaMimeType: matchedLocalEntry?.mimeType || undefined,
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
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title={t.take.saveModalTitle}
      icon={<BookmarkCheck className="h-4 w-4 text-emerald-400" />}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button
            type="submit"
            form={formId}
            loading={isSaving}
            className="bg-emerald-600 font-medium text-white hover:bg-emerald-500 active:bg-emerald-700"
          >
            {t.take.confirmSaveButton}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <div className="rounded-md border border-cyan-500/25 bg-cyan-500/8 p-3 text-[11px] leading-relaxed text-cyan-200">
          <div className="flex items-start gap-2">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400" />
            <p>{t.take.snapshotFreezeHint}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField label={t.take.takeLabelField}>
            <Input
              type="text"
              size="sm"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder={`Take ${nextTakeNumber}`}
            />
          </FormField>

          <div className="flex items-end pb-1">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-200">
              <input
                type="checkbox"
                checked={markAsFinal}
                onChange={(e) => setMarkAsFinal(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-zinc-700 bg-zinc-950 accent-emerald-500"
              />
              <Star className="h-3.5 w-3.5 text-emerald-400" />
              {t.take.markAsFinalLabel}
            </label>
          </div>
        </div>

        <div className="rounded-md border border-zinc-800/90 bg-zinc-950/60 p-3">
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-zinc-300">
            <FolderOpen className="h-3.5 w-3.5 text-cyan-400" />
            {t.take.localFileLabel}{' '}
            <span className="text-zinc-500">({t.common.optional})</span>
          </label>
          {localFiles.length > 0 ? (
            <Select
              size="sm"
              searchable
              value={selectedLocalPath}
              onChange={setSelectedLocalPath}
              options={localFileOptions}
              aria-label={t.take.localFileLabel}
              triggerClassName="bg-zinc-900 font-mono-code text-[11px]"
            />
          ) : (
            <p className="text-[11px] text-zinc-500">{t.take.connectFolderForMp4Hint}</p>
          )}
          {matchedLocalEntry && (
            <p className="mt-1.5 flex items-center gap-1.5 text-[10px] text-emerald-300">
              <Film className="h-3 w-3" />
              {matchedLocalEntry.kind === 'video'
                ? t.take.autoThumbFromVideoHint
                : matchedLocalEntry.name}
            </p>
          )}
        </div>

        <ImageUploader
          label={t.take.thumbnailLabel}
          pendingFile={pendingFile}
          removedExisting={false}
          onSelectFile={(file) => setPendingFile(file)}
          onClear={() => setPendingFile(null)}
        />

        <div>
          <div className="mb-1 flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-300">
              {t.take.snapshotPromptHeading}
            </span>
            <Badge mono>{meta.label}</Badge>
          </div>
          <pre className="max-h-32 overflow-y-auto rounded-md border border-zinc-800 bg-zinc-950 p-2.5 font-mono-code text-[10px] leading-relaxed whitespace-pre-wrap text-zinc-300">
            {promptText}
          </pre>
        </div>

        <FormField label={`${t.take.notesLabel} (${t.common.optional})`}>
          <Textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t.take.notesPlaceholder}
          />
        </FormField>
      </form>
    </Modal>
  );
}
