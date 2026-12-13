import { autoScriptActivityShots } from '../../utils/automation/autopilotPlanner';
import { computePerformanceFeedback } from '../../utils/automation/feedbackAnalyzer';
import { channelIssue, locksVideo, localSchedule } from '../../utils/publishing';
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
    set({ selectedDate: date, focusActivityId: null });
    await db.meta.put({ key: META_SELECTED_DATE, value: date });
  },

  setPlannerViewMode: async (mode) => {
    set({ plannerViewMode: mode, focusActivityId: null });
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
          action: input.initialShotAction?.trim() ?? '',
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

    if (input.scriptWithQwen) {
      const state = get();
      const persona = state.personas.find((p) => p.id === personaId);
      if (!persona || !state.copilotSettings.provider.endsWith('-local')) return null;
      try {
        const script = await autoScriptActivityShots({
          activity, persona, vaultItems: state.vaultItems, storyArcs: state.storyArcs,
          continuityEntries: state.continuityEntries, activities: state.activities,
          feedback: computePerformanceFeedback(state.activities, state.storyArcs, state.vaultItems),
          copilotSettings: state.copilotSettings, language: state.language,
        });
        activity.shots = script.shots;
        activity.attachedVaultItemIds = script.suggestedVaultIds;
        activity.continuityNote = script.continuityNote;
        activity.productionStatus = 'storyboarding';
      } catch {
        if (get().activePersonaId === personaId) get().addToast(t.planner.qwenFailed, 'error');
        return null;
      }
      if (get().activePersonaId !== personaId || get().authUser?.id !== state.authUser?.id) return null;
    }

    await db.activities.put(activity);
    if (get().activePersonaId !== personaId) return null;
    set((state) => ({
      activities: sortActivitiesChronologically([...state.activities, activity]),
      activeActivityId: activity.id,
      selectedShotId: activity.shots[0]?.id ?? null,
    }));

    get().addToast(t.toast.addedActivity(activity.title), 'success');
    return activity;
  },

  updateActivity: async (activityId, patch) => {
    const existing = get().activities.find((a) => a.id === activityId);
    if (!existing) return;

    if ('outputVideo' in patch && existing.outputVideo && patch.outputVideo?.relativePath !== existing.outputVideo.relativePath &&
        Object.values(existing.publishing).some(locksVideo)) {
      get().addToast(getTranslations(get().language).publishing.cancelFirst, 'error');
      return;
    }
    if (('outputVideo' in patch || patch.productionStatus) &&
        (patch.productionStatus ?? existing.productionStatus) === 'ready' &&
        !('outputVideo' in patch ? patch.outputVideo : existing.outputVideo)) {
      const tr = getTranslations(get().language);
      get().addToast(tr.studio.needsOutput, 'error', {
        label: tr.automation.actions.openStudioBoard,
        onClick: () => {
          get().openActivityOutput(activityId);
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
      focusActivityId: get().focusActivityId === activityId ? null : get().focusActivityId,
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
    const previous = get().activities.find((a) => a.id === activityId)?.publishing[platform];
    if (!previous) return false;
    // Serialize edits to distinct channels and webhook receipts on the same episode.
    const updated = await db.transaction('rw', db.activities, async () => {
      const existing = await db.activities.get(activityId);
      if (!existing || existing.personaId !== get().activePersonaId) return false;

      const currentEntry = existing.publishing[platform];
      if ('delivery' in patch && currentEntry.delivery !== previous.delivery) return false;
      if (patch.delivery === 'unknown' && (!existing.outputVideo ||
          currentEntry.status !== previous.status || currentEntry.scheduledAt !== previous.scheduledAt)) return false;
      const t = getTranslations(get().language);
      if (patch.scheduledAt && localSchedule(patch.scheduledAt)) {
        patch = { ...patch, scheduledAt: new Date(patch.scheduledAt).toISOString() };
      }
      const merged = { ...currentEntry, ...patch };
      if (currentEntry.delivery === 'cloud' && merged.status !== 'published' &&
          (merged.status !== currentEntry.status || merged.scheduledAt !== currentEntry.scheduledAt)) {
        get().addToast(t.publishing.cloud, 'error');
        return false;
      }
      if (currentEntry.status === 'scheduled' && merged.status === 'scheduled' &&
          'scheduledAt' in patch && localSchedule(currentEntry.scheduledAt) &&
          localSchedule(currentEntry.scheduledAt) !== localSchedule(merged.scheduledAt)) {
        get().addToast(t.publishing.cancelFirst, 'error');
        return false;
      }
      const issue = channelIssue(merged, existing.outputVideo);
      if (issue && (patch.status || 'postUrl' in patch || 'scheduledAt' in patch)) {
        const message = issue === 'needsUrl' && currentEntry.status === 'published'
          ? t.publishing.changeFirst : t.studio[issue];
        get().addToast(message, 'error', issue === 'needsOutput' ? {
          label: t.automation.actions.openStudioBoard,
          onClick: () => {
            get().openActivityOutput(activityId);
          },
        } : undefined);
        return false;
      }
      if (merged.status === 'published') merged.delivery = undefined;
      const updated: Activity = {
        ...existing,
        publishing: {
          ...existing.publishing,
          [platform]: {
            ...merged,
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
      return updated;
    });
    if (!updated || updated.personaId !== get().activePersonaId) return false;
    set((state) => ({
      activities: state.activities.map((a) => (a.id === activityId ? updated : a)),
    }));
    return true;
  },
});
