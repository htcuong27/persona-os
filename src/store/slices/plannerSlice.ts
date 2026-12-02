import { createEmptyPublishingMap } from '../../constants/persona';
import { db } from '../../db/database';
import { deleteMediaIfUnreferenced } from '../../db/mediaService';
import { getTranslations } from '../../i18n/translations';
import type { Activity } from '../../types/models';
import { getTodayDateString } from '../../utils/format';
import { createId } from '../../utils/id';
import {
  META_PLANNER_VIEW,
  META_SELECTED_DATE,
  getShotTakes,
  sortActivitiesChronologically,
} from '../helpers';
import type { PlannerSlice, SliceCreator } from '../types';

export const createPlannerSlice: SliceCreator<PlannerSlice> = (set, get) => ({
  selectedDate: getTodayDateString(),
  plannerViewMode: 'day',

  setSelectedDate: async (date) => {
    set({ selectedDate: date });
    await db.meta.put({ key: META_SELECTED_DATE, value: date });
  },

  setPlannerViewMode: async (mode) => {
    set({ plannerViewMode: mode });
    await db.meta.put({ key: META_PLANNER_VIEW, value: mode });
  },

  addActivity: async (input) => {
    const personaId = get().activePersonaId;
    if (!personaId) return null;

    const now = Date.now();
    const trimmedTitle = input.title.trim();
    if (!trimmedTitle) return null;

    const t = getTranslations(get().language);
    const initialShotId = createId('shot');

    const activity: Activity = {
      id: createId('act'),
      personaId,
      date: input.date,
      timeSlot: input.timeSlot || '09:00',
      title: trimmedTitle,
      summary: input.summary?.trim() || undefined,
      storyArcId: input.storyArcId || undefined,
      routineTemplateId: input.routineTemplateId || undefined,
      productionStatus: 'idea',
      aspectRatio: input.aspectRatio ?? '9:16',
      attachedVaultItemIds: input.attachedVaultItemIds ?? [],
      continuityNote: input.continuityNote?.trim() ?? '',
      shots: [
        {
          id: initialShotId,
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
    };

    await db.activities.put(activity);
    set((state) => ({
      activities: sortActivitiesChronologically([...state.activities, activity]),
      activeActivityId: activity.id,
      selectedShotId: initialShotId,
    }));

    get().addToast(t.toast.addedActivity(activity.title), 'success');
    return activity;
  },

  updateActivity: async (activityId, patch) => {
    const existing = get().activities.find((a) => a.id === activityId);
    if (!existing) return;

    if (patch.productionStatus === 'ready' && !(patch.outputVideo ?? existing.outputVideo)) {
      const tr = getTranslations(get().language);
      get().addToast(tr.studio.needsOutput, 'error', {
        label: tr.automation.actions.openStudioBoard,
        onClick: () => {
          get().openActivityInStudio(activityId);
          get().setStudioSurface('board');
        },
      });
      return;
    }
    const updated: Activity = {
      ...existing,
      ...patch,
      updatedAt: Date.now(),
    };

    await db.activities.put(updated);
    set((state) => ({
      activities: sortActivitiesChronologically(
        state.activities.map((a) => (a.id === activityId ? updated : a)),
      ),
    }));
  },

  deleteActivity: async (activityId) => {
    const personaId = get().activePersonaId;
    const target = get().activities.find((a) => a.id === activityId);
    if (!personaId || !target) return;

    const candidateMediaIds = new Set<string>();
    for (const shot of target.shots) {
      if (shot.keyframeImageId) candidateMediaIds.add(shot.keyframeImageId);
      for (const take of getShotTakes(shot)) {
        if (take.resultThumbnailMediaId) candidateMediaIds.add(take.resultThumbnailMediaId);
        if (take.snapshot.keyframeImageId) candidateMediaIds.add(take.snapshot.keyframeImageId);
        for (const snapItem of take.snapshot.usedVaultItems) {
          if (snapItem.referenceImageId) candidateMediaIds.add(snapItem.referenceImageId);
        }
      }
    }

    await db.activities.delete(activityId);

    const remaining = get().activities.filter((a) => a.id !== activityId);
    const nextActiveId =
      get().activeActivityId === activityId
        ? (remaining[remaining.length - 1]?.id ?? null)
        : get().activeActivityId;
    const nextActivity = remaining.find((a) => a.id === nextActiveId);

    set({
      activities: remaining,
      activeActivityId: nextActiveId,
      selectedShotId:
        get().activeActivityId === activityId
          ? (nextActivity?.shots[0]?.id ?? null)
          : get().selectedShotId,
    });

    for (const mediaId of candidateMediaIds) {
      await deleteMediaIfUnreferenced(personaId, mediaId);
    }

    get().addToast(getTranslations(get().language).toast.deletedActivity(target.title), 'info');
  },

  setProductionStatus: async (activityId, status) => {
    const activity = get().activities.find((a) => a.id === activityId);
    if (status === 'ready' && !activity?.outputVideo) {
      const tr = getTranslations(get().language);
      get().addToast(tr.studio.needsOutput, 'error', {
        label: tr.automation.actions.openStudioBoard,
        onClick: () => {
          get().openActivityInStudio(activityId);
          get().setStudioSurface('board');
        },
      });
      return;
    }
    await get().updateActivity(activityId, { productionStatus: status });
  },

  updateContinuityNote: async (activityId, note) => {
    await get().updateActivity(activityId, { continuityNote: note });
  },

  toggleVaultItemOnActivity: async (activityId, itemId) => {
    const existing = get().activities.find((a) => a.id === activityId);
    if (!existing) return;

    const exists = existing.attachedVaultItemIds.includes(itemId);
    const nextIds = exists
      ? existing.attachedVaultItemIds.filter((id) => id !== itemId)
      : [...existing.attachedVaultItemIds, itemId];

    await get().updateActivity(activityId, { attachedVaultItemIds: nextIds });
  },

  updateChannelPublish: async (activityId, platform, patch) => {
    const existing = get().activities.find((a) => a.id === activityId);
    if (!existing) return;

    const currentEntry = existing.publishing[platform];
    const merged = { ...currentEntry, ...patch };
    const t = getTranslations(get().language);
    if (patch.status === 'scheduled' && !existing.outputVideo) {
      get().addToast(t.studio.needsOutput, 'error', {
        label: t.automation.actions.openStudioBoard,
        onClick: () => {
          get().openActivityInStudio(activityId);
          get().setStudioSurface('board');
        },
      });
      return;
    }
    if (patch.status === 'scheduled' && (!merged.scheduledAt || !Number.isFinite(Date.parse(merged.scheduledAt)))) {
      get().addToast(t.studio.needsDate, 'error');
      return;
    }
    if (patch.status === 'published' && !merged.postUrl?.match(/^https?:\/\//)) {
      get().addToast(t.studio.needsUrl, 'error');
      return;
    }
    const updated: Activity = {
      ...existing,
      publishing: {
        ...existing.publishing,
        [platform]: {
          ...currentEntry,
          ...patch,
          performance:
            patch.performance !== undefined
              ? {
                  ...currentEntry.performance,
                  ...patch.performance,
                  updatedAt: Date.now(),
                }
              : currentEntry.performance,
        },
      },
      updatedAt: Date.now(),
    };

    await db.activities.put(updated);
    set((state) => ({
      activities: state.activities.map((a) => (a.id === activityId ? updated : a)),
    }));
  },
});
