import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { ContinuityEntry, StoryArc } from '../../types/models';
import { getTodayDateString } from '../../utils/format';

interface ContinuityEntryModalProps {
  open: boolean;
  editingEntry: ContinuityEntry | null;
  storyArcs: StoryArc[];
  defaultArcId?: string;
  onClose: () => void;
}

export function ContinuityEntryModal({
  open,
  editingEntry,
  storyArcs,
  defaultArcId,
  onClose,
}: ContinuityEntryModalProps) {
  const addContinuityEntry = usePersonaStore((s) => s.addContinuityEntry);
  const updateContinuityEntry = usePersonaStore((s) => s.updateContinuityEntry);
  const { t } = useTranslation();

  const [date, setDate] = useState(getTodayDateString());
  const [storyArcId, setStoryArcId] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  useEffect(() => {
    if (!open) return;
    setDate(editingEntry?.date ?? getTodayDateString());
    setStoryArcId(editingEntry?.storyArcId ?? defaultArcId ?? '');
    setTitle(editingEntry?.title ?? '');
    setContent(editingEntry?.content ?? '');
  }, [open, editingEntry, defaultArcId]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    if (editingEntry) {
      await updateContinuityEntry(editingEntry.id, {
        date,
        storyArcId: storyArcId || undefined,
        title,
        content,
      });
    } else {
      await addContinuityEntry({
        date,
        storyArcId: storyArcId || undefined,
        title,
        content,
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
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-lg border border-zinc-800 bg-zinc-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-zinc-100">
            {editingEntry ? t.memory.editLogTitle : t.memory.newLogTitle}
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
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                {t.planner.dateLabel}
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-2 font-mono-code text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none"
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
            <label className="mb-1 block text-xs font-medium text-zinc-300">
              {t.memory.logTitleLabel} <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.memory.logTitlePlaceholder}
              required
              autoFocus
              className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">
              {t.memory.logContentLabel} <span className="text-red-400">*</span>
            </label>
            <textarea
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={t.memory.logContentPlaceholder}
              required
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
              {editingEntry ? t.common.save : t.common.create}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
