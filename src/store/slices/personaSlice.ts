import {
  DEFAULT_CLOUD_SYNC_CONFIG,
  DEFAULT_COPILOT_SETTINGS,
  DEFAULT_IMAGE_COMPILER,
  DEFAULT_VIDEO_COMPILER,
} from '../../constants/persona';
import { db } from '../../db/database';
import { disconnectLocalMediaFolder } from '../../db/localFolderService';
import { deleteMediaIfUnreferenced, deletePersonaMedia } from '../../db/mediaService';
import { getTranslations } from '../../i18n/translations';
import type {
  Activity,
  CloudSyncConfig,
  ContinuityEntry,
  CopilotRunRecord,
  CopilotSettings,
  Persona,
  RoutineTemplate,
  StoryArc,
  TeamMember,
  VaultItem,
} from '../../types/models';
import { isRecord } from '../../utils/exportImport/validators';
import { getTodayDateString } from '../../utils/format';
import { createId } from '../../utils/id';
import {
  LANGUAGE_STORAGE_KEY,
  META_ACTIVE_MEMBER,
  META_ACTIVE_PERSONA,
  META_ACTIVE_TAB,
  META_CLOUD_SYNC_CONFIG,
  META_COPILOT_SETTINGS,
  META_LANGUAGE,
  META_LAST_SYNCED_AT,
  META_PLANNER_VIEW,
  META_SELECTED_DATE,
  isPlannerViewMode,
  isWorkspaceTab,
  sortActivitiesChronologically,
} from '../helpers';
import type { PersonaSlice, SliceCreator } from '../types';

function parseCopilotSettings(raw?: string): CopilotSettings {
  if (!raw) return { ...DEFAULT_COPILOT_SETTINGS };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return { ...DEFAULT_COPILOT_SETTINGS };
    const provider =
      parsed.provider === 'gemini' ||
      parsed.provider === 'openai-compatible' ||
      parsed.provider === 'offline-heuristic'
        ? parsed.provider
        : DEFAULT_COPILOT_SETTINGS.provider;
    return {
      provider,
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
      model: typeof parsed.model === 'string' ? parsed.model : DEFAULT_COPILOT_SETTINGS.model,
      baseUrl:
        typeof parsed.baseUrl === 'string' ? parsed.baseUrl : DEFAULT_COPILOT_SETTINGS.baseUrl,
    };
  } catch {
    return { ...DEFAULT_COPILOT_SETTINGS };
  }
}

function parseCloudSyncConfig(raw?: string): CloudSyncConfig {
  if (!raw) return { ...DEFAULT_CLOUD_SYNC_CONFIG };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return { ...DEFAULT_CLOUD_SYNC_CONFIG };
    const provider =
      parsed.provider === 'supabase-rest' ||
      parsed.provider === 'custom-rest' ||
      parsed.provider === 'none'
        ? parsed.provider
        : DEFAULT_CLOUD_SYNC_CONFIG.provider;
    return {
      provider,
      endpointUrl: typeof parsed.endpointUrl === 'string' ? parsed.endpointUrl : '',
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
      tableName:
        typeof parsed.tableName === 'string' && parsed.tableName.trim()
          ? parsed.tableName
          : DEFAULT_CLOUD_SYNC_CONFIG.tableName,
      workspaceKey:
        typeof parsed.workspaceKey === 'string' && parsed.workspaceKey.trim()
          ? parsed.workspaceKey
          : DEFAULT_CLOUD_SYNC_CONFIG.workspaceKey,
      includeMedia: Boolean(parsed.includeMedia),
    };
  } catch {
    return { ...DEFAULT_CLOUD_SYNC_CONFIG };
  }
}

function createDefaultTeamRoster(): TeamMember[] {
  const now = Date.now();
  return [
    {
      id: createId('member'),
      name: 'Founder (Admin)',
      role: 'admin',
      avatarColor: 'indigo',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: createId('member'),
      name: 'Script Lead',
      role: 'script',
      avatarColor: 'amber',
      isActive: true,
      createdAt: now + 1,
      updatedAt: now + 1,
    },
    {
      id: createId('member'),
      name: 'Gen AI Artist',
      role: 'gen-ai',
      avatarColor: 'sky',
      isActive: true,
      createdAt: now + 2,
      updatedAt: now + 2,
    },
    {
      id: createId('member'),
      name: 'Channel Ops',
      role: 'publisher',
      avatarColor: 'emerald',
      isActive: true,
      createdAt: now + 3,
      updatedAt: now + 3,
    },
  ];
}

