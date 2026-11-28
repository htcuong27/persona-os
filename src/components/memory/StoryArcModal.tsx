import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  STORY_ARC_COLORS,
  STORY_ARC_COLOR_STYLES,
  STORY_ARC_STATUSES,
} from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { StoryArc, StoryArcColor, StoryArcStatus } from '../../types/models';

interface StoryArcModalProps {
  open: boolean;
  editingArc: StoryArc | null;
  onClose: () => void;
}

export function StoryArcModal({ open, editingArc, onClose }: StoryArcModalProps) {
  const addStoryArc = usePersonaStore((s) => s.addStoryArc);
  const updateStoryArc = usePersonaStore((s) => s.updateStoryArc);
  const { t } = useTranslation();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<StoryArcStatus>('active');
  const [color, setColor] = useState<StoryArcColor>('indigo');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    if (!open) return;
    setTitle(editingArc?.title ?? '');
    setDescription(editingArc?.description ?? '');
    setStatus(editingArc?.status ?? 'active');
    setColor(editingArc?.color ?? 'indigo');
    setStartDate(editingArc?.startDate ?? '');
    setEndDate(editingArc?.endDate ?? '');
  }, [open, editingArc]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    if (editingArc) {
      await updateStoryArc(editingArc.id, {
        title,
        description,
        status,
        color,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
    } else {
      await addStoryArc({
        title,
        description,
        status,
        color,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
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
            {editingArc ? t.memory.editArcTitle : t.memory.newArcTitle}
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
              {t.memory.arcTitleLabel} <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.memory.arcTitlePlaceholder}
              required
              autoFocus
              className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">
              {t.memory.arcDescLabel}
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.memory.arcDescPlaceholder}
              className="w-full resize-none rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs leading-relaxed text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                {t.memory.arcStatusLabel}
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as StoryArcStatus)}
                className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none"
              >
                {STORY_ARC_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {t.memory.arcStatuses[s]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                {t.memory.arcColorLabel}
              </label>
              <div className="flex items-center gap-2 pt-1.5">
                {STORY_ARC_COLORS.map((c) => {
                  const style = STORY_ARC_COLOR_STYLES[c];
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`h-6 w-6 rounded-full border-2 transition-transform ${style.dot} ${
                        color === c ? 'scale-110 border-white' : 'border-transparent opacity-60 hover:opacity-100'
                      }`}
                      aria-label={c}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                {t.memory.startDateLabel}
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 font-mono-code text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                {t.memory.endDateLabel}
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 font-mono-code text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>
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
              {editingArc ? t.common.save : t.common.create}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
