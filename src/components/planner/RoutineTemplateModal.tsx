import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Check, X } from 'lucide-react';
import { ASPECT_RATIO_OPTIONS } from '../../constants/cinematography';
import { WEEKDAYS_ORDERED } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { AspectRatio, RoutineTemplate, StoryArc, VaultItem, Weekday } from '../../types/models';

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

  if (!open) return null;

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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col rounded-lg border border-zinc-800 bg-zinc-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-zinc-100">
            {editingTemplate ? t.planner.editRoutineTitle : t.planner.newRoutineTitle}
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
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">
              {t.planner.titleLabel} <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.planner.routineTitlePlaceholder}
              required
              autoFocus
              className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                {t.planner.timeSlotLabel}
              </label>
              <input
                type="time"
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                required
                className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 font-mono-code text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                {t.planner.aspectRatioLabel}
              </label>
              <select
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
                className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none"
              >
                {ASPECT_RATIO_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {t.cinematography.aspectRatios[opt.value]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                {t.memory.linkedArcLabel}
              </label>
              <select
                value={storyArcId}
                onChange={(e) => setStoryArcId(e.target.value)}
                className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none"
              >
                <option value="">{t.memory.noArcOption}</option>
                {storyArcs.map((arc) => (
                  <option key={arc.id} value={arc.id}>
                    {arc.title}
                  </option>
                ))}
              </select>
            </div>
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
                        ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200'
                        : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700'
                    }`}
                  >
                    {t.planner.weekdaysShort[day]}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">
              {t.planner.summaryLabel}
            </label>
            <input
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder={t.planner.summaryPlaceholder}
              className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
            />
          </div>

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
                          ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200'
                          : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700'
                      }`}
                    >
                      {selected && <Check className="h-3 w-3 text-indigo-400" />}
                      <span>{item.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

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
              disabled={weekdays.length === 0}
              className="rounded-md bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-40"
            >
              {editingTemplate ? t.common.save : t.common.create}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