async function loadPersonaWorkspaceData(personaId: string): Promise<{
  vaultItems: VaultItem[];
  activities: Activity[];
  storyArcs: StoryArc[];
  continuityEntries: ContinuityEntry[];
  routineTemplates: RoutineTemplate[];
  copilotRuns: CopilotRunRecord[];
}> {
  const [vaultItems, activities, storyArcs, continuityEntries, routineTemplates, copilotRuns] =
    await Promise.all([
      db.vaultItems.where('personaId').equals(personaId).toArray(),
      db.activities.where('personaId').equals(personaId).toArray(),
      db.storyArcs.where('personaId').equals(personaId).toArray(),
      db.continuityEntries.where('personaId').equals(personaId).toArray(),
      db.routineTemplates.where('personaId').equals(personaId).toArray(),
      db.copilotRuns.where('personaId').equals(personaId).toArray(),
    ]);

  vaultItems.sort((a, b) => b.createdAt - a.createdAt);
  storyArcs.sort((a, b) => b.updatedAt - a.updatedAt);
  continuityEntries.sort((a, b) =>
    b.date !== a.date ? b.date.localeCompare(a.date) : b.createdAt - a.createdAt,
  );
  routineTemplates.sort((a, b) => a.timeSlot.localeCompare(b.timeSlot));
  copilotRuns.sort((a, b) => b.createdAt - a.createdAt);

  return {
    vaultItems,
    activities: sortActivitiesChronologically(activities),
    storyArcs,
    continuityEntries,
    routineTemplates,
    copilotRuns,
  };
}

