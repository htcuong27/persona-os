import { useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import {
  STORY_ARC_COLORS,
  STORY_ARC_COLOR_STYLES,
  STORY_ARC_STATUSES,
} from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { StoryArc, StoryArcColor, StoryArcStatus } from '../../types/models';
import { Button, FormField, Input, Modal, Select, Textarea, type SelectOption } from '../ui';

interface StoryArcModalProps {
  open: boolean;
  editingArc: StoryArc | null;
  onClose: () => void;
}

export function StoryArcModal({ open, editingArc, onClose }: StoryArcModalProps) {
  const addStoryArc = usePersonaStore((s) => s.addStoryArc);
  const updateStoryArc = usePersonaStore((s) => s.updateStoryArc);
  const { t } = useTranslation();
  const formId = useId();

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

  const statusOptions = useMemo<SelectOption<StoryArcStatus>[]>(
    () =>
      STORY_ARC_STATUSES.map((s) => ({
        value: s,
        label: t.memory.arcStatuses[s],
      })),
    [t.memory.arcStatuses],
  );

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
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title={editingArc ? t.memory.editArcTitle : t.memory.newArcTitle}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" form={formId} variant="primary">
            {editingArc ? t.common.save : t.common.create}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <FormField label={t.memory.arcTitleLabel} required>
          <Input
            type="text"
            size="md"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t.memory.arcTitlePlaceholder}
            required
            autoFocus
          />
        </FormField>

        <FormField label={t.memory.arcDescLabel}>
          <Textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t.memory.arcDescPlaceholder}
          />
        </FormField>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField label={t.memory.arcStatusLabel}>
            <Select
              size="md"
              value={status}
              onChange={setStatus}
              options={statusOptions}
              aria-label={t.memory.arcStatusLabel}
            />
          </FormField>

          <FormField label={t.memory.arcColorLabel}>
            <div className="flex items-center gap-2 pt-1.5">
              {STORY_ARC_COLORS.map((c) => {
                const style = STORY_ARC_COLOR_STYLES[c];
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`h-6 w-6 rounded-full border-2 transition-transform ${style.dot} ${
                      color === c
                        ? 'scale-110 border-white'
                        : 'border-transparent opacity-60 hover:opacity-100'
                    }`}
                    aria-label={c}
                  />
                );
              })}
            </div>
          </FormField>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <FormField label={t.memory.startDateLabel}>
            <Input
              type="date"
              mono
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </FormField>
          <FormField label={t.memory.endDateLabel}>
            <Input
              type="date"
              mono
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </FormField>
        </div>
      </form>
    </Modal>
  );
}
