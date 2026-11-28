import { db } from '../../db/database';
import { deleteMediaIfUnreferenced } from '../../db/mediaService';
import { getTranslations } from '../../i18n/translations';
import type { Activity, ActivityShot, SavedTake } from '../../types/models';
import { createId } from '../../utils/id';
import { META_ACTIVE_TAB, createReferenceSnapshot } from '../helpers';
import type { SliceCreator, StudioSlice } from '../types';

async function persistActivityUpdate(
  activity: Activity,
  set: Parameters<SliceCreator<StudioSlice>>[0],
): Promise<void> {
  await db.activities.put(activity);
  set((state) => ({
    activities: state.activities.map((a) => (a.id === activity.id ? activity : a)),
  }));
}

export const createStudioSlice: SliceCreator<StudioSlice> = (set, get) => ({
  activeActivityId: null,
  selectedShotId: null,
  activeCompilerMode: 'video',

  openActivityInStudio: (activityId) => {
    const activity = get().activities.find((a) => a.id === activityId);
    if (!activity) return;

    set({
      activeActivityId: activity.id,
      selectedShotId: activity.shots[0]?.id ?? null,
      activeTab: 'studio',
    });
    void db.meta.put({ key: META_ACTIVE_TAB, value: 'studio' });
  },

  selectShot: (shotId) => {
    set({ selectedShotId: shotId });
  },

  setActiveCompilerMode: (mode) => {
    set({ activeCompilerMode: mode });
  },

  addShot: async (activityId, role = 'body') => {
    const activity = get().activities.find((a) => a.id === activityId);
    if (!activity) return;

    const now = Date.now();
    const t = getTranslations(get().language);
    const nextIndex = activity.shots.length;

    const newShot: ActivityShot = {
      id: createId('shot'),
      order: nextIndex,
      role: nextIndex === 0 ? 'hook' : role,
      title: t.studio.shotDefaultTitle(nextIndex + 1),
      durationSec: 4,
      characterSheetIds: [],
      vaultItemIds: [],
      cameraAngle: 'medium-shot',
      cameraMotion: 'handheld',
      lighting: 'natural-daylight',
      action: '',
      audioDialogue: '',
      promptOverrides: {},
      createdAt: now,
      updatedAt: now,
    };

    const updated: Activity = {
      ...activity,
      shots: [...activity.shots, newShot],
      updatedAt: now,
    };

    await persistActivityUpdate(updated, set);
    set({ selectedShotId: newShot.id });
  },

  updateShot: async (activityId, shotId, patch) => {
    const personaId = get().activePersonaId;
    const activity = get().activities.find((a) => a.id === activityId);
    const existingShot = activity?.shots.find((s) => s.id === shotId);
    if (!personaId || !activity || !existingShot) return;

    const previousKeyframeId = existingShot.keyframeImageId;
    const now = Date.now();

    const updated: Activity = {
      ...activity,
      shots: activity.shots.map((s) =>
        s.id === shotId ? { ...s, ...patch, updatedAt: now } : s,
      ),
      updatedAt: now,
    };

    await persistActivityUpdate(updated, set);

    if (
      'keyframeImageId' in patch &&
      previousKeyframeId &&
      previousKeyframeId !== patch.keyframeImageId
    ) {
      await deleteMediaIfUnreferenced(personaId, previousKeyframeId);
    }
  },

  duplicateShot: async (activityId, shotId) => {
    const activity = get().activities.find((a) => a.id === activityId);
    if (!activity) return;

    const sourceIndex = activity.shots.findIndex((s) => s.id === shotId);
    if (sourceIndex === -1) return;

    const source = activity.shots[sourceIndex];
    const now = Date.now();
    const t = getTranslations(get().language);

    const copy: ActivityShot = {
      ...source,
      id: createId('shot'),
      title: `${source.title} (${t.studio.copySuffix})`,
      characterSheetIds: [...source.characterSheetIds],
      vaultItemIds: [...source.vaultItemIds],
      promptOverrides: { ...source.promptOverrides },
      selectedTake: undefined,
      createdAt: now,
      updatedAt: now,
    };

    const nextShots = [...activity.shots];
    nextShots.splice(sourceIndex + 1, 0, copy);
    const reindexed = nextShots.map((s, idx) => ({ ...s, order: idx }));

    await persistActivityUpdate({ ...activity, shots: reindexed, updatedAt: now }, set);
    set({ selectedShotId: copy.id });
    get().addToast(t.toast.duplicatedShot(source.title), 'success');
  },

  deleteShot: async (activityId, shotId) => {
    const personaId = get().activePersonaId;
    const activity = get().activities.find((a) => a.id === activityId);
    const target = activity?.shots.find((s) => s.id === shotId);
    if (!personaId || !activity || !target) return;

    const candidateMediaIds = new Set<string>();
    if (target.keyframeImageId) candidateMediaIds.add(target.keyframeImageId);
    if (target.selectedTake?.resultThumbnailMediaId) {
      candidateMediaIds.add(target.selectedTake.resultThumbnailMediaId);
    }
    if (target.selectedTake?.snapshot.keyframeImageId) {
      candidateMediaIds.add(target.selectedTake.snapshot.keyframeImageId);
    }
    for (const snapItem of target.selectedTake?.snapshot.usedVaultItems ?? []) {
      if (snapItem.referenceImageId) candidateMediaIds.add(snapItem.referenceImageId);
    }

    const nextShots = activity.shots
      .filter((s) => s.id !== shotId)
      .map((s, idx) => ({ ...s, order: idx }));

    await persistActivityUpdate({ ...activity, shots: nextShots, updatedAt: Date.now() }, set);

    if (get().selectedShotId === shotId) {
      set({ selectedShotId: nextShots[0]?.id ?? null });
    }

    for (const mediaId of candidateMediaIds) {
      await deleteMediaIfUnreferenced(personaId, mediaId);
    }

    get().addToast(getTranslations(get().language).toast.deletedShot(target.title), 'info');
  },

  reorderShot: async (activityId, fromIndex, toIndex) => {
    const activity = get().activities.find((a) => a.id === activityId);
    if (!activity) return;
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= activity.shots.length ||
      toIndex >= activity.shots.length
    ) {
      return;
    }

    const nextShots = [...activity.shots];
    const [moved] = nextShots.splice(fromIndex, 1);
    nextShots.splice(toIndex, 0, moved);
    const reindexed = nextShots.map((s, idx) => ({ ...s, order: idx }));

    await persistActivityUpdate({ ...activity, shots: reindexed, updatedAt: Date.now() }, set);
  },

  toggleShotCharacterSheet: async (activityId, shotId, itemId) => {
    const activity = get().activities.find((a) => a.id === activityId);
    const shot = activity?.shots.find((s) => s.id === shotId);
    if (!shot) return;

    const exists = shot.characterSheetIds.includes(itemId);
    const nextIds = exists
      ? shot.characterSheetIds.filter((id) => id !== itemId)
      : [...shot.characterSheetIds, itemId];

    await get().updateShot(activityId, shotId, { characterSheetIds: nextIds });
  },

  toggleShotVaultItem: async (activityId, shotId, itemId) => {
    const activity = get().activities.find((a) => a.id === activityId);
    const shot = activity?.shots.find((s) => s.id === shotId);
    if (!shot) return;

    const exists = shot.vaultItemIds.includes(itemId);
    const nextIds = exists
      ? shot.vaultItemIds.filter((id) => id !== itemId)
      : [...shot.vaultItemIds, itemId];

    await get().updateShot(activityId, shotId, { vaultItemIds: nextIds });
  },

  setShotPromptOverride: async (activityId, shotId, target, value) => {
    const activity = get().activities.find((a) => a.id === activityId);
    if (!activity) return;

    const now = Date.now();
    const updated: Activity = {
      ...activity,
      shots: activity.shots.map((s) =>
        s.id === shotId
          ? {
              ...s,
              promptOverrides: { ...s.promptOverrides, [target]: value },
              updatedAt: now,
            }
          : s,
      ),
      updatedAt: now,
    };

    await persistActivityUpdate(updated, set);
  },

  clearShotPromptOverride: async (activityId, shotId, target) => {
    const activity = get().activities.find((a) => a.id === activityId);
    if (!activity) return;

    const now = Date.now();
    const updated: Activity = {
      ...activity,
      shots: activity.shots.map((s) => {
        if (s.id !== shotId) return s;
        const nextOverrides = { ...s.promptOverrides };
        delete nextOverrides[target];
        return { ...s, promptOverrides: nextOverrides, updatedAt: now };
      }),
      updatedAt: now,
    };

    await persistActivityUpdate(updated, set);
    get().addToast(getTranslations(get().language).toast.resetPrompt, 'info');
  },

  saveTake: async (activityId, shotId, input) => {
    const { personas, activePersonaId, vaultItems, activities } = get();
    const persona = personas.find((p) => p.id === activePersonaId);
    const activity = activities.find((a) => a.id === activityId);
    const shot = activity?.shots.find((s) => s.id === shotId);
    if (!persona || !activity || !shot) return;

    const previousTake = shot.selectedTake;
    const now = Date.now();
    const snapshot = createReferenceSnapshot(persona, activity, shot, vaultItems);

    const savedTake: SavedTake = {
      id: createId('take'),
      savedAt: now,
      mode: input.mode,
      target: input.target,
      promptText: input.promptText,
      negativePrompt: input.negativePrompt,
      resultThumbnailMediaId: input.resultThumbnailMediaId,
      notes: input.notes?.trim() || undefined,
      snapshot,
    };

    const updated: Activity = {
      ...activity,
      shots: activity.shots.map((s) =>
        s.id === shotId ? { ...s, selectedTake: savedTake, updatedAt: now } : s,
      ),
      updatedAt: now,
    };

    await persistActivityUpdate(updated, set);

    // Reference-Safe GC cho media thuộc Take cũ (nếu có và không còn dùng ở đâu khác)
    if (previousTake) {
      const oldIds = new Set<string>();
      if (previousTake.resultThumbnailMediaId) oldIds.add(previousTake.resultThumbnailMediaId);
      if (previousTake.snapshot.keyframeImageId) oldIds.add(previousTake.snapshot.keyframeImageId);
      for (const item of previousTake.snapshot.usedVaultItems) {
        if (item.referenceImageId) oldIds.add(item.referenceImageId);
      }
      for (const oldId of oldIds) {
        await deleteMediaIfUnreferenced(persona.id, oldId);
      }
    }

    get().addToast(getTranslations(get().language).toast.savedTake, 'success');
  },

  deleteTake: async (activityId, shotId) => {
    const personaId = get().activePersonaId;
    const activity = get().activities.find((a) => a.id === activityId);
    const shot = activity?.shots.find((s) => s.id === shotId);
    if (!personaId || !activity || !shot?.selectedTake) return;

    const previousTake = shot.selectedTake;
    const now = Date.now();

    const updated: Activity = {
      ...activity,
      shots: activity.shots.map((s) =>
        s.id === shotId ? { ...s, selectedTake: undefined, updatedAt: now } : s,
      ),
      updatedAt: now,
    };

    await persistActivityUpdate(updated, set);

    const oldIds = new Set<string>();
    if (previousTake.resultThumbnailMediaId) oldIds.add(previousTake.resultThumbnailMediaId);
    if (previousTake.snapshot.keyframeImageId) oldIds.add(previousTake.snapshot.keyframeImageId);
    for (const item of previousTake.snapshot.usedVaultItems) {
      if (item.referenceImageId) oldIds.add(item.referenceImageId);
    }
    for (const oldId of oldIds) {
      await deleteMediaIfUnreferenced(personaId, oldId);
    }

    get().addToast(getTranslations(get().language).toast.deletedTake, 'info');
  },
});
