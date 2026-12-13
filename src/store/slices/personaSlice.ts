import {
  DEFAULT_IMAGE_COMPILER,
  DEFAULT_VIDEO_COMPILER,
} from '../../constants/persona';
import { db } from '../../db/database';
import { disconnectLocalMediaFolder } from '../../db/localFolderService';
import { deleteMediaIfUnreferenced, deletePersonaMedia } from '../../db/mediaService';
import { getTranslations } from '../../i18n/translations';
import type { Persona } from '../../types/models';
import { switchCopilotProvider } from '../../utils/copilot/settings';
import { parseRuntimeHealthPayload } from '../../utils/automation/runtimeDiagnostics';
import { getTodayDateString } from '../../utils/format';
import { createId } from '../../utils/id';
import {
  LANGUAGE_STORAGE_KEY,
  META_ACTIVE_MEMBER,
  META_ACTIVE_PERSONA,
  META_ACTIVE_TAB,
  META_AUTOMATION_SECRETS,
  META_CLOUD_SYNC_CONFIG,
  META_COPILOT_SETTINGS,
  META_LANGUAGE,
  META_LAST_SYNCED_AT,
  META_PLANNER_VIEW,
  META_SELECTED_DATE,
  META_TEAM_MODE,
  isPlannerViewMode,
  isWorkspaceTab,
} from '../helpers';
import type { PersonaSlice, SliceCreator } from '../types';
import {
  createDefaultAutomationConfig,
  createDefaultAutomationRules,
  createDefaultWebhookBridge,
} from '../../utils/automation/defaults';
import { clearSeenFolderFingerprints } from '../../utils/automation/folderWatcherService';
import { abortActiveAutomation } from './automationSlice';
import {
  createDefaultTeamRoster,
  loadPersonaWorkspaceData,
  parseAutomationSecrets,
  parseCloudSyncConfig,
  parseCopilotSettings,
} from './persona/hydrateHelpers';
import { createPersonaImportSamplePart } from './persona/importSampleActions';

