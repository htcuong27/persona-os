import { useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import { Sparkles } from 'lucide-react';
import { CHARACTER_SHEET_TAGS, VAULT_ITEM_TYPES } from '../../constants/persona';
import { saveMediaFile } from '../../db/mediaService';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { CharacterSheetTag, VaultItem, VaultItemType } from '../../types/models';
import { ImageUploader } from '../common/ImageUploader';
import { Button, FormField, Input, Modal, Select, Textarea, type SelectOption } from '../ui';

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
  const formId = useId();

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

  const typeOptions = useMemo<SelectOption<VaultItemType>[]>(
    () =>
      VAULT_ITEM_TYPES.map((itemType) => ({
        value: itemType,
        label: t.vault.typeLabels[itemType],
      })),
    [t.vault.typeLabels],
  );

  const sheetTagOptions = useMemo<SelectOption<CharacterSheetTag>[]>(
    () =>
      CHARACTER_SHEET_TAGS.map((tag) => ({
        value: tag,
        label: t.vault.sheetTagLabels[tag],
      })),
    [t.vault.sheetTagLabels],
  );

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
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title={editingItem ? t.vault.modalEditTitle : t.vault.modalNewTitle}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" form={formId} variant="primary" loading={isSaving}>
            {editingItem ? t.common.save : t.common.create}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <FormField label={t.vault.typeLabel}>
            <Select
              size="md"
              value={type}
              onChange={setType}
              options={typeOptions}
              aria-label={t.vault.typeLabel}
            />
          </FormField>

          {type === 'character-sheet' && (
            <FormField label={t.vault.sheetTagLabel}>
              <Select
                size="md"
                value={sheetTag}
                onChange={setSheetTag}
                options={sheetTagOptions}
                aria-label={t.vault.sheetTagLabel}
              />
            </FormField>
          )}
        </div>

        <FormField label={t.vault.nameLabel} required>
          <Input
            type="text"
            size="md"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t.vault.namePlaceholder}
          />
        </FormField>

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
            <Button
              variant="accent-subtle"
              size="sm"
              loading={isAnalyzingVision}
              onClick={() => void runVisionOnFile(pendingFile, type)}
              leftIcon={<Sparkles className="h-3.5 w-3.5" />}
            >
              {isAnalyzingVision
                ? t.automation.inline.visionAnalyzing
                : t.automation.inline.visionAutoDescribe}
            </Button>
          </div>
        )}

        <FormField label={t.vault.promptDescLabel} required>
          <Textarea
            rows={3}
            value={promptDescription}
            onChange={(e) => setPromptDescription(e.target.value)}
            placeholder={t.vault.promptDescPlaceholder}
          />
        </FormField>

        <FormField label={`${t.vault.notesLabel} (${t.common.optional})`}>
          <Input
            type="text"
            size="md"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t.vault.notesPlaceholder}
          />
        </FormField>

        {editingItem && (
          <p className="rounded-md border border-amber-500/25 bg-amber-500/8 px-3 py-2 text-[11px] leading-relaxed text-amber-300">
            {t.vault.versionNoteHint}
          </p>
        )}

        {error && <p className="text-xs text-red-400">{error}</p>}
      </form>
    </Modal>
  );
}
