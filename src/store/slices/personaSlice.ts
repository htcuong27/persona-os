import {
  DEFAULT_IMAGE_COMPILER,
  DEFAULT_VIDEO_COMPILER,
} from '../../constants/persona';
import { db } from '../../db/database';
import { deleteMediaIfUnreferenced, deletePersonaMedia } from '../../db/mediaService';
import { buildSamplePersonaBundle } from '../../db/samplePersona';
import { getTranslations } from '../../i18n/translations';
import type { Activity, Persona, VaultItem } from '../../types/models';
import { getTodayDateString } from '../../utils/format';
import { createId } from '../../utils/id';
import {
  LANGUAGE_STORAGE_KEY,
  META_ACTIVE_PERSONA,
  META_ACTIVE_TAB,
  META_LANGUAGE,
  META_SELECTED_DATE,
  isWorkspaceTab,
  sortActivitiesChronologically,
} from '../helpers';
import type { PersonaSlice, SliceCreator } from '../types';

async function loadPersonaWorkspaceData(personaId: string): Promise<{
  vaultItems: VaultItem[];
  activities: Activity[];
}> {
  const [vaultItems, activities] = await Promise.all([
    db.vaultItems.where('personaId').equals(personaId).toArray(),
    db.activities.where('personaId').equals(personaId).toArray(),
  ]);

  vaultItems.sort((a, b) => b.createdAt - a.createdAt);
  return {
    vaultItems,
    activities: sortActivitiesChronologically(activities),
  };
}

