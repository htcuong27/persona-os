import { DEFAULT_IMAGE_COMPILER, DEFAULT_VIDEO_COMPILER } from '../../constants/persona';
import { db } from '../../db/database';
import { deleteMediaIfUnreferenced } from '../../db/mediaService';
import { getTranslations } from '../../i18n/translations';
import type {
  Activity,
  ApprovalGateItem,
  AutomationJob,
  AutomationJobKind,
  AutomationLogLevel,
  AutomationRunLog,
  Persona,
  PersonaAutomationConfig,
  RoutineTemplate,
  SocialPlatform,
  StoryArc,
  VaultItem,
} from '../../types/models';
import {
  autoScriptActivityShots,
  planRollingHorizon,
} from '../../utils/automation/autopilotPlanner';
import { generateAdaptedChannelPacks } from '../../utils/automation/channelAdapterService';
import {
  createDefaultAutomationConfig,
  createDefaultAutomationRules,
  createDefaultAutomationSecrets,
  createDefaultWebhookBridge,
  getTodayDateKey,
} from '../../utils/automation/defaults';
import { computePerformanceFeedback } from '../../utils/automation/feedbackAnalyzer';
import { pollLocalFolderForNewTakes } from '../../utils/automation/folderWatcherService';
import { generatePersonaGenesisBlueprint } from '../../utils/automation/genesisService';
import { distillActivityContinuity } from '../../utils/automation/memoryDistiller';
import { evaluateActivityPipeline } from '../../utils/automation/pipelineRuleEngine';
import { executeShotRender } from '../../utils/automation/renderQueueService';
import { analyzeVaultImageWithVision } from '../../utils/automation/visionService';
import {
  ackInboundWebhookEvents,
  dispatchChannelWebhook,
  pullInboundWebhookEvents,
  scheduleCloudChannelWebhook,
  testOutboundWebhookPing,
} from '../../utils/automation/webhookBridgeService';
import { createId } from '../../utils/id';
import {
  META_ACTIVE_PERSONA,
  META_ACTIVE_TAB,
  META_AUTOMATION_SECRETS,
  getShotTakes,
  resolveEffectiveVaultItems,
  sortActivitiesChronologically,
} from '../helpers';
import { compileShotPrompt } from '../../utils/compilers';
import type { AutomationSlice, SliceCreator } from '../types';

const activeControllers = new Set<AbortController>();
const jobControllers = new Map<string, AbortController>();
let isPollingFolder = false;
let isPlanningHorizon = false;

export function abortActiveAutomation(): void {
  for (const controller of activeControllers) {
    controller.abort();
  }
  activeControllers.clear();
  for (const controller of jobControllers.values()) {
    controller.abort();
  }
  jobControllers.clear();
}

function createTrackedController(jobId?: string): AbortController {
  const controller = new AbortController();
  activeControllers.add(controller);
  if (jobId) {
    jobControllers.set(jobId, controller);
  }
  return controller;
}

function releaseTrackedController(controller: AbortController, jobId?: string): void {
  activeControllers.delete(controller);
  if (jobId && jobControllers.get(jobId) === controller) {
    jobControllers.delete(jobId);
  }
}

function createEmptyPublishingMap(): Activity['publishing'] {
  const empty = () => ({ status: 'pending' as const, hook: '', caption: '', hashtags: '' });
  return {
    tiktok: empty(),
    instagram: empty(),
    youtube: empty(),
    facebook: empty(),
  };
}

