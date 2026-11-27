import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, X } from 'lucide-react';
import { saveMediaFile } from '../../db/mediaService';
import { useTranslation } from '../../hooks/useTranslation';
import type { Asset, AssetType } from '../../types/models';
import { AssetFormFields } from './AssetFormFields';

export interface AssetFormValues {
  type: AssetType;
  name: string;
  promptDescription: string;
  notes?: string;
  referenceImageId?: string;
}

interface AssetModalProps {
  open: boolean;
  projectId: string;
  editingAsset: Asset | null;
  defaultType?: AssetType;
  onClose: () => void;
  onSave: (values: AssetFormValues) => Promise<void>;
}

export function AssetModal({
  open,
  projectId,
  editingAsset,
  defaultType = 'character',
  onClose,
  onSave,
}: AssetModalProps) {
  const { t } = useTranslation();
  const [type, setType] = useState<AssetType>(defaultType);
  const [name, setName] = useState('');
  const [promptDescription, setPromptDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [removedExisting, setRemovedExisting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingAsset) {
      setType(editingAsset.type);
      setName(editingAsset.name);
      setPromptDescription(editingAsset.promptDescription);
      setNotes(editingAsset.notes ?? '');
    } else {
      setType(defaultType);
      setName('');
      setPromptDescription('');
      setNotes('');
    }
    setPendingFile(null);
    setRemovedExisting(false);
    setError(null);
    setIsSaving(false);
  }, [open, editingAsset, defaultType]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedDesc = promptDescription.trim();
    if (!trimmedName || !trimmedDesc) {
      setError(t.assets.validationRequired);
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      let referenceImageId: string | undefined = removedExisting
        ? undefined
        : editingAsset?.referenceImageId;

      if (pendingFile) {
        const saved = await saveMediaFile(projectId, pendingFile);
        referenceImageId = saved.id;
      }

      await onSave({
        type,
        name: trimmedName,
        promptDescription: trimmedDesc,
        notes: notes.trim() || undefined,
        referenceImageId,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.assets.saveFailed);
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="asset-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-lg border border-zinc-800 bg-zinc-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-3.5">
          <h2 id="asset-modal-title" className="text-sm font-semibold text-zinc-100">
            {editingAsset ? t.assets.modalEditTitle : t.assets.modalNewTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
            aria-label={t.assets.closeModalAria}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-1 flex-col overflow-hidden">
          <AssetFormFields
            type={type}
            name={name}
            promptDescription={promptDescription}
            notes={notes}
            existingMediaId={editingAsset?.referenceImageId}
            pendingFile={pendingFile}
            removedExisting={removedExisting}
            error={error}
            onChangeType={setType}
            onChangeName={setName}
            onChangePromptDescription={setPromptDescription}
            onChangeNotes={setNotes}
            onSelectFile={(file) => {
              setPendingFile(file);
              setRemovedExisting(false);
            }}
            onClearFile={() => {
              setPendingFile(null);
              setRemovedExisting(true);
            }}
          />

          <div className="flex items-center justify-end gap-2 border-t border-zinc-800 px-5 py-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-md border border-zinc-700 bg-zinc-800/70 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800 disabled:opacity-50"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {editingAsset ? t.assets.saveChanges : t.assets.createAsset}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
