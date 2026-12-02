import { useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import { ASPECT_RATIO_OPTIONS } from '../../constants/cinematography';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { Activity, AspectRatio, StoryArc, VaultItem } from '../../types/models';
import { Button, FormField, Input, Modal, Select, Textarea, type SelectOption } from '../ui';
import { ContinuityRecallBanner } from './ContinuityRecallBanner';

interface ActivityModalProps {
  open: boolean;
  defaultDate: string;
  editingActivity: Activity | null;
  vaultItems: VaultItem[];
  storyArcs: StoryArc[];
  allActivities: Activity[];
  onClose: () => void;
}

export function ActivityModal({
  open,
  defaultDate,
  editingActivity,
  vaultItems,
  storyArcs,
  allActivities,
  onClose,
}: ActivityModalProps) {
  const addActivity = usePersonaStore((s) => s.addActivity);
  const updateActivity = usePersonaStore((s) => s.updateActivity);
  const { t } = useTranslation();
  const formId = useId();

  const [date, setDate] = useState(defaultDate);
  const [timeSlot, setTimeSlot] = useState('08:00');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [storyArcId, setStoryArcId] = useState('');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('9:16');
  const [attachedVaultItemIds, setAttachedVaultItemIds] = useState<string[]>([]);
  const [continuityNote, setContinuityNote] = useState('');

  useEffect(() => {
    if (!open) return;
    setDate(editingActivity?.date ?? defaultDate);
    setTimeSlot(editingActivity?.timeSlot ?? '08:00');
    setTitle(editingActivity?.title ?? '');
    setSummary(editingActivity?.summary ?? '');
    setStoryArcId(editingActivity?.storyArcId ?? '');
    setAspectRatio(editingActivity?.aspectRatio ?? '9:16');
    setAttachedVaultItemIds(editingActivity?.attachedVaultItemIds ?? []);
    setContinuityNote(editingActivity?.continuityNote ?? '');
  }, [open, editingActivity, defaultDate]);

  const attachableItems = useMemo(
    () => vaultItems.filter((item) => item.type !== 'character-sheet'),
    [vaultItems],
  );

  const aspectRatioOptions = useMemo<SelectOption<AspectRatio>[]>(
    () =>
      ASPECT_RATIO_OPTIONS.map((opt) => ({
        value: opt.value,
        label: t.cinematography.aspectRatios[opt.value],
      })),
    [t.cinematography.aspectRatios],
  );

  const storyArcOptions = useMemo<SelectOption<string>[]>(
    () => [
      { value: '', label: t.memory.noArcOption },
      ...storyArcs.map((arc) => ({ value: arc.id, label: arc.title })),
    ],
    [storyArcs, t.memory.noArcOption],
  );

  const toggleVaultItem = (itemId: string) => {
    setAttachedVaultItemIds((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId],
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    if (editingActivity) {
      await updateActivity(editingActivity.id, {
        date,
        timeSlot,
        title: title.trim(),
        summary: summary.trim() || undefined,
        storyArcId: storyArcId || undefined,
        aspectRatio,
        attachedVaultItemIds,
        continuityNote: continuityNote.trim(),
      });
    } else {
      await addActivity({
        date,
        timeSlot,
        title,
        summary,
        storyArcId: storyArcId || undefined,
        aspectRatio,
        attachedVaultItemIds,
        continuityNote,
      });
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={editingActivity ? t.planner.modalEditTitle : t.planner.modalNewTitle}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" form={formId} variant="primary">
            {editingActivity ? t.common.save : t.common.create}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <FormField label={t.planner.dateLabel}>
            <Input
              type="date"
              size="sm"
              mono
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </FormField>

          <FormField label={t.planner.timeSlotLabel}>
            <Input
              type="time"
              size="sm"
              mono
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value)}
              required
            />
          </FormField>

          <FormField label={t.planner.aspectRatioLabel}>
            <Select
              size="sm"
              value={aspectRatio}
              onChange={setAspectRatio}
              options={aspectRatioOptions}
              aria-label={t.planner.aspectRatioLabel}
            />
          </FormField>
        </div>

        <FormField label={t.planner.titleLabel} required>
          <Input
            type="text"
            size="md"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t.planner.titlePlaceholder}
            required
          />
        </FormField>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField label={`${t.planner.summaryLabel} (${t.common.optional})`}>
            <Input
              type="text"
              size="md"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder={t.planner.summaryPlaceholder}
            />
          </FormField>

          <FormField label={t.memory.linkedArcLabel}>
            <Select
              size="md"
              value={storyArcId}
              onChange={setStoryArcId}
              options={storyArcOptions}
              aria-label={t.memory.linkedArcLabel}
            />
          </FormField>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-zinc-300">
            {t.planner.attachVaultHeading}
          </label>
          {attachableItems.length === 0 ? (
            <p className="rounded-md border border-dashed border-zinc-800 px-3 py-2.5 text-[11px] text-zinc-500">
              {t.planner.noVaultItemsHint}
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {attachableItems.map((item) => {
                const selected = attachedVaultItemIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleVaultItem(item.id)}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      selected
                        ? 'border-cyan-500 bg-cyan-500/20 text-cyan-200'
                        : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                    }`}
                  >
                    {selected && <Check className="h-3 w-3 text-cyan-400" />}
                    <span className="text-[10px] text-zinc-500">
                      [{t.vault.typeShortLabels[item.type]}]
                    </span>
                    <span>{item.name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <ContinuityRecallBanner
          activities={allActivities}
          excludeActivityId={editingActivity?.id}
          maxItems={2}
        />

        <FormField label={t.planner.continuityNoteLabel}>
          <Textarea
            rows={2}
            value={continuityNote}
            onChange={(e) => setContinuityNote(e.target.value)}
            placeholder={t.planner.continuityNotePlaceholder}
          />
        </FormField>
      </form>
    </Modal>
  );
}