export const createAutomationSlice: SliceCreator<AutomationSlice> = (set, get) => {
  const appendLog = async (
    personaId: string,
    kind: AutomationRunLog['kind'],
    level: AutomationLogLevel,
    title: string,
    detail: string,
    jobId?: string,
  ): Promise<void> => {
    const entry: AutomationRunLog = {
      id: createId('alog'),
      personaId,
      jobId,
      kind,
      level,
      title,
      detail,
      createdAt: Date.now(),
    };
    await db.automationLogs.put(entry);

    const allForPersona = await db.automationLogs
      .where('personaId')
      .equals(personaId)
      .toArray();
    if (allForPersona.length > 120) {
      allForPersona.sort((a, b) => b.createdAt - a.createdAt);
      const excessIds = allForPersona.slice(120).map((item) => item.id);
      await db.automationLogs.bulkDelete(excessIds);
    }

    if (get().activePersonaId === personaId) {
      set((state) => ({
        automationLogs: [entry, ...state.automationLogs].slice(0, 120),
      }));
    }
  };

  const ensureQuotaReset = async (
    config: PersonaAutomationConfig,
  ): Promise<PersonaAutomationConfig> => {
    const today = getTodayDateKey();
    if (config.quotaDate === today) return config;
    const resetConfig: PersonaAutomationConfig = {
      ...config,
      quotaDate: today,
      generationsToday: 0,
      updatedAt: Date.now(),
    };
    await db.automationConfigs.put(resetConfig);
    if (get().activePersonaId === config.personaId) {
      set({ automationConfig: resetConfig });
    }
    return resetConfig;
  };

  const enqueueJobRecord = async (params: {
    personaId: string;
    kind: AutomationJobKind;
    title: string;
    priority: number;
    activityId?: string;
    shotId?: string;
    platform?: SocialPlatform;
    payload?: Record<string, unknown>;
  }): Promise<AutomationJob> => {
    const now = Date.now();
    const job: AutomationJob = {
      id: createId('ajob'),
      personaId: params.personaId,
      kind: params.kind,
      status: 'queued',
      priority: params.priority,
      activityId: params.activityId,
      shotId: params.shotId,
      platform: params.platform,
      title: params.title,
      payloadJson: JSON.stringify(params.payload ?? {}),
      attempts: 0,
      maxAttempts: 3,
      scheduledFor: now,
      createdAt: now,
      updatedAt: now,
    };
    await db.automationJobs.put(job);
    if (get().activePersonaId === params.personaId) {
      set((state) => ({
        automationJobs: [job, ...state.automationJobs],
      }));
    }
    return job;
  };

  const updateJobRecord = async (
    jobId: string,
    patch: Partial<AutomationJob>,
  ): Promise<void> => {
    const existing =
      get().automationJobs.find((j) => j.id === jobId) ?? (await db.automationJobs.get(jobId));
    if (!existing) return;
    if (existing.status === 'cancelled' && patch.status && patch.status !== 'cancelled') {
      return;
    }
    const updated: AutomationJob = {
      ...existing,
      ...patch,
      updatedAt: Date.now(),
    };
    await db.automationJobs.put(updated);
    if (get().activePersonaId === updated.personaId) {
      set((state) => ({
        automationJobs: state.automationJobs.map((j) => (j.id === jobId ? updated : j)),
      }));
    }
  };

  const executeSingleJob = async (job: AutomationJob, externalSignal: AbortSignal): Promise<void> => {
    if (externalSignal.aborted || get().activePersonaId !== job.personaId) return;

    const jobController = createTrackedController(job.id);
    const onExternalAbort = () => jobController.abort();
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    const signal = jobController.signal;

    const state = get();
    const persona = state.personas.find((p) => p.id === job.personaId);
    const config = state.automationConfig;
    if (!persona || !config || config.personaId !== job.personaId) {
      externalSignal.removeEventListener('abort', onExternalAbort);
      releaseTrackedController(jobController, job.id);
      return;
    }

    await updateJobRecord(job.id, {
      status: 'running',
      startedAt: Date.now(),
      attempts: job.attempts + 1,
      errorMessage: undefined,
    });

    try {
      const feedback = config.usePerformanceFeedback
        ? computePerformanceFeedback(state.activities, state.storyArcs, state.vaultItems)
        : {
            totalTrackedPosts: 0,
            topArcIds: [],
            topArcTitles: [],
            topVaultItemIds: [],
            topVaultItemNames: [],
            bestPlatform: null,
            bestTimeSlots: {},
            winningHooks: [],
            promptDirective: '',
          };

      if (job.kind === 'auto-script-shots' && job.activityId) {
        const activity = get().activities.find(
          (a) => a.id === job.activityId && a.personaId === persona.id,
        );
        if (!activity) throw new Error('Activity not found.');

        const scripted = await autoScriptActivityShots({
          activity,
          persona,
          vaultItems: get().vaultItems,
          storyArcs: get().storyArcs,
          continuityEntries: get().continuityEntries,
          activities: get().activities,
          feedback,
          copilotSettings: get().copilotSettings,
          language: get().language,
        });

        if (signal.aborted || get().activePersonaId !== persona.id) {
          throw new Error('Job aborted due to pause or persona switch.');
        }

        const updatedActivity: Activity = {
          ...activity,
          shots: scripted.shots,
          attachedVaultItemIds:
            activity.attachedVaultItemIds.length > 0
              ? activity.attachedVaultItemIds
              : scripted.suggestedVaultIds,
          continuityNote: scripted.continuityNote,
          productionStatus: activity.productionStatus === 'idea' ? 'storyboarding' : activity.productionStatus,
          updatedAt: Date.now(),
        };
        await db.activities.put(updatedActivity);
        if (get().activePersonaId === persona.id) {
          set((s) => ({
            activities: sortActivitiesChronologically(
              s.activities.map((a) => (a.id === updatedActivity.id ? updatedActivity : a)),
            ),
          }));
        }

        await updateJobRecord(job.id, {
          status: 'succeeded',
          completedAt: Date.now(),
          resultSummary: `Generated ${scripted.shots.length} shots`,
        });
        await appendLog(
          persona.id,
          job.kind,
          'success',
          job.title,
          `Auto-scripted ${scripted.shots.length} 9:16 shots for "${activity.title}".`,
          job.id,
        );
        return;
      }

      if (
        (job.kind === 'render-shot-image' || job.kind === 'render-shot-video') &&
        job.activityId &&
        job.shotId
      ) {
        const freshConfig = await ensureQuotaReset(config);
        if (freshConfig.generationsToday >= freshConfig.maxDailyGenerations) {
          throw new Error(
            `Daily generation quota reached (${freshConfig.generationsToday}/${freshConfig.maxDailyGenerations}).`,
          );
        }

        const activity = get().activities.find(
          (a) => a.id === job.activityId && a.personaId === persona.id,
        );
        const shot = activity?.shots.find((s) => s.id === job.shotId);
        if (!activity || !shot) throw new Error('Activity or Shot not found.');

        const mode = job.kind === 'render-shot-video' ? 'video' : 'image';
        const provider =
          mode === 'video' ? freshConfig.videoRenderProvider : freshConfig.imageRenderProvider;

        const rendered = await executeShotRender({
          persona,
          activity,
          shot,
          vaultItems: get().vaultItems,
          mode,
          provider,
          markAsFinal: freshConfig.autoMarkFirstTakeFinal,
          copilotSettings: get().copilotSettings,
          secrets: get().automationSecrets,
          webhookBridge: get().webhookBridge ?? undefined,
          jobId: job.id,
        });

        const cleanupOrphanedMedia = async () => {
          const ids = new Set<string>();
          if (rendered.keyframeMediaId) ids.add(rendered.keyframeMediaId);
          if (rendered.takeInput.resultThumbnailMediaId) {
            ids.add(rendered.takeInput.resultThumbnailMediaId);
          }
          for (const id of ids) {
            await deleteMediaIfUnreferenced(persona.id, id);
          }
        };

        if (signal.aborted || get().activePersonaId !== persona.id) {
          await cleanupOrphanedMedia();
          throw new Error('Job aborted due to pause or persona switch.');
        }

        if (rendered.skippedLocalWatch || rendered.awaitedCallback) {
          await updateJobRecord(job.id, {
            status: 'succeeded',
            completedAt: Date.now(),
            resultSummary: rendered.summary,
          });
          await appendLog(
            persona.id,
            job.kind,
            'info',
            job.title,
            rendered.summary,
            job.id,
          );
          return;
        }

        try {
          if (rendered.keyframeMediaId && !shot.keyframeImageId) {
            await get().updateShot(activity.id, shot.id, {
              keyframeImageId: rendered.keyframeMediaId,
            });
          }
          if (rendered.remoteKeyframeUrl) {
            await get().updateShot(activity.id, shot.id, {
              remoteKeyframeUrl: rendered.remoteKeyframeUrl,
            });
          }
          await get().saveTake(activity.id, shot.id, rendered.takeInput);
        } catch (saveErr) {
          await cleanupOrphanedMedia();
          throw saveErr;
        }

        const nextConfig: PersonaAutomationConfig = {
          ...freshConfig,
          generationsToday: freshConfig.generationsToday + 1,
          updatedAt: Date.now(),
        };
        await db.automationConfigs.put(nextConfig);
        if (get().activePersonaId === persona.id) {
          set({ automationConfig: nextConfig });
        }

        await updateJobRecord(job.id, {
          status: 'succeeded',
          completedAt: Date.now(),
          resultSummary: rendered.summary,
        });
        await appendLog(
          persona.id,
          job.kind,
          'success',
          job.title,
          `${rendered.summary} · Immutable ReferenceSnapshot frozen.`,
          job.id,
        );
        return;
      }

      if (job.kind === 'distill-continuity' && job.activityId) {
        if (signal.aborted || get().activePersonaId !== persona.id) {
          throw new Error('Job aborted due to pause or persona switch.');
        }
        const activity = get().activities.find(
          (a) => a.id === job.activityId && a.personaId === persona.id,
        );
        if (!activity) throw new Error('Activity not found.');

        const distilled = distillActivityContinuity(activity, persona, get().vaultItems);
        await get().updateContinuityNote(activity.id, distilled.continuityNote);

        const duplicateExists = get().continuityEntries.some(
          (e) => e.personaId === persona.id && e.date === activity.date && e.title === distilled.entryTitle,
        );
        if (!duplicateExists && get().activePersonaId === persona.id) {
          await get().addContinuityEntry({
            date: activity.date,
            storyArcId: activity.storyArcId,
            title: distilled.entryTitle,
            content: distilled.entryContent,
          });
        }

        await updateJobRecord(job.id, {
          status: 'succeeded',
          completedAt: Date.now(),
          resultSummary: 'Continuity memory distilled',
        });
        await appendLog(
          persona.id,
          job.kind,
          'success',
          job.title,
          `Distilled continuity note & memory milestone for "${activity.title}".`,
          job.id,
        );
        return;
      }

      if (job.kind === 'adapt-channel-packs' && job.activityId) {
        const activity = get().activities.find(
          (a) => a.id === job.activityId && a.personaId === persona.id,
        );
        if (!activity) throw new Error('Activity not found.');

        const storyArc = get().storyArcs.find((a) => a.id === activity.storyArcId);
        const adapted = await generateAdaptedChannelPacks({
          activity,
          persona,
          storyArc,
          vaultItems: get().vaultItems,
          preferredTimes: config.preferredPublishTimes,
          feedback,
          copilotSettings: get().copilotSettings,
          language: get().language,
        });

        if (signal.aborted || get().activePersonaId !== persona.id) {
          throw new Error('Job aborted due to pause or persona switch.');
        }

        const platforms: SocialPlatform[] = ['tiktok', 'instagram', 'youtube', 'facebook'];
        for (const platform of platforms) {
          const current = get().activities.find(a => a.id === activity.id)?.publishing[platform];
          if (!current) continue;
          const generated = adapted.packs[platform];
          await get().updateChannelPublish(activity.id, platform, {
            hook: current.hook || generated.hook,
            caption: current.caption || generated.caption,
            hashtags: current.hashtags || generated.hashtags,
          });
        }

        await updateJobRecord(job.id, {
          status: 'succeeded',
          completedAt: Date.now(),
          resultSummary: adapted.usedFallback
            ? '4 channel packs adapted (local)'
            : '4 channel packs adapted (AI)',
        });
        await appendLog(
          persona.id,
          job.kind,
          'success',
          job.title,
          `Generated 4 platform-native Content Packs for "${activity.title}".`,
          job.id,
        );
        return;
      }

      if (job.kind === 'dispatch-publish-webhook' && job.activityId && job.platform) {
        const activity = get().activities.find(
          (a) => a.id === job.activityId && a.personaId === persona.id,
        );
        const bridge = get().webhookBridge;
        if (!activity || !bridge || bridge.personaId !== persona.id) {
          throw new Error('Activity or Webhook Bridge missing.');
        }

        const result = await dispatchChannelWebhook({
          persona,
          activity,
          platform: job.platform,
          webhookBridge: bridge,
          secrets: get().automationSecrets,
        });

        if (!result.ok) {
          throw new Error(result.message);
        }

        if (signal.aborted || get().activePersonaId !== persona.id) {
          throw new Error('Job aborted due to pause or persona switch.');
        }

        await get().updateChannelPublish(activity.id, job.platform, { status: 'scheduled' });
        await updateJobRecord(job.id, {
          status: 'succeeded',
          completedAt: Date.now(),
          resultSummary: result.message,
        });
        await appendLog(
          persona.id,
          job.kind,
          'success',
          job.title,
          result.message,
          job.id,
        );
        return;
      }

      await updateJobRecord(job.id, {
        status: 'succeeded',
        completedAt: Date.now(),
        resultSummary: 'Completed',
      });
    } catch (err) {
      const latest = await db.automationJobs.get(job.id);
      if (latest?.status === 'cancelled') {
        return;
      }
      const message = err instanceof Error ? err.message : 'Automation job failed.';
      await updateJobRecord(job.id, {
        status: signal.aborted ? 'cancelled' : 'failed',
        errorMessage: signal.aborted ? undefined : message,
        completedAt: Date.now(),
      });
      await appendLog(
        persona.id,
        job.kind,
        signal.aborted ? 'warning' : 'error',
        job.title,
        message,
        job.id,
      );
    } finally {
      externalSignal.removeEventListener('abort', onExternalAbort);
      releaseTrackedController(jobController, job.id);
    }
  };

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

    runAutoPlanHorizonNow: async (options) => {
      if (isPlanningHorizon) return 0;
      const state = get();
      const persona = state.personas.find((p) => p.id === state.activePersonaId);
      const config = state.automationConfig;
      if (!persona || !config) return 0;

      isPlanningHorizon = true;
      try {
        const feedback = config.usePerformanceFeedback
          ? computePerformanceFeedback(state.activities, state.storyArcs, state.vaultItems)
          : {
              totalTrackedPosts: 0,
              topArcIds: [],
              topArcTitles: [],
              topVaultItemIds: [],
              topVaultItemNames: [],
              bestPlatform: null,
              bestTimeSlots: {},
              winningHooks: [],
              promptDirective: '',
            };

        const plan = await planRollingHorizon({
          persona,
          lookaheadDays: config.lookaheadDays,
          autoApplyRoutines: config.autoApplyRoutines,
          existingActivities: state.activities,
          routineTemplates: state.routineTemplates,
          storyArcs: state.storyArcs,
          continuityEntries: state.continuityEntries,
          vaultItems: state.vaultItems,
          feedback,
          copilotSettings: state.copilotSettings,
          language: state.language,
        });

        if (get().activePersonaId !== persona.id) return 0;

        let createdCount = 0;
        const now = Date.now();
        const newActivities: Activity[] = [];

        for (const r of plan.routineActivitiesToCreate) {
          newActivities.push({
            id: createId('act'),
            personaId: persona.id,
            date: r.date,
            timeSlot: r.timeSlot,
            title: r.title,
            summary: r.summary,
            storyArcId: r.storyArcId,
            routineTemplateId: r.routineTemplateId,
            workflowStage: 'script',
            productionStatus: 'idea',
            aspectRatio: r.aspectRatio,
            attachedVaultItemIds: r.attachedVaultItemIds,
            continuityNote: '',
            shots: [],
            publishing: createEmptyPublishingMap(),
            createdAt: now + createdCount,
            updatedAt: now + createdCount,
          });
          createdCount += 1;
        }

        for (const ai of plan.aiActivitiesToCreate) {
          const pub = createEmptyPublishingMap();
          const platforms: SocialPlatform[] = ['tiktok', 'instagram', 'youtube', 'facebook'];
          for (const p of platforms) {
            pub[p] = {
              status: 'pending',
              hook: ai.hook,
              caption: ai.caption,
              hashtags: ai.hashtags,
            };
          }

          newActivities.push({
            id: createId('act'),
            personaId: persona.id,
            date: ai.date,
            timeSlot: ai.timeSlot,
            title: ai.title,
            summary: ai.summary,
            storyArcId: ai.storyArcId,
            workflowStage: 'script',
            productionStatus: ai.shots.length > 0 ? 'storyboarding' : 'idea',
            aspectRatio: '9:16',
            attachedVaultItemIds: ai.attachedVaultItemIds,
            continuityNote: ai.continuityNote,
            shots: ai.shots,
            publishing: pub,
            createdAt: now + createdCount,
            updatedAt: now + createdCount,
          });
          createdCount += 1;
        }

        if (newActivities.length > 0) {
          await db.activities.bulkPut(newActivities);
          if (get().activePersonaId === persona.id) {
            set((s) => ({
              activities: sortActivitiesChronologically([...s.activities, ...newActivities]),
            }));
          }
          await appendLog(
            persona.id,
            'auto-plan-horizon',
            'success',
            `Auto-Planned ${newActivities.length} upcoming episodes`,
            `Rolling ${config.lookaheadDays}-day horizon filled (${plan.routineActivitiesToCreate.length} routines + ${plan.aiActivitiesToCreate.length} AI episodes).`,
          );
        }

        if (!options?.silent) {
          const toasts = getTranslations(get().language).automation.toasts;
          get().addToast(
            createdCount > 0 ? toasts.autoPlanCreated(createdCount) : toasts.autoPlanUpToDate,
            createdCount > 0 ? 'success' : 'info',
          );
        }

        return createdCount;
      } finally {
        isPlanningHorizon = false;
      }
    },

    pollLocalFolderWatcherNow: async (options) => {
      if (isPollingFolder) return 0;
      const state = get();
      const persona = state.personas.find((p) => p.id === state.activePersonaId);
      const config = state.automationConfig;
      if (!persona || !config || !config.autoWatchLocalFolder) return 0;

      isPollingFolder = true;
      try {
        const matches = await pollLocalFolderForNewTakes({
          persona,
          activities: state.activities,
          vaultItems: state.vaultItems,
          markAsFinal: config.autoMarkFirstTakeFinal,
          userId: state.authUser?.id ?? 'local',
          interactive: options?.interactive ?? false,
        });

        let appliedCount = 0;
        for (const m of matches) {
          if (get().activePersonaId !== persona.id) {
            if (m.takeInput.resultThumbnailMediaId) {
              await deleteMediaIfUnreferenced(persona.id, m.takeInput.resultThumbnailMediaId);
            }
            continue;
          }
          await get().saveTake(m.activity.id, m.shot.id, m.takeInput);
          await appendLog(
            persona.id,
            m.entry.kind === 'video' ? 'render-shot-video' : 'render-shot-image',
            'success',
            `Auto-Ingested ${m.entry.name}`,
            `Matched to "${m.activity.title}" · Shot ${m.shot.order + 1} with immutable Snapshot.`,
          );
          appliedCount += 1;
        }

        if (appliedCount > 0) {
          get().addToast(
            getTranslations(get().language).automation.toasts.autoWatcherIngested(appliedCount),
            'success',
          );
        }

        return appliedCount;
      } catch {
        return 0;
      } finally {
        isPollingFolder = false;
      }
    },

    syncInboundWebhookEventsNow: async (options) => {
      const personaId = get().activePersonaId;
      if (!personaId) return 0;
      const events = await pullInboundWebhookEvents(personaId);
      if (events.length === 0) return 0;
      if (get().activePersonaId !== personaId) return 0;

      let applied = 0;
      const appliedEventIds: string[] = [];
      for (const evt of events) {
        if (get().activePersonaId !== personaId) break;

        // 1. Contract v1.0 Media Render Callbacks (GPT Image / Meta AI Video + R2)
        if (
          evt.eventType === 'render_image_completed' ||
          evt.eventType === 'render_video_completed' ||
          evt.eventType === 'render_image_failed' ||
          evt.eventType === 'render_video_failed'
        ) {
          const activity = get().activities.find(
            (a) => a.id === evt.activityId && a.personaId === personaId,
          );
          const shot = evt.shotId ? activity?.shots.find((s) => s.id === evt.shotId) : undefined;
          const persona = get().personas.find((p) => p.id === personaId);
          const mode = evt.renderMode ?? (evt.eventType.includes('video') ? 'video' : 'image');

          if (evt.renderStatus === 'failed' || evt.eventType.endsWith('_failed')) {
            await appendLog(
              personaId,
              mode === 'video' ? 'render-shot-video' : 'render-shot-image',
              'error',
              `Webhook ${mode} failed (${evt.jobId ?? evt.id})`,
              evt.errorMessage ?? 'Upstream webhook reported render failure.',
              evt.jobId,
            );
            appliedEventIds.push(evt.id);
            applied += 1;
            continue;
          }

          if (activity && shot && persona && evt.mediaUrl) {
            const existingTakes = getShotTakes(shot);
            const duplicateJob =
              evt.jobId && existingTakes.some((t) => t.webhookJobId === evt.jobId);
            if (!duplicateJob) {
              const target =
                mode === 'video' ? persona.defaultVideoCompiler : persona.defaultImageCompiler;
              const resolvedVaultItems = resolveEffectiveVaultItems(
                persona,
                activity,
                shot,
                get().vaultItems,
              );
              const compiled = compileShotPrompt(target, {
                personaName: persona.name,
                identity: persona.identity,
                shot,
                resolvedVaultItems,
                aspectRatio: activity.aspectRatio,
              });
              const promptText = shot.promptOverrides[target] ?? compiled.prompt;
              const negativePrompt = compiled.negativePrompt ?? shot.negativePrompt;

              if (mode === 'image') {
                await get().updateShot(activity.id, shot.id, {
                  remoteKeyframeUrl: evt.mediaUrl,
                });
              }

              await get().saveTake(activity.id, shot.id, {
                label: mode === 'video' ? 'Meta AI Video (R2)' : 'GPT Image (R2)',
                markAsFinal: mode === 'video' || existingTakes.length === 0,
                mode,
                target,
                promptText,
                negativePrompt,
                remoteMediaUrl: evt.mediaUrl,
                remoteThumbnailUrl: evt.thumbnailUrl,
                remoteMediaMimeType:
                  evt.mediaMimeType ?? (mode === 'video' ? 'video/mp4' : 'image/png'),
                webhookJobId: evt.jobId,
                notes: `${evt.renderProvider ?? (mode === 'video' ? 'meta-ai' : 'gpt')} · R2`,
              });

              await appendLog(
                personaId,
                mode === 'video' ? 'render-shot-video' : 'render-shot-image',
                'success',
                `Received ${mode} from ${evt.renderProvider ?? 'webhook'} (R2)`,
                `Saved ${evt.mediaUrl} to ${activity.title} · Shot #${shot.order + 1}`,
                evt.jobId,
              );
            }
            applied += 1;
          }
          appliedEventIds.push(evt.id);
          continue;
        }

        // 2. Social Publish Metrics / Status Callbacks
        if (!evt.platform) {
          appliedEventIds.push(evt.id);
          continue;
        }
        const activity = get().activities.find(
          (a) => a.id === evt.activityId && a.personaId === personaId,
        );
        if (!activity) continue;
        const existingEntry = activity.publishing[evt.platform];
        await get().updateChannelPublish(activity.id, evt.platform, {
          status: evt.status ?? existingEntry.status,
          postUrl: evt.postUrl ?? existingEntry.postUrl,
          performance: evt.performance
            ? { ...(existingEntry.performance ?? {}), ...evt.performance }
            : existingEntry.performance,
        });
        applied += 1;
        appliedEventIds.push(evt.id);
      }

      if (appliedEventIds.length > 0) {
        await ackInboundWebhookEvents(appliedEventIds);
      }

      if (applied > 0) {
        await appendLog(
          personaId,
          'dispatch-publish-webhook',
          'success',
          `Synced ${applied} Inbound Callback event(s)`,
          'Updated published status & real performance metrics from external webhook.',
        );
        if (!options?.silent) {
          get().addToast(
            getTranslations(get().language).automation.toasts.syncedCallbacks(applied),
            'success',
          );
        }
      }
      return applied;
    },

    runAutopilotCycleNow: async (options) => {
      if (get().isAutomationRunning) return;
      const personaId = get().activePersonaId;
      const config = get().automationConfig;
      if (!personaId || !config || !config.enabled) return;

      const controller = createTrackedController();
      const { signal } = controller;
      set({ isAutomationRunning: true });

      try {
        // 1. Pull inbound webhook events & poll local folder watcher (non-interactive)
        await get().syncInboundWebhookEventsNow({ silent: true });
        if (signal.aborted || get().activePersonaId !== personaId) return;
        await get().pollLocalFolderWatcherNow({ interactive: false });
        if (signal.aborted || get().activePersonaId !== personaId) return;

        // 2. Rolling horizon planner if rule is enabled
        const horizonRule = get().automationRules.find((r) => r.trigger === 'schedule_horizon_low');
        if (!horizonRule || horizonRule.enabled) {
          await get().runAutoPlanHorizonNow({ silent: true });
        }
        if (signal.aborted || get().activePersonaId !== personaId) return;

        // 3. Evaluate Pipeline Rule Engine for every active Activity
        const freshState = get();
        const bridge = freshState.webhookBridge;
        const hasWebhookUrl = Boolean(bridge?.outboundPublishUrl.trim());

        for (const activity of freshState.activities) {
          if (signal.aborted || get().activePersonaId !== personaId) break;
          if (activity.personaId !== personaId) continue;

          const hasPendingJob = (
            kind: AutomationJobKind,
            shotId?: string,
            platform?: SocialPlatform,
          ) => {
            const matching = get().automationJobs.filter(
              (j) =>
                j.personaId === personaId &&
                j.activityId === activity.id &&
                j.kind === kind &&
                (shotId ? j.shotId === shotId : true) &&
                (platform ? j.platform === platform : true),
            );
            const isActive = matching.some(
              (j) => j.status === 'queued' || j.status === 'running',
            );
            if (isActive) return true;
            const failedCount = matching.filter((j) => j.status === 'failed').length;
            return failedCount >= 3;
          };

          const hasContinuityEntry = freshState.continuityEntries.some(
            (e) =>
              e.personaId === personaId &&
              e.date === activity.date &&
              e.title === `Memory: ${activity.title}`,
          );

          const decision = evaluateActivityPipeline({
            activity,
            config: freshState.automationConfig ?? config,
            rules: freshState.automationRules,
            teamMembers: freshState.teamMembers,
            existingGates: get().approvalGates,
            hasPendingJob,
            hasContinuityEntryForActivity: hasContinuityEntry,
            webhookPublishUrlConfigured: hasWebhookUrl,
          });

          if (decision.nextProductionStatus && decision.nextProductionStatus !== activity.productionStatus) {
            await get().setProductionStatus(activity.id, decision.nextProductionStatus);
          }

          if (decision.handoffToStage) {
            const currentStage = activity.workflowStage ?? 'script';
            const nextAssignees = decision.autoAssignMemberId
              ? {
                  ...(activity.stageAssignees ?? {}),
                  [decision.handoffToStage]: decision.autoAssignMemberId,
                }
              : activity.stageAssignees;

            const autoLog = {
              id: createId('handoff'),
              fromStage: currentStage,
              toStage: decision.handoffToStage,
              actorName: 'Automation Engine',
              actorRole: 'admin' as const,
              note: 'Auto-advanced by Pipeline Rule Engine',
              createdAt: Date.now(),
            };

            await get().updateActivity(activity.id, {
              workflowStage: decision.handoffToStage,
              stageAssignees: nextAssignees,
              handoffLogs: [...(activity.handoffLogs ?? []), autoLog],
            });
          }

          if (decision.gateToCreate) {
            const gate: ApprovalGateItem = {
              id: createId('gate'),
              personaId,
              gateKind: decision.gateToCreate.gateKind,
              status: 'pending',
              activityId: activity.id,
              title: decision.gateToCreate.title,
              summary: decision.gateToCreate.summary,
              previewDataJson: JSON.stringify({
                shotCount: activity.shots.length,
                date: activity.date,
                timeSlot: activity.timeSlot,
              }),
              resumeJobKind: decision.gateToCreate.resumeJobKind,
              createdAt: Date.now(),
            };
            await db.approvalGates.put(gate);
            if (get().activePersonaId === personaId) {
              set((s) => ({ approvalGates: [gate, ...s.approvalGates] }));
            }
          }

          for (const jSpec of decision.jobsToEnqueue) {
            await enqueueJobRecord({
              personaId,
              kind: jSpec.kind,
              title: jSpec.title,
              priority: jSpec.priority,
              activityId: activity.id,
              shotId: jSpec.shotId,
              platform: jSpec.platform,
            });
          }
        }

        // 4. Process queued jobs sequentially (respecting AbortSignal & daily quota)
        const queuedJobs = get()
          .automationJobs.filter((j) => j.personaId === personaId && j.status === 'queued')
          .sort((a, b) => b.priority - a.priority || a.createdAt - b.createdAt);

        for (const job of queuedJobs) {
          if (signal.aborted || get().activePersonaId !== personaId) break;
          await executeSingleJob(job, signal);
        }

        if (get().activePersonaId === personaId) {
          set({ lastAutopilotCycleAt: Date.now() });
          if (!options?.silent) {
            get().addToast(
              getTranslations(get().language).automation.toasts.autopilotDone,
              'success',
            );
          }
        }
      } finally {
        releaseTrackedController(controller);
        set({ isAutomationRunning: false });
      }
    },

    createPersonaFromGenesis: async (conceptPrompt, autoRunInitialCycle = true) => {
      if (!conceptPrompt.trim()) return false;
      abortActiveAutomation();
      set({ isGenesisGenerating: true });
      try {
        const { blueprint, usedFallback } = await generatePersonaGenesisBlueprint(
          conceptPrompt,
          get().copilotSettings,
        );
        const now = Date.now();
        const personaId = createId('persona');

        const vaultItems: VaultItem[] = blueprint.starterVaultItems.map((item, idx) => ({
          id: createId('vault'),
          personaId,
          type: item.type,
          name: item.name,
          promptDescription: item.promptDescription,
          notes: item.notes,
          sheetTag: item.sheetTag,
          version: 1,
          createdAt: now + idx,
          updatedAt: now + idx,
        }));

        const defaultSheetIds = vaultItems
          .filter((v) => v.type === 'character-sheet')
          .map((v) => v.id);

        const persona: Persona = {
          id: personaId,
          name: blueprint.name,
          niche: blueprint.niche,
          bio: blueprint.bio,
          identity: { ...blueprint.identity },
          defaultCharacterSheetIds: defaultSheetIds,
          defaultImageCompiler: blueprint.defaultImageCompiler ?? DEFAULT_IMAGE_COMPILER,
          defaultVideoCompiler: blueprint.defaultVideoCompiler ?? DEFAULT_VIDEO_COMPILER,
          createdAt: now,
          updatedAt: now,
        };

        const storyArc: StoryArc = {
          id: createId('arc'),
          personaId,
          title: blueprint.starterStoryArc.title,
          description: blueprint.starterStoryArc.description,
          status: 'active',
          color: blueprint.starterStoryArc.color,
          startDate: getTodayDateKey(),
          createdAt: now,
          updatedAt: now,
        };

        const attachedStarterIds = vaultItems
          .filter((v) => v.type !== 'character-sheet')
          .slice(0, 3)
          .map((v) => v.id);

        const routines: RoutineTemplate[] = blueprint.starterRoutines.map((r, idx) => ({
          id: createId('routine'),
          personaId,
          title: r.title,
          summary: r.summary,
          timeSlot: r.timeSlot,
          weekdays: [...r.weekdays],
          aspectRatio: r.aspectRatio,
          storyArcId: storyArc.id,
          attachedVaultItemIds: attachedStarterIds,
          isActive: true,
          createdAt: now + idx,
          updatedAt: now + idx,
        }));

        const automationConfig = createDefaultAutomationConfig(personaId);
        const automationRules = createDefaultAutomationRules(personaId);
        const webhookBridge = createDefaultWebhookBridge(personaId);

        await Promise.all([
          db.personas.put(persona),
          db.vaultItems.bulkPut(vaultItems),
          db.storyArcs.put(storyArc),
          db.routineTemplates.bulkPut(routines),
          db.automationConfigs.put(automationConfig),
          db.automationRules.bulkPut(automationRules),
          db.webhookBridges.put(webhookBridge),
          db.meta.put({ key: META_ACTIVE_PERSONA, value: personaId }),
          db.meta.put({ key: META_ACTIVE_TAB, value: 'automation' }),
        ]);

        set((state) => ({
          personas: [persona, ...state.personas],
          activePersonaId: personaId,
          vaultItems,
          activities: [],
          storyArcs: [storyArc],
          continuityEntries: [],
          routineTemplates: routines,
          copilotRuns: [],
          automationConfig,
          automationJobs: [],
          approvalGates: [],
          automationRules,
          webhookBridge,
          automationLogs: [],
          activeActivityId: null,
          selectedShotId: null,
          activeTab: 'automation',
          isGenesisGenerating: false,
        }));

        await appendLog(
          personaId,
          'persona-genesis',
          'success',
          `1-Prompt Persona Genesis: ${persona.name}`,
          `Created Identity DNA, ${vaultItems.length} Vault assets, 1 Story Arc, and ${routines.length} Weekly Routines (${usedFallback ? 'Local Architect' : 'AI LLM'}).`,
        );
        get().addToast(
          getTranslations(get().language).automation.toasts.genesisCreated(persona.name),
          'success',
        );

        if (autoRunInitialCycle) {
          void get().runAutopilotCycleNow({ silent: true });
        }
        return true;
      } catch (err) {
        set({ isGenesisGenerating: false });
        get().addToast(
          err instanceof Error
            ? err.message
            : getTranslations(get().language).automation.toasts.genesisFailed,
          'error',
        );
        return false;
      }
    },

    autoDescribeVaultImage: async (file, hintType) => {
      const persona = get().personas.find((p) => p.id === get().activePersonaId);
      const result = await analyzeVaultImageWithVision(
        file,
        persona,
        get().copilotSettings,
        hintType,
      );
      if (persona) {
        await appendLog(
          persona.id,
          'vision-describe-vault',
          'success',
          `AI Vision Analyzed: ${result.name}`,
          result.usedFallback
            ? 'Generated structured English prompt via local fallback.'
            : 'Extracted visual promptDescription via AI Vision API.',
        );
      }
      return result;
    },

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
        await executeSingleJob(job, controller.signal);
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

      const toasts = getTranslations(get().language).automation.toasts;
      get().addToast(toasts.queuedBatchRender(jobs.length, activity.title), 'info');
      set({ isAutomationRunning: true });
      const controller = createTrackedController();
      try {
        for (const job of jobs) {
          if (controller.signal.aborted || get().activePersonaId !== personaId) break;
          await executeSingleJob(job, controller.signal);
        }
        if (!controller.signal.aborted && get().activePersonaId === personaId) {
          get().addToast(toasts.finishedBatchRender(jobs.length), 'success');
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
        await executeSingleJob(job, controller.signal);
        if (!controller.signal.aborted && get().activePersonaId === personaId) {
          get().addToast(getTranslations(get().language).automation.toasts.adaptedChannels, 'success');
        }
      } finally {
        releaseTrackedController(controller, job.id);
      }
    },

    dispatchChannelNow: async (activityId, platform) => {
      const persona = get().personas.find((p) => p.id === get().activePersonaId);
      const activity = get().activities.find((a) => a.id === activityId);
      const bridge = get().webhookBridge;
      if (!persona || !activity || !bridge) return false;

      if (!activity.outputVideo) {
        get().addToast(getTranslations(get().language).studio.needsOutput, 'error');
        return false;
      }
      const entry = activity.publishing[platform];
      if (entry.scheduledAt && new Date(entry.scheduledAt).getTime() > Date.now() + 60_000) {
        const schedRes = await scheduleCloudChannelWebhook({
          persona,
          activity,
          platform,
          scheduledAt: new Date(entry.scheduledAt).toISOString(),
          webhookBridge: bridge,
          secrets: get().automationSecrets,
        });
        await get().updateChannelPublish(activity.id, platform, { status: 'scheduled' });
        await appendLog(
          persona.id,
          'dispatch-publish-webhook',
          schedRes.ok ? 'success' : 'info',
          `Scheduled ${platform} Webhook: ${activity.title}`,
          schedRes.message,
        );
        get().addToast(schedRes.message, schedRes.ok ? 'success' : 'info');
        return true;
      }

      const res = await dispatchChannelWebhook({
        persona,
        activity,
        platform,
        webhookBridge: bridge,
        secrets: get().automationSecrets,
      });

      if (res.ok) {
        await get().updateChannelPublish(activity.id, platform, { status: 'scheduled' });
      }
      await appendLog(
        persona.id,
        'dispatch-publish-webhook',
        res.ok ? 'success' : 'error',
        `Dispatch ${platform} Webhook: ${activity.title}`,
        res.message,
      );
      get().addToast(res.message, res.ok ? 'success' : 'error');
      return res.ok;
    },

    testWebhookBridgeNow: async () => {
      const persona = get().personas.find((p) => p.id === get().activePersonaId);
      const bridge = get().webhookBridge;
      if (!persona || !bridge) return false;

      const res = await testOutboundWebhookPing(
        bridge.outboundPublishUrl,
        get().automationSecrets.webhookSigningSecret,
        persona.name,
      );
      await get().updateWebhookBridge({
        lastTestedAt: Date.now(),
        lastTestStatus: res.ok ? 'success' : 'error',
        lastTestMessage: res.message,
      });
      get().addToast(res.message, res.ok ? 'success' : 'error');
      return res.ok;
    },

    approveGateItem: async (gateId) => {
      const gate = get().approvalGates.find((g) => g.id === gateId);
      if (!gate || gate.status !== 'pending') return;
      const updated: ApprovalGateItem = {
        ...gate,
        status: 'approved',
        resolvedAt: Date.now(),
      };
      await db.approvalGates.put(updated);
      if (get().activePersonaId === gate.personaId) {
        set((state) => ({
          approvalGates: state.approvalGates.map((g) => (g.id === gateId ? updated : g)),
        }));
      }
      await appendLog(
        gate.personaId,
        'system',
        'success',
        `Approved Gate: ${gate.title}`,
        'Resuming autonomous pipeline for this episode.',
      );
      void get().runAutopilotCycleNow({ silent: true });
    },

    rejectGateItem: async (gateId) => {
      const gate = get().approvalGates.find((g) => g.id === gateId);
      if (!gate || gate.status !== 'pending') return;
      const updated: ApprovalGateItem = {
        ...gate,
        status: 'rejected',
        resolvedAt: Date.now(),
      };
      await db.approvalGates.put(updated);
      if (get().activePersonaId === gate.personaId) {
        set((state) => ({
          approvalGates: state.approvalGates.map((g) => (g.id === gateId ? updated : g)),
        }));
      }
      await appendLog(
        gate.personaId,
        'system',
        'warning',
        `Rejected Gate: ${gate.title}`,
        'Skipped automatic progression for this episode.',
      );
    },

    approveAllPendingGates: async (kind) => {
      const targets = get().approvalGates.filter(
        (g) => g.status === 'pending' && (kind ? g.gateKind === kind : true),
      );
      if (targets.length === 0) return;
      const now = Date.now();
      const approved = targets.map((g) => ({
        ...g,
        status: 'approved' as const,
        resolvedAt: now,
      }));
      await db.approvalGates.bulkPut(approved);
      const map = new Map(approved.map((g) => [g.id, g]));
      set((state) => ({
        approvalGates: state.approvalGates.map((g) => map.get(g.id) ?? g),
      }));
      get().addToast(
        getTranslations(get().language).automation.toasts.approvedGates(approved.length),
        'success',
      );
      void get().runAutopilotCycleNow({ silent: true });
    },

    retryAutomationJob: async (jobId) => {
      const job = get().automationJobs.find((j) => j.id === jobId);
      if (!job) return;
      await updateJobRecord(jobId, { status: 'queued', errorMessage: undefined });
      const fresh = get().automationJobs.find((j) => j.id === jobId);
      if (fresh) {
        const controller = createTrackedController(fresh.id);
        try {
          await executeSingleJob(fresh, controller.signal);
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
