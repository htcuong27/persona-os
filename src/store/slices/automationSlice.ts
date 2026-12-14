import { db } from '../../db/database';
import { getTranslations } from '../../i18n/translations';
import type {
  AutomationJob,
  AutomationJobKind,
  PersonaAutomationConfig,
} from '../../types/models';
import {
  createDefaultAutomationConfig,
  createDefaultAutomationSecrets,
  createDefaultWebhookBridge,
} from '../../utils/automation/defaults';
import { META_AUTOMATION_SECRETS } from '../helpers';
import type { AutomationSlice, SliceCreator } from '../types';
import { pollLocalFolderWatcher } from './automation/folderWatcher';
import {
  runAutoPlanHorizon,
  runAutopilotCycle,
} from './automation/autopilotRunner';
import {
  approveAllGates,
  resolveApprovalGate,
  runAutoDescribeVaultImage,
  runPersonaGenesis,
} from './automation/genesisAndGates';
import { executeSingleJob } from './automation/jobExecutor';
import {
  abortActiveAutomation,
  createAutomationHelpers,
  createTrackedController,
  jobControllers,
  releaseTrackedController,
} from './automation/runtime';
import {
  dispatchChannelPublish,
  syncInboundWebhookEvents,
  testWebhookBridge,
} from './automation/webhookHandlers';

export { abortActiveAutomation };

