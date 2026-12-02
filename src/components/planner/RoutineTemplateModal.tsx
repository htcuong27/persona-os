import { useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import { ASPECT_RATIO_OPTIONS } from '../../constants/cinematography';
import { WEEKDAYS_ORDERED } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { AspectRatio, RoutineTemplate, StoryArc, VaultItem, Weekday } from '../../types/models';
import { Button, FormField, Input, Modal, Select, type SelectOption } from '../ui';

interface RoutineTemplateModalProps {
  open: boolean;
  editingTemplate: RoutineTemplate | null;
  storyArcs: StoryArc[];
  vaultItems: VaultItem[];
  onClose: () => void;
}

export function RoutineTemplateModal({
  open,
  editingTemplate,
  storyArcs,
  vaultItems,
  onClose,
}: RoutineTemplateModalProps) {
  const addRoutineTemplate = usePersonaStore((s) => s.addRoutineTemplate);
  const updateRoutineTemplate = usePersonaStore((s) => s.updateRoutineTemplate);
  const { t } = useTranslation();
  const formId = useId();

  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [timeSlot, setTimeSlot] = useState('07:30');
  const [weekdays, setWeekdays] = useState<Weekday[]>([1, 3, 5]);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('9:16');
  const [storyArcId, setStoryArcId] = useState('');
  const [attachedVaultItemIds, setAttachedVaultItemIds] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    setTitle(editingTemplate?.title ?? '');
    setSummary(editingTemplate?.summary ?? '');
    setTimeSlot(editingTemplate?.timeSlot ?? '07:30');
    setWeekdays(editingTemplate?.weekdays ?? [1, 3, 5]);
    setAspectRatio(editingTemplate?.aspectRatio ?? '9:16');
    setStoryArcId(editingTemplate?.storyArcId ?? '');
    setAttachedVaultItemIds(editingTemplate?.attachedVaultItemIds ?? []);
  }, [open, editingTemplate]);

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

  const toggleWeekday = (day: Weekday) => {
    setWeekdays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );
  };

  const toggleVaultItem = (itemId: string) => {
    setAttachedVaultItemIds((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId],
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || weekdays.length === 0) return;

    if (editingTemplate) {
      await updateRoutineTemplate(editingTemplate.id, {
        title,
        summary,
        timeSlot,
        weekdays,
        aspectRatio,
        storyArcId: storyArcId || undefined,
        attachedVaultItemIds,
      });
    } else {
      await addRoutineTemplate({
        title,
        summary,
        timeSlot,
        weekdays,
        aspectRatio,
        storyArcId: storyArcId || undefined,
        attachedVaultItemIds,
      });
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      className="max-w-xl"
      title={editingTemplate ? t.planner.editRoutineTitle : t.planner.newRoutineTitle}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            disabled={weekdays.length === 0}
          >
            {editingTemplate ? t.common.save : t.common.create}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <FormField label={t.planner.titleLabel} required>
          <Input
            type="text"
            size="md"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t.planner.routineTitlePlaceholder}
            required
            autoFocus
          />
        </FormField>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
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

          <FormField label={t.memory.linkedArcLabel}>
            <Select
              size="sm"
              value={storyArcId}
              onChange={setStoryArcId}
              options={storyArcOptions}
              aria-label={t.memory.linkedArcLabel}
            />
          </FormField>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-zinc-300">
            {t.planner.repeatWeekdaysLabel} <span className="text-red-400">*</span>
          </label>
          <div className="flex flex-wrap gap-1.5">
            {WEEKDAYS_ORDERED.map((day) => {
              const selected = weekdays.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleWeekday(day)}
                  className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                    selected
                      ? 'border-cyan-500 bg-cyan-500/20 text-cyan-200'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700'
                  }`}
                >
                  {t.planner.weekdaysShort[day]}
                </button>
              );
            })}
          </div>
        </div>

        <FormField label={t.planner.summaryLabel}>
          <Input
            type="text"
            size="md"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder={t.planner.summaryPlaceholder}
          />
        </FormField>

        {attachableItems.length > 0 && (
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">
              {t.planner.attachVaultHeading}
            </label>
            <div className="flex flex-wrap gap-1.5">
              {attachableItems.map((item) => {
                const selected = attachedVaultItemIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleVaultItem(item.id)}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                      selected
                        ? 'border-cyan-500 bg-cyan-500/20 text-cyan-200'
                        : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700'
                    }`}
                  >
                    {selected && <Check className="h-3 w-3 text-cyan-400" />}
                    <span>{item.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </form>
    </Modal>
  );
}
