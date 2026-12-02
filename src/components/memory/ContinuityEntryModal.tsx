import { useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { ContinuityEntry, StoryArc } from '../../types/models';
import { getTodayDateString } from '../../utils/format';
import { Button, FormField, Input, Modal, Select, Textarea, type SelectOption } from '../ui';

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
  const formId = useId();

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

  const storyArcOptions = useMemo<SelectOption<string>[]>(
    () => [
      { value: '', label: t.memory.noArcOption },
      ...storyArcs.map((arc) => ({ value: arc.id, label: arc.title })),
    ],
    [storyArcs, t.memory.noArcOption],
  );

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
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title={editingEntry ? t.memory.editLogTitle : t.memory.newLogTitle}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" form={formId} variant="primary">
            {editingEntry ? t.common.save : t.common.create}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField label={t.planner.dateLabel}>
            <Input
              type="date"
              size="md"
              mono
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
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

        <FormField label={t.memory.logTitleLabel} required>
          <Input
            type="text"
            size="md"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t.memory.logTitlePlaceholder}
            required
            autoFocus
          />
        </FormField>

        <FormField label={t.memory.logContentLabel} required>
          <Textarea
            rows={4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={t.memory.logContentPlaceholder}
            required
          />
        </FormField>
      </form>
    </Modal>
  );
}
