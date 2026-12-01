import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, Sparkles, X } from 'lucide-react';
import { CHARACTER_SHEET_TAGS, VAULT_ITEM_TYPES } from '../../constants/persona';
import { saveMediaFile } from '../../db/mediaService';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { CharacterSheetTag, VaultItem, VaultItemType } from '../../types/models';
import { ImageUploader } from '../common/ImageUploader';

interface VaultItemModalProps {
  open: boolean;
  personaId: string;
  editingItem: VaultItem | null;
  defaultType: VaultItemType;
  onClose: () => void;
}

export function VaultItemModal({
  open,
  personaId,
  editingItem,
  defaultType,
  onClose,
}: VaultItemModalProps) {
  const addVaultItem = usePersonaStore((s) => s.addVaultItem);
  const updateVaultItem = usePersonaStore((s) => s.updateVaultItem);
  const autoDescribeVaultImage = usePersonaStore((s) => s.autoDescribeVaultImage);
  const { t } = useTranslation();

  const [type, setType] = useState<VaultItemType>(defaultType);
  const [sheetTag, setSheetTag] = useState<CharacterSheetTag>('front');
  const [name, setName] = useState('');
  const [promptDescription, setPromptDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [removedExisting, setRemovedExisting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isAnalyzingVision, setIsAnalyzingVision] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setType(editingItem?.type ?? defaultType);
    setSheetTag(editingItem?.sheetTag ?? 'front');
    setName(editingItem?.name ?? '');
    setPromptDescription(editingItem?.promptDescription ?? '');
    setNotes(editingItem?.notes ?? '');
    setPendingFile(null);
    setRemovedExisting(false);
    setError(null);
  }, [open, editingItem, defaultType]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !promptDescription.trim()) {
      setError(t.vault.validationRequired);
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      let referenceImageId = removedExisting ? undefined : editingItem?.referenceImageId;
      if (pendingFile) {
        const saved = await saveMediaFile(personaId, pendingFile);
        referenceImageId = saved.id;
      }

      const payload = {
        type,
        sheetTag: type === 'character-sheet' ? sheetTag : undefined,
        name,
        promptDescription,
        notes,
        referenceImageId,
      };

      if (editingItem) {
        await updateVaultItem(editingItem.id, payload);
      } else {
        await addVaultItem(payload);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.vault.saveFailed);
    } finally {
      setIsSaving(false);
    }
  };

  const runVisionOnFile = async (file: File, targetType: VaultItemType) => {
    setIsAnalyzingVision(true);
    try {
      const res = await autoDescribeVaultImage(file, targetType);
      setName((prev) => (prev.trim() ? prev : res.name));
      setType(res.suggestedType);
      if (res.suggestedSheetTag) setSheetTag(res.suggestedSheetTag);
      setPromptDescription(res.promptDescription);
      if (res.notes) setNotes((prev) => (prev.trim() ? prev : res.notes ?? ''));
    } finally {
      setIsAnalyzingVision(false);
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
          <h2 className="text-sm font-semibold text-zinc-100">
            {editingItem ? t.vault.modalEditTitle : t.vault.modalNewTitle}
          </h2>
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
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                {t.vault.typeLabel}
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as VaultItemType)}
                className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-zinc-100 focus:border-cyan-500 focus:outline-none"
              >
                {VAULT_ITEM_TYPES.map((itemType) => (
                  <option key={itemType} value={itemType}>
                    {t.vault.typeLabels[itemType]}
                  </option>
                ))}
              </select>
            </div>

            {type === 'character-sheet' && (
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  {t.vault.sheetTagLabel}
                </label>
                <select
                  value={sheetTag}
                  onChange={(e) => setSheetTag(e.target.value as CharacterSheetTag)}
                  className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-zinc-100 focus:border-cyan-500 focus:outline-none"
                >
                  {CHARACTER_SHEET_TAGS.map((tag) => (
                    <option key={tag} value={tag}>
                      {t.vault.sheetTagLabels[tag]}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">
              {t.vault.nameLabel} <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.vault.namePlaceholder}
              className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <ImageUploader
            label={t.vault.imageLabel}
            existingMediaId={editingItem?.referenceImageId}
            pendingFile={pendingFile}
            removedExisting={removedExisting}
            onSelectFile={(file) => {
              setPendingFile(file);
              setRemovedExisting(false);
              if (!promptDescription.trim() && !isAnalyzingVision) {
                void runVisionOnFile(file, type);
              }
            }}
            onClear={() => {
              setPendingFile(null);
              setRemovedExisting(true);
            }}
          />

          {pendingFile && (
            <div className="flex items-center justify-end">
              <button
                type="button"
                disabled={isAnalyzingVision}
                onClick={() => void runVisionOnFile(pendingFile, type)}
                className="inline-flex items-center gap-1.5 rounded-md border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-medium text-cyan-200 transition-colors hover:bg-cyan-400/25 disabled:opacity-50"
              >
                {isAnalyzingVision ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                {isAnalyzingVision
                  ? t.automation.inline.visionAnalyzing
                  : t.automation.inline.visionAutoDescribe}
              </button>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">
              {t.vault.promptDescLabel} <span className="text-red-400">*</span>
            </label>
            <textarea
              rows={3}
              value={promptDescription}
              onChange={(e) => setPromptDescription(e.target.value)}
              placeholder={t.vault.promptDescPlaceholder}
              className="w-full resize-none rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs leading-relaxed text-zinc-100 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">
              {t.vault.notesLabel} <span className="text-zinc-500">({t.common.optional})</span>
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.vault.notesPlaceholder}
              className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          {editingItem && (
            <p className="rounded-md border border-amber-500/25 bg-amber-500/8 px-3 py-2 text-[11px] leading-relaxed text-amber-300">
              {t.vault.versionNoteHint}
            </p>
          )}

          {error && <p className="text-xs text-red-400">{error}</p>}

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
              className="rounded-md bg-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-cyan-400 disabled:opacity-50"
            >
              {editingItem ? t.common.save : t.common.create}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