export const createPersonaSlice: SliceCreator<PersonaSlice> = (set, get) => ({
  personas: [],
  activePersonaId: null,
  vaultItems: [],
  activities: [],
  isHydrated: false,
  isLoading: false,

  hydrate: async () => {
    set({ isLoading: true });
    try {
      const [personas, activeMeta, langMeta, tabMeta, dateMeta] = await Promise.all([
        db.personas.orderBy('updatedAt').reverse().toArray(),
        db.meta.get(META_ACTIVE_PERSONA),
        db.meta.get(META_LANGUAGE),
        db.meta.get(META_ACTIVE_TAB),
        db.meta.get(META_SELECTED_DATE),
      ]);

      const resolvedLanguage =
        langMeta?.value === 'en' || langMeta?.value === 'vi' ? langMeta.value : get().language;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(LANGUAGE_STORAGE_KEY, resolvedLanguage);
      }

      const resolvedTab =
        tabMeta?.value && isWorkspaceTab(tabMeta.value) ? tabMeta.value : 'planner';
      const resolvedDate = dateMeta?.value || getTodayDateString();

      if (personas.length === 0) {
        set({
          personas: [],
          activePersonaId: null,
          vaultItems: [],
          activities: [],
          activeActivityId: null,
          selectedShotId: null,
          language: resolvedLanguage,
          activeTab: resolvedTab,
          selectedDate: resolvedDate,
          isHydrated: true,
          isLoading: false,
        });
        return;
      }

      const chosen =
        personas.find((p) => p.id === activeMeta?.value) ?? personas[0];
      const { vaultItems, activities } = await loadPersonaWorkspaceData(chosen.id);
      const firstActivity = activities[activities.length - 1] ?? null;

      await db.meta.put({ key: META_ACTIVE_PERSONA, value: chosen.id });

      set({
        personas,
        activePersonaId: chosen.id,
        vaultItems,
        activities,
        activeActivityId: firstActivity?.id ?? null,
        selectedShotId: firstActivity?.shots[0]?.id ?? null,
        language: resolvedLanguage,
        activeTab: resolvedTab,
        selectedDate: resolvedDate,
        isHydrated: true,
        isLoading: false,
      });
    } catch {
      set({ isHydrated: true, isLoading: false });
      get().addToast(getTranslations(get().language).toast.loadFailed, 'error');
    }
  },

  createPersona: async (input) => {
    const now = Date.now();
    const trimmedName = input.name.trim();
    if (!trimmedName) return;

    const persona: Persona = {
      id: createId('persona'),
      name: trimmedName,
      niche: input.niche.trim(),
      bio: input.bio.trim(),
      avatarMediaId: input.avatarMediaId,
      identity: { ...input.identity },
      defaultCharacterSheetIds: [],
      defaultImageCompiler: input.defaultImageCompiler ?? DEFAULT_IMAGE_COMPILER,
      defaultVideoCompiler: input.defaultVideoCompiler ?? DEFAULT_VIDEO_COMPILER,
      createdAt: now,
      updatedAt: now,
    };

    await db.personas.put(persona);
    await db.meta.put({ key: META_ACTIVE_PERSONA, value: persona.id });
    await db.meta.put({ key: META_ACTIVE_TAB, value: 'vault' });

    set((state) => ({
      personas: [persona, ...state.personas],
      activePersonaId: persona.id,
      vaultItems: [],
      activities: [],
      activeActivityId: null,
      selectedShotId: null,
      activeTab: 'vault',
    }));

    get().addToast(getTranslations(get().language).toast.createdPersona(persona.name), 'success');
  },

  updatePersona: async (patch) => {
    const { personas, activePersonaId } = get();
    const current = personas.find((p) => p.id === activePersonaId);
    if (!current) return;

    const previousAvatarId = current.avatarMediaId;
    const updated: Persona = {
      ...current,
      ...patch,
      updatedAt: Date.now(),
    };

    await db.personas.put(updated);
    set((state) => ({
      personas: state.personas.map((p) => (p.id === updated.id ? updated : p)),
    }));

    if (previousAvatarId && previousAvatarId !== updated.avatarMediaId) {
      await deleteMediaIfUnreferenced(updated.id, previousAvatarId);
    }
  },

  updateIdentity: async (patch) => {
    const { personas, activePersonaId } = get();
    const current = personas.find((p) => p.id === activePersonaId);
    if (!current) return;

    const updated: Persona = {
      ...current,
      identity: {
        ...current.identity,
        ...patch,
      },
      updatedAt: Date.now(),
    };

    await db.personas.put(updated);
    set((state) => ({
      personas: state.personas.map((p) => (p.id === updated.id ? updated : p)),
    }));
  },

  deletePersona: async (personaId) => {
    const target = get().personas.find((p) => p.id === personaId);
    if (!target) return;

    await Promise.all([
      db.personas.delete(personaId),
      db.vaultItems.where('personaId').equals(personaId).delete(),
      db.activities.where('personaId').equals(personaId).delete(),
      deletePersonaMedia(personaId),
    ]);

    const remaining = get().personas.filter((p) => p.id !== personaId);
    if (remaining.length === 0) {
      await db.meta.delete(META_ACTIVE_PERSONA);
      set({
        personas: [],
        activePersonaId: null,
        vaultItems: [],
        activities: [],
        activeActivityId: null,
        selectedShotId: null,
      });
    } else {
      const next = remaining[0];
      const { vaultItems, activities } = await loadPersonaWorkspaceData(next.id);
      await db.meta.put({ key: META_ACTIVE_PERSONA, value: next.id });
      const firstAct = activities[activities.length - 1] ?? null;
      set({
        personas: remaining,
        activePersonaId: next.id,
        vaultItems,
        activities,
        activeActivityId: firstAct?.id ?? null,
        selectedShotId: firstAct?.shots[0]?.id ?? null,
      });
    }

    get().addToast(getTranslations(get().language).toast.deletedPersona(target.name), 'info');
  },

  loadSamplePersona: async () => {
    set({ isLoading: true });
    try {
      const bundle = await buildSamplePersonaBundle();
      await db.transaction('rw', db.personas, db.vaultItems, db.activities, db.media, db.meta, async () => {
        await db.personas.put(bundle.persona);
        if (bundle.vaultItems.length > 0) await db.vaultItems.bulkPut(bundle.vaultItems);
        if (bundle.activities.length > 0) await db.activities.bulkPut(bundle.activities);
        if (bundle.mediaRecords.length > 0) await db.media.bulkPut(bundle.mediaRecords);
        await db.meta.put({ key: META_ACTIVE_PERSONA, value: bundle.persona.id });
        await db.meta.put({ key: META_ACTIVE_TAB, value: 'planner' });
      });

      const sortedActivities = sortActivitiesChronologically(bundle.activities);
      const todayActivity = sortedActivities[1] ?? sortedActivities[0] ?? null;

      set((state) => ({
        personas: [bundle.persona, ...state.personas],
        activePersonaId: bundle.persona.id,
        vaultItems: bundle.vaultItems,
        activities: sortedActivities,
        activeActivityId: todayActivity?.id ?? null,
        selectedShotId: todayActivity?.shots[0]?.id ?? null,
        selectedDate: getTodayDateString(),
        activeTab: 'planner',
        isLoading: false,
      }));

      get().addToast(getTranslations(get().language).toast.loadedSamplePersona, 'success');
    } catch {
      set({ isLoading: false });
      get().addToast(getTranslations(get().language).toast.loadFailed, 'error');
    }
  },

  importPersonaPayload: async (persona, vaultItems, activities, mediaRecords) => {
    await db.transaction('rw', db.personas, db.vaultItems, db.activities, db.media, db.meta, async () => {
      await db.personas.put(persona);
      if (vaultItems.length > 0) await db.vaultItems.bulkPut(vaultItems);
      if (activities.length > 0) await db.activities.bulkPut(activities);
      if (mediaRecords.length > 0) await db.media.bulkPut(mediaRecords);
      await db.meta.put({ key: META_ACTIVE_PERSONA, value: persona.id });
    });

    const sortedActivities = sortActivitiesChronologically(activities);
    const latestActivity = sortedActivities[sortedActivities.length - 1] ?? null;

    set((state) => ({
      personas: [persona, ...state.personas],
      activePersonaId: persona.id,
      vaultItems,
      activities: sortedActivities,
      activeActivityId: latestActivity?.id ?? null,
      selectedShotId: latestActivity?.shots[0]?.id ?? null,
      selectedDate: latestActivity?.date ?? getTodayDateString(),
    }));

    get().addToast(getTranslations(get().language).toast.importedPersona(persona.name), 'success');
  },
});
