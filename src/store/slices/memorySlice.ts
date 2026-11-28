import { createEmptyPublishingMap } from '../../constants/persona';
import { db } from '../../db/database';
import { getTranslations } from '../../i18n/translations';
import type { Activity, ContinuityEntry, RoutineTemplate, StoryArc } from '../../types/models';
import { getWeekDates, getWeekdayOfDate } from '../../utils/format';
import { createId } from '../../utils/id';
import { sortActivitiesChronologically } from '../helpers';
import type { MemorySlice, SliceCreator } from '../types';

export const createMemorySlice: SliceCreator<MemorySlice> = (set, get) => ({
  addStoryArc: async (input) => {
    const personaId = get().activePersonaId;
    const trimmedTitle = input.title.trim();
    if (!personaId || !trimmedTitle) return null;

    const now = Date.now();
    const arc: StoryArc = {
      id: createId('arc'),
      personaId,
      title: trimmedTitle,
      description: input.description.trim(),
      status: input.status ?? 'active',
      color: input.color,
      startDate: input.startDate || undefined,
      endDate: input.endDate || undefined,
      createdAt: now,
      updatedAt: now,
    };

    await db.storyArcs.put(arc);
    set((state) => ({
      storyArcs: [arc, ...state.storyArcs],
    }));

    get().addToast(getTranslations(get().language).toast.addedStoryArc(arc.title), 'success');
    return arc;
  },

  updateStoryArc: async (arcId, patch) => {
    const existing = get().storyArcs.find((a) => a.id === arcId);
    if (!existing) return;

    const updated: StoryArc = {
      ...existing,
      ...patch,
      title: patch.title !== undefined ? patch.title.trim() || existing.title : existing.title,
      description:
        patch.description !== undefined ? patch.description.trim() : existing.description,
      updatedAt: Date.now(),
    };

    await db.storyArcs.put(updated);
    set((state) => ({
      storyArcs: state.storyArcs.map((a) => (a.id === arcId ? updated : a)),
    }));
  },

  deleteStoryArc: async (arcId) => {
    const target = get().storyArcs.find((a) => a.id === arcId);
    if (!target) return;

    const now = Date.now();
    const affectedActivities = get().activities.filter((a) => a.storyArcId === arcId);
    const affectedEntries = get().continuityEntries.filter((e) => e.storyArcId === arcId);
    const affectedTemplates = get().routineTemplates.filter((r) => r.storyArcId === arcId);

    const updatedActivities = affectedActivities.map((a) => ({
      ...a,
      storyArcId: undefined,
      updatedAt: now,
    }));
    const updatedEntries = affectedEntries.map((e) => ({
      ...e,
      storyArcId: undefined,
      updatedAt: now,
    }));
    const updatedTemplates = affectedTemplates.map((r) => ({
      ...r,
      storyArcId: undefined,
      updatedAt: now,
    }));

    await db.transaction(
      'rw',
      db.storyArcs,
      db.activities,
      db.continuityEntries,
      db.routineTemplates,
      async () => {
        await db.storyArcs.delete(arcId);
        if (updatedActivities.length > 0) await db.activities.bulkPut(updatedActivities);
        if (updatedEntries.length > 0) await db.continuityEntries.bulkPut(updatedEntries);
        if (updatedTemplates.length > 0) await db.routineTemplates.bulkPut(updatedTemplates);
      },
    );

    const actMap = new Map(updatedActivities.map((a) => [a.id, a]));
    const entryMap = new Map(updatedEntries.map((e) => [e.id, e]));
    const tplMap = new Map(updatedTemplates.map((r) => [r.id, r]));

    set((state) => ({
      storyArcs: state.storyArcs.filter((a) => a.id !== arcId),
      activities: state.activities.map((a) => actMap.get(a.id) ?? a),
      continuityEntries: state.continuityEntries.map((e) => entryMap.get(e.id) ?? e),
      routineTemplates: state.routineTemplates.map((r) => tplMap.get(r.id) ?? r),
    }));

    get().addToast(getTranslations(get().language).toast.deletedStoryArc(target.title), 'info');
  },

  addContinuityEntry: async (input) => {
    const personaId = get().activePersonaId;
    const trimmedTitle = input.title.trim();
    const trimmedContent = input.content.trim();
    if (!personaId || !trimmedTitle || !trimmedContent) return;

    const now = Date.now();
    const entry: ContinuityEntry = {
      id: createId('mem'),
      personaId,
      date: input.date,
      storyArcId: input.storyArcId || undefined,
      title: trimmedTitle,
      content: trimmedContent,
      createdAt: now,
      updatedAt: now,
    };

    await db.continuityEntries.put(entry);
    set((state) => ({
      continuityEntries: [entry, ...state.continuityEntries].sort((a, b) =>
        b.date !== a.date ? b.date.localeCompare(a.date) : b.createdAt - a.createdAt,
      ),
    }));

    get().addToast(getTranslations(get().language).toast.addedContinuityEntry, 'success');
  },

  updateContinuityEntry: async (entryId, patch) => {
    const existing = get().continuityEntries.find((e) => e.id === entryId);
    if (!existing) return;

    const updated: ContinuityEntry = {
      ...existing,
      ...patch,
      title: patch.title !== undefined ? patch.title.trim() || existing.title : existing.title,
      content:
        patch.content !== undefined ? patch.content.trim() || existing.content : existing.content,
      updatedAt: Date.now(),
    };

    await db.continuityEntries.put(updated);
    set((state) => ({
      continuityEntries: state.continuityEntries
        .map((e) => (e.id === entryId ? updated : e))
        .sort((a, b) =>
          b.date !== a.date ? b.date.localeCompare(a.date) : b.createdAt - a.createdAt,
        ),
    }));
  },

  deleteContinuityEntry: async (entryId) => {
    const existing = get().continuityEntries.find((e) => e.id === entryId);
    if (!existing) return;

    await db.continuityEntries.delete(entryId);
    set((state) => ({
      continuityEntries: state.continuityEntries.filter((e) => e.id !== entryId),
    }));

    get().addToast(getTranslations(get().language).toast.deletedContinuityEntry, 'info');
  },

  addRoutineTemplate: async (input) => {
    const personaId = get().activePersonaId;
    const trimmedTitle = input.title.trim();
    if (!personaId || !trimmedTitle || input.weekdays.length === 0) return;

    const now = Date.now();
    const template: RoutineTemplate = {
      id: createId('routine'),
      personaId,
      title: trimmedTitle,
      summary: input.summary?.trim() || undefined,
      timeSlot: input.timeSlot || '08:00',
      weekdays: [...input.weekdays],
      aspectRatio: input.aspectRatio ?? '9:16',
      storyArcId: input.storyArcId || undefined,
      attachedVaultItemIds: input.attachedVaultItemIds ?? [],
      isActive: input.isActive ?? true,
      createdAt: now,
      updatedAt: now,
    };

    await db.routineTemplates.put(template);
    set((state) => ({
      routineTemplates: [...state.routineTemplates, template].sort((a, b) =>
        a.timeSlot.localeCompare(b.timeSlot),
      ),
    }));

    get().addToast(
      getTranslations(get().language).toast.addedRoutineTemplate(template.title),
      'success',
    );
  },

  updateRoutineTemplate: async (templateId, patch) => {
    const existing = get().routineTemplates.find((r) => r.id === templateId);
    if (!existing) return;

    const updated: RoutineTemplate = {
      ...existing,
      ...patch,
      title: patch.title !== undefined ? patch.title.trim() || existing.title : existing.title,
      summary:
        patch.summary !== undefined ? patch.summary.trim() || undefined : existing.summary,
      updatedAt: Date.now(),
    };

    await db.routineTemplates.put(updated);
    set((state) => ({
      routineTemplates: state.routineTemplates
        .map((r) => (r.id === templateId ? updated : r))
        .sort((a, b) => a.timeSlot.localeCompare(b.timeSlot)),
    }));
  },

  deleteRoutineTemplate: async (templateId) => {
    const target = get().routineTemplates.find((r) => r.id === templateId);
    if (!target) return;

    await db.routineTemplates.delete(templateId);
    set((state) => ({
      routineTemplates: state.routineTemplates.filter((r) => r.id !== templateId),
    }));

    get().addToast(
      getTranslations(get().language).toast.deletedRoutineTemplate(target.title),
      'info',
    );
  },

  applyRoutineTemplatesToWeek: async (anchorDate) => {
    const { activePersonaId, routineTemplates, activities, language } = get();
    if (!activePersonaId) return 0;

    const activeTemplates = routineTemplates.filter((r) => r.isActive && r.weekdays.length > 0);
    if (activeTemplates.length === 0) return 0;

    const weekDates = getWeekDates(anchorDate);
    const t = getTranslations(language);
    const now = Date.now();
    const created: Activity[] = [];

    for (const date of weekDates) {
      const weekday = getWeekdayOfDate(date);
      for (const tpl of activeTemplates) {
        if (!tpl.weekdays.includes(weekday)) continue;

        const alreadyExists = activities.some(
          (a) =>
            a.date === date &&
            (a.routineTemplateId === tpl.id ||
              (a.timeSlot === tpl.timeSlot && a.title === tpl.title)),
        );
        if (alreadyExists) continue;

        const shotId = createId('shot');
        created.push({
          id: createId('act'),
          personaId: activePersonaId,
          date,
          timeSlot: tpl.timeSlot,
          title: tpl.title,
          summary: tpl.summary,
          storyArcId: tpl.storyArcId,
          routineTemplateId: tpl.id,
          productionStatus: 'idea',
          aspectRatio: tpl.aspectRatio,
          attachedVaultItemIds: [...tpl.attachedVaultItemIds],
          continuityNote: '',
          shots: [
            {
              id: shotId,
              order: 0,
              role: 'hook',
              title: t.studio.defaultHookShotTitle,
              durationSec: 4,
              characterSheetIds: [],
              vaultItemIds: [],
              cameraAngle: 'eye-level',
              cameraMotion: 'handheld',
              lighting: 'natural-daylight',
              action: '',
              audioDialogue: '',
              promptOverrides: {},
              takes: [],
              createdAt: now,
              updatedAt: now,
            },
          ],
          publishing: createEmptyPublishingMap(),
          createdAt: now,
          updatedAt: now,
        });
      }
    }

    if (created.length === 0) {
      get().addToast(t.toast.routinesNoNewActivities, 'info');
      return 0;
    }

    await db.activities.bulkPut(created);
    set((state) => ({
      activities: sortActivitiesChronologically([...state.activities, ...created]),
    }));

    get().addToast(t.toast.appliedRoutinesToast(created.length), 'success');
    return created.length;
  },

  applyRoutineTemplateToDate: async (templateId, date) => {
    const tpl = get().routineTemplates.find((r) => r.id === templateId);
    if (!tpl) return false;

    const created = await get().addActivity({
      date,
      timeSlot: tpl.timeSlot,
      title: tpl.title,
      summary: tpl.summary,
      storyArcId: tpl.storyArcId,
      routineTemplateId: tpl.id,
      aspectRatio: tpl.aspectRatio,
      attachedVaultItemIds: [...tpl.attachedVaultItemIds],
    });
    return Boolean(created);
  },
});