export const createPersonaSlice: SliceCreator<PersonaSlice> = (set, get, store) => ({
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
        automationSecretsMeta,
        teamModeMeta,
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
        db.meta.get(META_AUTOMATION_SECRETS),
        db.meta.get(META_TEAM_MODE),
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
      let resolvedCopilotSettings = parseCopilotSettings(copilotSettingsMeta?.value);
      if (!copilotSettingsMeta && get().authUser?.id === 'local-dev') {
        const health = await fetch('/api/health', { signal: AbortSignal.timeout(3000) })
          .then((res) => res.json()).then(parseRuntimeHealthPayload).catch(() => null);
        if (health?.qwen35 === 'available') {
          resolvedCopilotSettings = switchCopilotProvider(resolvedCopilotSettings, 'qwen35-local');
        }
      }
      const resolvedCloudSyncConfig = parseCloudSyncConfig(cloudSyncConfigMeta?.value);
      const resolvedAutomationSecrets = parseAutomationSecrets(automationSecretsMeta?.value);
      const resolvedLastSyncedAt =
        lastSyncedMeta?.value && Number.isFinite(Number(lastSyncedMeta.value))
          ? Number(lastSyncedMeta.value)
          : null;

      const resolvedLanguage =
        langMeta?.value === 'en' || langMeta?.value === 'vi' ? langMeta.value : get().language;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(LANGUAGE_STORAGE_KEY, resolvedLanguage);
      }

      const resolvedTeamMode = teamModeMeta?.value === 'true';
      const rawTab =
        tabMeta?.value && isWorkspaceTab(tabMeta.value) ? tabMeta.value : 'planner';
      const resolvedVaultSubTab = rawTab === 'memory' ? 'memory' : 'assets';
      const resolvedTab =
        rawTab === 'memory'
          ? 'vault'
          : rawTab === 'copilot' || (rawTab === 'team' && !resolvedTeamMode)
            ? 'planner'
            : rawTab;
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
          automationSecrets: resolvedAutomationSecrets,
          automationConfig: null,
          automationJobs: [],
          approvalGates: [],
          automationRules: [],
          webhookBridge: null,
          automationLogs: [],
          lastSyncedAt: resolvedLastSyncedAt,
          activeActivityId: null,
          selectedShotId: null,
          language: resolvedLanguage,
          activeTab: resolvedTab,
          vaultSubTab: resolvedVaultSubTab,
          teamModeEnabled: resolvedTeamMode,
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
        automationSecrets: resolvedAutomationSecrets,
        lastSyncedAt: resolvedLastSyncedAt,
        focusActivityId: null,
        focusOutput: false,
        activeActivityId: firstActivity?.id ?? null,
        selectedShotId: firstActivity?.shots[0]?.id ?? null,
        language: resolvedLanguage,
        activeTab: resolvedTab,
        vaultSubTab: resolvedVaultSubTab,
        teamModeEnabled: resolvedTeamMode,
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

    abortActiveAutomation();
    set({ isLoading: true, isAutomationRunning: false });
    try {
      const workspaceData = await loadPersonaWorkspaceData(personaId);
      const latestActivity =
        workspaceData.activities[workspaceData.activities.length - 1] ?? null;
      await db.meta.put({ key: META_ACTIVE_PERSONA, value: personaId });

      set({
        activePersonaId: personaId,
        ...workspaceData,
        focusActivityId: null,
        focusOutput: false,
        selectedDate: getTodayDateString(),
        plannerViewMode: 'day',
        activeTab: 'planner',
        studioSurface: 'storyboard',
        vaultSubTab: 'assets',
        copilotDrawerOpen: false,
        settingsModalOpen: false,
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

    abortActiveAutomation();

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

    const defaultConfig = createDefaultAutomationConfig(persona.id);
    const defaultRules = createDefaultAutomationRules(persona.id);
    const defaultWebhook = createDefaultWebhookBridge(persona.id);

    await Promise.all([
      db.personas.put(persona),
      db.automationConfigs.put(defaultConfig),
      db.automationRules.bulkPut(defaultRules),
      db.webhookBridges.put(defaultWebhook),
      db.meta.put({ key: META_ACTIVE_PERSONA, value: persona.id }),
      db.meta.put({ key: META_ACTIVE_TAB, value: 'vault' }),
    ]);

    set((state) => ({
      personas: [persona, ...state.personas],
      activePersonaId: persona.id,
      focusActivityId: null,
      focusOutput: false,
      vaultSubTab: 'assets',
      studioSurface: 'storyboard',
      vaultItems: [],
      activities: [],
      storyArcs: [],
      continuityEntries: [],
      routineTemplates: [],
      copilotRuns: [],
      automationConfig: defaultConfig,
      automationJobs: [],
      approvalGates: [],
      automationRules: defaultRules,
      webhookBridge: defaultWebhook,
      automationLogs: [],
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

    abortActiveAutomation();
    clearSeenFolderFingerprints(personaId);

    await Promise.all([
      db.personas.delete(personaId),
      db.vaultItems.where('personaId').equals(personaId).delete(),
      db.activities.where('personaId').equals(personaId).delete(),
      db.storyArcs.where('personaId').equals(personaId).delete(),
      db.continuityEntries.where('personaId').equals(personaId).delete(),
      db.routineTemplates.where('personaId').equals(personaId).delete(),
      db.copilotRuns.where('personaId').equals(personaId).delete(),
      db.automationConfigs.delete(personaId),
      db.automationJobs.where('personaId').equals(personaId).delete(),
      db.approvalGates.where('personaId').equals(personaId).delete(),
      db.automationRules.where('personaId').equals(personaId).delete(),
      db.webhookBridges.delete(personaId),
      db.automationLogs.where('personaId').equals(personaId).delete(),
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
        automationConfig: null,
        automationJobs: [],
        approvalGates: [],
        automationRules: [],
        webhookBridge: null,
        automationLogs: [],
        isAutomationRunning: false,
        lastAutopilotCycleAt: null,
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
        focusActivityId: null,
        focusOutput: false,
        activeActivityId: firstAct?.id ?? null,
        selectedShotId: firstAct?.shots[0]?.id ?? null,
      });
    }

    get().addToast(getTranslations(get().language).toast.deletedPersona(target.name), 'info');
  },

  ...createPersonaImportSamplePart(set, get, store),
});
