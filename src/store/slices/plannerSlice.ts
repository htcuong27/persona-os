import { createEmptyPublishingMap } from '../../constants/persona';
import { db } from '../../db/database';
import { deleteMediaIfUnreferenced } from '../../db/mediaService';
import { getTranslations } from '../../i18n/translations';
import type { Activity } from '../../types/models';
import { getTodayDateString } from '../../utils/format';
import { createId } from '../../utils/id';
import { META_SELECTED_DATE, sortActivitiesChronologically } from '../helpers';
import type { PlannerSlice, SliceCreator } from '../types';

export const createPlannerSlice: SliceCreator<PlannerSlice> = (set, get) => ({
  selectedDate: getTodayDateString(),

  setSelectedDate: async (date) => {
    set({ selectedDate: date });
    await db.meta.put({ key: META_SELECTED_DATE, value: date });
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
      if (shot.selectedTake?.resultThumbnailMediaId) {
        candidateMediaIds.add(shot.selectedTake.resultThumbnailMediaId);
      }
      if (shot.selectedTake?.snapshot.keyframeImageId) {
        candidateMediaIds.add(shot.selectedTake.snapshot.keyframeImageId);
      }
      for (const snapItem of shot.selectedTake?.snapshot.usedVaultItems ?? []) {
        if (snapItem.referenceImageId) candidateMediaIds.add(snapItem.referenceImageId);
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

    const updated: Activity = {
      ...existing,
      publishing: {
        ...existing.publishing,
        [platform]: {
          ...existing.publishing[platform],
          ...patch,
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
