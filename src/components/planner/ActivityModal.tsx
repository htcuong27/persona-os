import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Check, X } from 'lucide-react';
import { ASPECT_RATIO_OPTIONS } from '../../constants/cinematography';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { Activity, AspectRatio, StoryArc, VaultItem } from '../../types/models';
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

  if (!open) return null;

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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-lg border border-zinc-800 bg-zinc-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-zinc-100">
            {editingActivity ? t.planner.modalEditTitle : t.planner.modalNewTitle}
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
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                {t.planner.dateLabel}
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 font-mono-code text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>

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
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">
              {t.planner.titleLabel} <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.planner.titlePlaceholder}
              required
              className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                {t.planner.summaryLabel} <span className="text-zinc-500">({t.common.optional})</span>
              </label>
              <input
                type="text"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder={t.planner.summaryPlaceholder}
                className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                {t.memory.linkedArcLabel}
              </label>
              <select
                value={storyArcId}
                onChange={(e) => setStoryArcId(e.target.value)}
                className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none"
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
                          ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200'
                          : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                      }`}
                    >
                      {selected && <Check className="h-3 w-3 text-indigo-400" />}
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

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">
              {t.planner.continuityNoteLabel}
            </label>
            <textarea
              rows={2}
              value={continuityNote}
              onChange={(e) => setContinuityNote(e.target.value)}
              placeholder={t.planner.continuityNotePlaceholder}
              className="w-full resize-none rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs leading-relaxed text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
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
              className="rounded-md bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
            >
              {editingActivity ? t.common.save : t.common.create}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
