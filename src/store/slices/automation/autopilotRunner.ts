import { db } from '../../../db/database';
import { deleteMediaIfUnreferenced } from '../../../db/mediaService';
import { getTranslations } from '../../../i18n/translations';
import type {
  Activity,
  ApprovalGateItem,
  AutomationJobKind,
  AutopilotCycleSummary,
  SocialPlatform,
} from '../../../types/models';
import { recordCycle } from '../../../utils/automation/schedule';
import { planRollingHorizon } from '../../../utils/automation/autopilotPlanner';
import { pollLocalFolderForNewTakes } from '../../../utils/automation/folderWatcherService';
import { evaluateActivityPipeline } from '../../../utils/automation/pipelineRuleEngine';
import { createId } from '../../../utils/id';
import { getFinalShotTake, sortActivitiesChronologically } from '../../helpers';
import { executeSingleJob } from './jobExecutor';
import {
  createEmptyPublishingMap,
  createTrackedController,
  releaseTrackedController,
  resolvePerformanceFeedback,
  type AutomationHelpers,
} from './runtime';
let isPollingFolder = false;
let isPlanningHorizon = false;
export async function runAutoPlanHorizon(
  ctx: AutomationHelpers,
  options?: { silent?: boolean },
): Promise<number> {
  const { set, get, appendLog } = ctx;
  if (isPlanningHorizon) return 0;
  const state = get();
  const persona = state.personas.find((p) => p.id === state.activePersonaId);
  const config = state.automationConfig;
  if (!persona || !config) return 0;
  isPlanningHorizon = true;
  try {
    const feedback = resolvePerformanceFeedback(state, config.usePerformanceFeedback);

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
}

export async function pollLocalFolderWatcher(
  ctx: AutomationHelpers,
  options?: { interactive?: boolean },
): Promise<number> {
  const { get, appendLog } = ctx;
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
      const kind = m.entry.kind === 'video' ? 'render-shot-video' : 'render-shot-image';
      const waiting = get().automationJobs.filter((j) => j.status === 'waiting-file' && j.kind === kind &&
        j.personaId === persona.id && j.activityId === m.activity.id && j.shotId === m.shot.id);
      for (const job of waiting) await ctx.updateJobRecord(job.id, { status: 'succeeded', completedAt: Date.now() });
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
}

export async function runAutopilotCycle(
  ctx: AutomationHelpers,
  options?: { silent?: boolean },
): Promise<void> {
  const { set, get, enqueueJobRecord } = ctx;
  if (get().isAutomationRunning) return;
  const personaId = get().activePersonaId;
  const config = get().automationConfig;
  if (!personaId || !config?.enabled || config.personaId !== personaId) return;
  const userId = get().authUser?.id;

  const controller = createTrackedController();
  const { signal } = controller;
  set({ isAutomationRunning: true });

  try {
    // 1. Pull inbound webhook events & poll local folder watcher (non-interactive)
    const syncedWebhooks = await get().syncInboundWebhookEventsNow({ silent: true });
    if (signal.aborted || get().activePersonaId !== personaId) return;
    const ingestedLocalFiles = await get().pollLocalFolderWatcherNow({ interactive: false });
    if (signal.aborted || get().activePersonaId !== personaId) return;

    // 2. Rolling horizon planner if rule is enabled
    let plannedEpisodes = 0;
    const horizonRule = get().automationRules.find((r) => r.trigger === 'schedule_horizon_low');
    if (!horizonRule || horizonRule.enabled) {
      plannedEpisodes = await get().runAutoPlanHorizonNow({ silent: true });
    }
    if (signal.aborted || get().activePersonaId !== personaId) return;

    // 3. Evaluate Pipeline Rule Engine for every active Activity
    const freshState = get();
    const bridge = freshState.webhookBridge;
    const hasWebhookUrl = Boolean(bridge?.outboundPublishUrl.trim());
    let gatesCreated = 0;
    let blockedMissingOutputVideoCount = 0;
    let blockedMissingOutputActivityId: string | undefined;

    for (const activity of freshState.activities) {
      if (signal.aborted || get().activePersonaId !== personaId) break;
      if (activity.personaId !== personaId) continue;

      if (
        activity.shots.length > 0 &&
        activity.shots.every((s) => Boolean(getFinalShotTake(s))) &&
        !activity.outputVideo
      ) {
        blockedMissingOutputVideoCount += 1;
        if (!blockedMissingOutputActivityId) {
          blockedMissingOutputActivityId = activity.id;
        }
      }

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
        const isActive = matching.some((j) => j.status === 'queued' || j.status === 'running' || j.status.startsWith('waiting-'));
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

      if (
        decision.nextProductionStatus &&
        decision.nextProductionStatus !== activity.productionStatus
      ) {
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
        gatesCreated += 1;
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

    let jobsSucceeded = 0;
    let jobsFailed = 0;
    let webhookDispatchCount = 0;
    let lastError: string | undefined;

    for (const job of queuedJobs) {
      if (signal.aborted || get().activePersonaId !== personaId) break;
      const result = await executeSingleJob(ctx, job, signal);
      if (result.waiting) continue;
      if (result.ok) {
        jobsSucceeded += 1;
        if (job.kind === 'dispatch-publish-webhook') {
          webhookDispatchCount += 1;
        }
      } else {
        jobsFailed += 1;
        if (result.error && !lastError) {
          lastError = result.error;
        }
      }
    }

    if (get().activePersonaId === personaId) {
      const now = Date.now();
      const pendingGatesTotal = get().approvalGates.filter((g) => g.status === 'pending').length;
      const destinationHint: AutopilotCycleSummary['destinationHint'] =
        jobsFailed > 0
          ? 'queue'
          : pendingGatesTotal > 0
            ? 'approvals'
            : blockedMissingOutputVideoCount > 0
              ? 'studio'
              : webhookDispatchCount > 0
                ? 'publishing'
                : plannedEpisodes > 0
                  ? 'planner'
                  : jobsSucceeded > 0
                    ? 'studio'
                    : 'idle';

      const summary: AutopilotCycleSummary = {
        personaId,
        ranAt: now,
        plannedEpisodes,
        ingestedLocalFiles,
        syncedWebhooks,
        jobsSucceeded,
        jobsFailed,
        lastError,
        gatesCreated,
        pendingGatesTotal,
        blockedMissingOutputVideoCount,
        blockedMissingOutputActivityId,
        webhookDispatchCount,
        destinationHint,
      };
      if (userId && userId === get().authUser?.id) recordCycle(userId, personaId, now);
      set({ lastAutopilotCycleAt: now, lastAutopilotSummary: summary });

      if (!options?.silent) {
        const tr = getTranslations(get().language).automation;
        if (jobsFailed > 0) {
          get().addToast(
            tr.toasts.autopilotJobFailed(jobsFailed, lastError ?? 'Check Queue'),
            'error',
            {
              label: tr.actions.openQueue,
              onClick: () => {
                get().setAutomationSubTab('queue');
                void get().setActiveTab('automation');
              },
            },
          );
        } else if (pendingGatesTotal > 0) {
          get().addToast(tr.toasts.autopilotStoppedGates(pendingGatesTotal), 'info', {
            label: tr.actions.openApprovals,
            onClick: () => {
              get().setAutomationSubTab('approvals');
              void get().setActiveTab('automation');
            },
          });
        } else if (blockedMissingOutputVideoCount > 0 && blockedMissingOutputActivityId) {
          const targetId = blockedMissingOutputActivityId;
          get().addToast(
            tr.toasts.autopilotStoppedOutputVideo(blockedMissingOutputVideoCount),
            'info',
            {
              label: tr.actions.openStudioBoard,
              onClick: () => {
                get().openActivityOutput(targetId);
              },
            },
          );
        } else if (plannedEpisodes > 0 || jobsSucceeded > 0 || ingestedLocalFiles > 0) {
          const parts = [
            plannedEpisodes > 0 ? `+${plannedEpisodes} Planner` : '',
            jobsSucceeded > 0 ? `${jobsSucceeded} job OK` : '',
            ingestedLocalFiles > 0 ? `+${ingestedLocalFiles} local files` : '',
          ]
            .filter(Boolean)
            .join(' · ');
          get().addToast(tr.toasts.autopilotSummaryDone(parts), 'success', {
            label:
              destinationHint === 'publishing'
                ? tr.actions.openPublishing
                : destinationHint === 'planner'
                  ? tr.actions.openPlanner
                  : tr.actions.openStudio,
            onClick: () => {
              void get().setActiveTab(
                destinationHint === 'publishing'
                  ? 'publishing'
                  : destinationHint === 'planner'
                    ? 'planner'
                    : 'studio',
              );
            },
          });
        } else {
          get().addToast(tr.toasts.autopilotIdle, 'info');
        }
      }
    }
  } finally {
    releaseTrackedController(controller);
    set({ isAutomationRunning: false });
  }
}
