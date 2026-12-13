import { db } from '../../../db/database';
import { getTranslations } from '../../../i18n/translations';
import {
  createDefaultAutomationConfig,
  createDefaultAutomationRules,
  createDefaultWebhookBridge,
} from '../../../utils/automation/defaults';
import { getTodayDateString } from '../../../utils/format';
import {
  META_ACTIVE_PERSONA,
  META_ACTIVE_TAB,
  sortActivitiesChronologically,
} from '../../helpers';
import type { PersonaSlice, SliceCreator } from '../../types';
import { abortActiveAutomation } from '../automationSlice';

type PersonaImportSamplePart = Pick<
  PersonaSlice,
  'loadSamplePersona' | 'importPersonaPayload'
>;

export const createPersonaImportSamplePart: SliceCreator<PersonaImportSamplePart> = (
  set,
  get,
) => ({
  loadSamplePersona: async () => {
    abortActiveAutomation();
    set({ isLoading: true, isAutomationRunning: false });
    try {
      const { buildSamplePersonaBundle } = await import('../../../db/samplePersona');
      const bundle = await buildSamplePersonaBundle();
      const defaultConfig = createDefaultAutomationConfig(bundle.persona.id);
      const defaultRules = createDefaultAutomationRules(bundle.persona.id);
      const defaultWebhook = createDefaultWebhookBridge(bundle.persona.id);

      await db.transaction(
        'rw',
        [
          db.personas,
          db.vaultItems,
          db.activities,
          db.storyArcs,
          db.continuityEntries,
          db.routineTemplates,
          db.automationConfigs,
          db.automationRules,
          db.webhookBridges,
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
          await db.automationConfigs.put(defaultConfig);
          await db.automationRules.bulkPut(defaultRules);
          await db.webhookBridges.put(defaultWebhook);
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
        automationConfig: defaultConfig,
        automationJobs: [],
        approvalGates: [],
        automationRules: defaultRules,
        webhookBridge: defaultWebhook,
        automationLogs: [],
        isAutomationRunning: false,
        lastAutopilotCycleAt: null,
        focusActivityId: null,
        focusOutput: false,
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
    abortActiveAutomation();
    const storyArcs = v2Extras?.storyArcs ?? [];
    const continuityEntries = v2Extras?.continuityEntries ?? [];
    const routineTemplates = v2Extras?.routineTemplates ?? [];
    const importedMembers = v2Extras?.teamMembers ?? [];
    const automationConfig =
      v2Extras?.automationConfig ?? createDefaultAutomationConfig(persona.id);
    const automationRules =
      v2Extras?.automationRules && v2Extras.automationRules.length > 0
        ? v2Extras.automationRules
        : createDefaultAutomationRules(persona.id);
    const webhookBridge = v2Extras?.webhookBridge ?? createDefaultWebhookBridge(persona.id);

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
        db.automationConfigs,
        db.automationRules,
        db.webhookBridges,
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
        await db.automationConfigs.put(automationConfig);
        await db.automationRules.bulkPut(automationRules);
        await db.webhookBridges.put(webhookBridge);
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
      automationConfig,
      automationJobs: [],
      approvalGates: [],
      automationRules,
      webhookBridge,
      automationLogs: [],
      isAutomationRunning: false,
      lastAutopilotCycleAt: null,
      focusActivityId: null,
      focusOutput: false,
      activeTab: 'planner',
      activeActivityId: latestActivity?.id ?? null,
      selectedShotId: latestActivity?.shots[0]?.id ?? null,
      selectedDate: latestActivity?.date ?? getTodayDateString(),
    }));

    get().addToast(getTranslations(get().language).toast.importedPersona(persona.name), 'success');
  },
});