export const createPersonaSlice: SliceCreator<PersonaSlice> = (set, get) => ({
  personas: [],
  activePersonaId: null,
  vaultItems: [],
  activities: [],
  storyArcs: [],
  continuityEntries: [],
  routineTemplates: [],
  isHydrated: false,
  isLoading: false,

  hydrate: async () => {
    set({ isLoading: true });
    try {
      const [
        personas,
        activeMeta,
        langMeta,
        tabMeta,
        dateMeta,
        plannerViewMeta,
        existingMembers,
        activeMemberMeta,
        copilotSettingsMeta,
        cloudSyncConfigMeta,
        lastSyncedMeta,
      ] = await Promise.all([
        db.personas.orderBy('updatedAt').reverse().toArray(),
        db.meta.get(META_ACTIVE_PERSONA),
        db.meta.get(META_LANGUAGE),
        db.meta.get(META_ACTIVE_TAB),
        db.meta.get(META_SELECTED_DATE),
        db.meta.get(META_PLANNER_VIEW),
        db.teamMembers.toArray(),
        db.meta.get(META_ACTIVE_MEMBER),
        db.meta.get(META_COPILOT_SETTINGS),
        db.meta.get(META_CLOUD_SYNC_CONFIG),
        db.meta.get(META_LAST_SYNCED_AT),
      ]);

      let teamMembers = [...existingMembers].sort((a, b) => a.createdAt - b.createdAt);
      if (teamMembers.length === 0) {
        teamMembers = createDefaultTeamRoster();
        await db.teamMembers.bulkPut(teamMembers);
      }
      const resolvedActiveMemberId =
        teamMembers.find((m) => m.id === activeMemberMeta?.value)?.id ?? teamMembers[0]?.id ?? null;
      if (resolvedActiveMemberId) {
        await db.meta.put({ key: META_ACTIVE_MEMBER, value: resolvedActiveMemberId });
      }
      const resolvedCopilotSettings = parseCopilotSettings(copilotSettingsMeta?.value);
      const resolvedCloudSyncConfig = parseCloudSyncConfig(cloudSyncConfigMeta?.value);
      const resolvedLastSyncedAt =
        lastSyncedMeta?.value && Number.isFinite(Number(lastSyncedMeta.value))
          ? Number(lastSyncedMeta.value)
          : null;

      const resolvedLanguage =
        langMeta?.value === 'en' || langMeta?.value === 'vi' ? langMeta.value : get().language;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(LANGUAGE_STORAGE_KEY, resolvedLanguage);
      }

      const resolvedTab =
        tabMeta?.value && isWorkspaceTab(tabMeta.value) ? tabMeta.value : 'planner';
      const resolvedDate = dateMeta?.value || getTodayDateString();
      const resolvedPlannerView =
        plannerViewMeta?.value && isPlannerViewMode(plannerViewMeta.value)
          ? plannerViewMeta.value
          : 'day';

      if (personas.length === 0) {
        set({
          personas: [],
          activePersonaId: null,
          vaultItems: [],
          activities: [],
          storyArcs: [],
          continuityEntries: [],
          routineTemplates: [],
          copilotRuns: [],
          teamMembers,
          activeMemberId: resolvedActiveMemberId,
          copilotSettings: resolvedCopilotSettings,
          cloudSyncConfig: resolvedCloudSyncConfig,
          lastSyncedAt: resolvedLastSyncedAt,
          activeActivityId: null,
          selectedShotId: null,
          language: resolvedLanguage,
          activeTab: resolvedTab,
          selectedDate: resolvedDate,
          plannerViewMode: resolvedPlannerView,
          isHydrated: true,
          isLoading: false,
        });
        return;
      }

      const chosen = personas.find((p) => p.id === activeMeta?.value) ?? personas[0];
      const workspaceData = await loadPersonaWorkspaceData(chosen.id);
      const firstActivity = workspaceData.activities[workspaceData.activities.length - 1] ?? null;

      await db.meta.put({ key: META_ACTIVE_PERSONA, value: chosen.id });

      set({
        personas,
        activePersonaId: chosen.id,
        ...workspaceData,
        teamMembers,
        activeMemberId: resolvedActiveMemberId,
        copilotSettings: resolvedCopilotSettings,
        cloudSyncConfig: resolvedCloudSyncConfig,
        lastSyncedAt: resolvedLastSyncedAt,
        activeActivityId: firstActivity?.id ?? null,
        selectedShotId: firstActivity?.shots[0]?.id ?? null,
        language: resolvedLanguage,
        activeTab: resolvedTab,
        selectedDate: resolvedDate,
        plannerViewMode: resolvedPlannerView,
        isHydrated: true,
        isLoading: false,
      });
    } catch (err) {
      console.error('[PersonaOS] Failed to hydrate from IndexedDB:', err);
      set({ isHydrated: true, isLoading: false });
      get().addToast(getTranslations(get().language).toast.loadFailed, 'error');
    }
  },

  setActivePersona: async (personaId) => {
    const target = get().personas.find((p) => p.id === personaId);
    if (!target || personaId === get().activePersonaId) return;

    set({ isLoading: true });
    try {
      const workspaceData = await loadPersonaWorkspaceData(personaId);
      const latestActivity =
        workspaceData.activities[workspaceData.activities.length - 1] ?? null;
      await db.meta.put({ key: META_ACTIVE_PERSONA, value: personaId });

      set({
        activePersonaId: personaId,
        ...workspaceData,
        activeActivityId: latestActivity?.id ?? null,
        selectedShotId: latestActivity?.shots[0]?.id ?? null,
        isLoading: false,
      });

      get().addToast(
        getTranslations(get().language).toast.switchedPersona(target.name),
        'info',
      );
    } catch {
      set({ isLoading: false });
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
      storyArcs: [],
      continuityEntries: [],
      routineTemplates: [],
      copilotRuns: [],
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
      db.storyArcs.where('personaId').equals(personaId).delete(),
      db.continuityEntries.where('personaId').equals(personaId).delete(),
      db.routineTemplates.where('personaId').equals(personaId).delete(),
      db.copilotRuns.where('personaId').equals(personaId).delete(),
      disconnectLocalMediaFolder(personaId),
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
        storyArcs: [],
        continuityEntries: [],
        routineTemplates: [],
        copilotRuns: [],
        activeActivityId: null,
        selectedShotId: null,
      });
    } else {
      const next = remaining[0];
      const workspaceData = await loadPersonaWorkspaceData(next.id);
      await db.meta.put({ key: META_ACTIVE_PERSONA, value: next.id });
      const firstAct = workspaceData.activities[workspaceData.activities.length - 1] ?? null;
      set({
        personas: remaining,
        activePersonaId: next.id,
        ...workspaceData,
        activeActivityId: firstAct?.id ?? null,
        selectedShotId: firstAct?.shots[0]?.id ?? null,
      });
    }

    get().addToast(getTranslations(get().language).toast.deletedPersona(target.name), 'info');
  },

  loadSamplePersona: async () => {
    set({ isLoading: true });
    try {
      const { buildSamplePersonaBundle } = await import('../../db/samplePersona');
      const bundle = await buildSamplePersonaBundle();
      await db.transaction(
        'rw',
        [
          db.personas,
          db.vaultItems,
          db.activities,
          db.storyArcs,
          db.continuityEntries,
          db.routineTemplates,
          db.media,
          db.meta,
        ],
        async () => {
          await db.personas.put(bundle.persona);
          if (bundle.vaultItems.length > 0) await db.vaultItems.bulkPut(bundle.vaultItems);
          if (bundle.activities.length > 0) await db.activities.bulkPut(bundle.activities);
          if (bundle.storyArcs.length > 0) await db.storyArcs.bulkPut(bundle.storyArcs);
          if (bundle.continuityEntries.length > 0) {
            await db.continuityEntries.bulkPut(bundle.continuityEntries);
          }
          if (bundle.routineTemplates.length > 0) {
            await db.routineTemplates.bulkPut(bundle.routineTemplates);
          }
          if (bundle.mediaRecords.length > 0) await db.media.bulkPut(bundle.mediaRecords);
          await db.meta.put({ key: META_ACTIVE_PERSONA, value: bundle.persona.id });
          await db.meta.put({ key: META_ACTIVE_TAB, value: 'planner' });
        },
      );

      const sortedActivities = sortActivitiesChronologically(bundle.activities);
      const todayActivity = sortedActivities[1] ?? sortedActivities[0] ?? null;

      set((state) => ({
        personas: [bundle.persona, ...state.personas],
        activePersonaId: bundle.persona.id,
        vaultItems: bundle.vaultItems,
        activities: sortedActivities,
        storyArcs: bundle.storyArcs,
        continuityEntries: bundle.continuityEntries,
        routineTemplates: bundle.routineTemplates,
        copilotRuns: [],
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

  importPersonaPayload: async (persona, vaultItems, activities, mediaRecords, v2Extras) => {
    const storyArcs = v2Extras?.storyArcs ?? [];
    const continuityEntries = v2Extras?.continuityEntries ?? [];
    const routineTemplates = v2Extras?.routineTemplates ?? [];
    const importedMembers = v2Extras?.teamMembers ?? [];

    await db.transaction(
      'rw',
      [
        db.personas,
        db.vaultItems,
        db.activities,
        db.storyArcs,
        db.continuityEntries,
        db.routineTemplates,
        db.teamMembers,
        db.media,
        db.meta,
      ],
      async () => {
        await db.personas.put(persona);
        if (vaultItems.length > 0) await db.vaultItems.bulkPut(vaultItems);
        if (activities.length > 0) await db.activities.bulkPut(activities);
        if (storyArcs.length > 0) await db.storyArcs.bulkPut(storyArcs);
        if (continuityEntries.length > 0) await db.continuityEntries.bulkPut(continuityEntries);
        if (routineTemplates.length > 0) await db.routineTemplates.bulkPut(routineTemplates);
        if (importedMembers.length > 0) {
          const existingIds = new Set(get().teamMembers.map((m) => m.id));
          const newMembers = importedMembers.filter((m) => !existingIds.has(m.id));
          if (newMembers.length > 0) await db.teamMembers.bulkPut(newMembers);
        }
        if (mediaRecords.length > 0) await db.media.bulkPut(mediaRecords);
        await db.meta.put({ key: META_ACTIVE_PERSONA, value: persona.id });
      },
    );

    const allTeamMembers = (await db.teamMembers.toArray()).sort(
      (a, b) => a.createdAt - b.createdAt,
    );
    const sortedActivities = sortActivitiesChronologically(activities);
    const latestActivity = sortedActivities[sortedActivities.length - 1] ?? null;

    set((state) => ({
      personas: [persona, ...state.personas],
      activePersonaId: persona.id,
      vaultItems,
      activities: sortedActivities,
      storyArcs,
      continuityEntries,
      routineTemplates,
      copilotRuns: [],
      teamMembers: allTeamMembers,
      activeActivityId: latestActivity?.id ?? null,
      selectedShotId: latestActivity?.shots[0]?.id ?? null,
      selectedDate: latestActivity?.date ?? getTodayDateString(),
    }));

    get().addToast(getTranslations(get().language).toast.importedPersona(persona.name), 'success');
  },
});