export const createAutomationSlice: SliceCreator<AutomationSlice> = (set, get) => {
  const ctx = createAutomationHelpers(set, get);
  const { appendLog, enqueueJobRecord, updateJobRecord } = ctx;

  return {
    automationConfig: null,
    automationJobs: [],
    approvalGates: [],
    automationRules: [],
    webhookBridge: null,
    automationSecrets: createDefaultAutomationSecrets(),
    automationLogs: [],
    isAutomationRunning: false,
    isGenesisGenerating: false,
    lastAutopilotCycleAt: null,
    lastAutopilotSummary: null,

    updateAutomationConfig: async (patch) => {
      const personaId = get().activePersonaId;
      if (!personaId) return;
      const current = get().automationConfig ?? createDefaultAutomationConfig(personaId);
      const updated: PersonaAutomationConfig = {
        ...current,
        ...patch,
        personaId,
        updatedAt: Date.now(),
      };
      await db.automationConfigs.put(updated);
      if (get().activePersonaId === personaId) {
        set({ automationConfig: updated });
      }
    },

    toggleAutonomyPause: async () => {
      const current = get().automationConfig;
      if (!current) return;
      const nextEnabled = !current.enabled;
      if (!nextEnabled) {
        abortActiveAutomation();
      }
      await get().updateAutomationConfig({ enabled: nextEnabled });
      await appendLog(
        current.personaId,
        'system',
        nextEnabled ? 'info' : 'warning',
        nextEnabled ? 'Autopilot Resumed' : 'Emergency Pause Activated',
        nextEnabled
          ? 'Autonomous Engine is active.'
          : 'All background automation and render jobs paused.',
      );
      const toasts = getTranslations(get().language).automation.toasts;
      get().addToast(
        nextEnabled ? toasts.autopilotResumed : toasts.autopilotPaused,
        nextEnabled ? 'success' : 'info',
      );
    },

    updateWebhookBridge: async (patch) => {
      const personaId = get().activePersonaId;
      if (!personaId) return;
      const current = get().webhookBridge ?? createDefaultWebhookBridge(personaId);
      const updated = {
        ...current,
        ...patch,
        personaId,
        updatedAt: Date.now(),
      };
      await db.webhookBridges.put(updated);
      if (get().activePersonaId === personaId) {
        set({ webhookBridge: updated });
      }
    },

    updateAutomationSecrets: async (patch) => {
      const updated = {
        ...get().automationSecrets,
        ...patch,
      };
      await db.meta.put({
        key: META_AUTOMATION_SECRETS,
        value: JSON.stringify(updated),
      });
      set({ automationSecrets: updated });
    },

    toggleAutomationRule: async (ruleId, enabled) => {
      const rule = get().automationRules.find((r) => r.id === ruleId);
      if (!rule) return;
      const updated = { ...rule, enabled, updatedAt: Date.now() };
      await db.automationRules.put(updated);
      if (get().activePersonaId === rule.personaId) {
        set((state) => ({
          automationRules: state.automationRules.map((r) => (r.id === ruleId ? updated : r)),
        }));
      }
    },

    runAutoPlanHorizonNow: (options) => runAutoPlanHorizon(ctx, options),

    pollLocalFolderWatcherNow: (options) => pollLocalFolderWatcher(ctx, options),

    syncInboundWebhookEventsNow: (options) => syncInboundWebhookEvents(ctx, options),

    runAutopilotCycleNow: (options) => runAutopilotCycle(ctx, options),

    createPersonaFromGenesis: (conceptPrompt, autoRunInitialCycle = true) =>
      runPersonaGenesis(ctx, conceptPrompt, autoRunInitialCycle),

    autoDescribeVaultImage: (file, hintType) => runAutoDescribeVaultImage(ctx, file, hintType),

    enqueueShotRender: async (activityId, shotId, mode) => {
      const personaId = get().activePersonaId;
      const activity = get().activities.find((a) => a.id === activityId);
      const shot = activity?.shots.find((s) => s.id === shotId);
      if (!personaId || !activity || !shot) return;

      const kind: AutomationJobKind = mode === 'video' ? 'render-shot-video' : 'render-shot-image';
      const job = await enqueueJobRecord({
        personaId,
        kind,
        title: `Render ${mode === 'video' ? 'Video' : 'Keyframe'}: ${activity.title} · Shot ${shot.order + 1}`,
        priority: 95,
        activityId,
        shotId,
      });

      const controller = createTrackedController(job.id);
      try {
        const result = await executeSingleJob(ctx, job, controller.signal);
        if (!controller.signal.aborted && get().activePersonaId === personaId) {
          const tr = getTranslations(get().language).automation;
          if (result.waiting) {
            get().addToast(tr.jobStatuses[get().automationJobs.find((j) => j.id === job.id)?.status ?? 'queued'], 'info');
          } else if (result.ok) {
            get().addToast(
              tr.toasts.renderShotSaved(shot.order + 1, result.summary ?? 'Done'),
              'success',
            );
          } else {
            get().addToast(tr.toasts.renderShotFailed(result.error ?? 'Render error'), 'error', {
              label: tr.actions.openAiKeys,
              onClick: () => get().openSettingsModal('ai-keys'),
            });
          }
        }
      } finally {
        releaseTrackedController(controller, job.id);
      }
    },

    enqueueActivityRender: async (activityId, mode) => {
      if (get().isAutomationRunning) return;
      const personaId = get().activePersonaId;
      const activity = get().activities.find((a) => a.id === activityId);
      if (!personaId || !activity || activity.shots.length === 0) return;

      const kind: AutomationJobKind = mode === 'video' ? 'render-shot-video' : 'render-shot-image';
      const jobs: AutomationJob[] = [];
      for (const shot of activity.shots) {
        const job = await enqueueJobRecord({
          personaId,
          kind,
          title: `Batch Render ${mode === 'video' ? 'Video' : 'Keyframe'}: ${activity.title} · Shot ${shot.order + 1}`,
          priority: 90,
          activityId,
          shotId: shot.id,
        });
        jobs.push(job);
      }

      const tr = getTranslations(get().language).automation;
      get().addToast(tr.toasts.queuedBatchRender(jobs.length, activity.title), 'info');
      set({ isAutomationRunning: true });
      const controller = createTrackedController();
      let waiting = false;
      let failedCount = 0;
      let firstError = '';
      try {
        for (const job of jobs) {
          if (controller.signal.aborted || get().activePersonaId !== personaId) break;
          const res = await executeSingleJob(ctx, job, controller.signal);
          if (res.waiting) waiting = true;
          if (!res.ok) {
            failedCount += 1;
            if (!firstError && res.error) firstError = res.error;
          }
        }
        if (!controller.signal.aborted && get().activePersonaId === personaId) {
          if (failedCount > 0) {
            get().addToast(
              tr.toasts.batchRenderPartialFailed(failedCount, jobs.length, firstError || 'Error'),
              'error',
              {
                label: tr.actions.openQueue,
                onClick: () => {
                  get().setAutomationSubTab('queue');
                  void get().setActiveTab('automation');
                },
              },
            );
          } else if (!waiting) {
            get().addToast(tr.toasts.finishedBatchRender(jobs.length), 'success');
          }
        }
      } finally {
        releaseTrackedController(controller);
        set({ isAutomationRunning: false });
      }
    },

    autoAdaptActivityChannels: async (activityId) => {
      const personaId = get().activePersonaId;
      const activity = get().activities.find((a) => a.id === activityId);
      if (!personaId || !activity) return;

      const job = await enqueueJobRecord({
        personaId,
        kind: 'adapt-channel-packs',
        title: `Adapt 4 Channels: ${activity.title}`,
        priority: 92,
        activityId,
      });
      const controller = createTrackedController(job.id);
      try {
        const result = await executeSingleJob(ctx, job, controller.signal);
        if (!controller.signal.aborted && get().activePersonaId === personaId) {
          const tr = getTranslations(get().language).automation;
          if (result.ok) {
            get().addToast(tr.toasts.adaptedChannels, 'success', {
              label: tr.actions.openPublishing,
              onClick: () => void get().setActiveTab('publishing'),
            });
          } else {
            get().addToast(tr.toasts.adaptChannelsFailed(result.error ?? 'Error'), 'error', {
              label: tr.actions.openAiKeys,
              onClick: () => get().openSettingsModal('ai-keys'),
            });
          }
        }
      } finally {
        releaseTrackedController(controller, job.id);
      }
    },

    dispatchChannelNow: (activityId, platform, retryUnknown) => dispatchChannelPublish(ctx, activityId, platform, retryUnknown),

    testWebhookBridgeNow: () => testWebhookBridge(ctx),

    approveGateItem: (gateId) => resolveApprovalGate(ctx, gateId, 'approved'),

    rejectGateItem: (gateId) => resolveApprovalGate(ctx, gateId, 'rejected'),

    approveAllPendingGates: (kind) => approveAllGates(ctx, kind),

    retryAutomationJob: async (jobId) => {
      const job = get().automationJobs.find((j) => j.id === jobId);
      if (!job) return;
      await updateJobRecord(jobId, { status: 'queued', errorMessage: undefined });
      const fresh = get().automationJobs.find((j) => j.id === jobId);
      if (fresh) {
        const controller = createTrackedController(fresh.id);
        try {
          await executeSingleJob(ctx, fresh, controller.signal);
        } finally {
          releaseTrackedController(controller, fresh.id);
        }
      }
    },

    cancelAutomationJob: async (jobId) => {
      jobControllers.get(jobId)?.abort();
      await updateJobRecord(jobId, { status: 'cancelled', completedAt: Date.now() });
    },

    clearCompletedAutomationJobs: async () => {
      const personaId = get().activePersonaId;
      if (!personaId) return;
      const toDelete = get()
        .automationJobs.filter(
          (j) =>
            j.personaId === personaId &&
            (j.status === 'succeeded' || j.status === 'cancelled' || j.status === 'failed'),
        )
        .map((j) => j.id);
      if (toDelete.length === 0) return;
      await db.automationJobs.bulkDelete(toDelete);
      const delSet = new Set(toDelete);
      if (get().activePersonaId === personaId) {
        set((state) => ({
          automationJobs: state.automationJobs.filter((j) => !delSet.has(j.id)),
        }));
      }
    },

    clearAutomationLogs: async () => {
      const personaId = get().activePersonaId;
      if (!personaId) return;
      await db.automationLogs.where('personaId').equals(personaId).delete();
      if (get().activePersonaId === personaId) {
        set({ automationLogs: [] });
      }
    },
  };
};
