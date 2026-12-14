import { emptyStoryboard } from '../../../utils/copilot/episodeContext';
import { draftPosts, pendingChannels } from '../../../utils/copilot/channelDrafts';
import { copilotErrorMessage } from '../../../utils/copilot/errorMessage';
import { db } from '../../../db/database';
import { deleteMediaIfUnreferenced } from '../../../db/mediaService';
import type {
  Activity,
  AutomationJob,
} from '../../../types/models';
import { autoScriptActivityShots } from '../../../utils/automation/autopilotPlanner';
import { generateAdaptedChannelPacks } from '../../../utils/automation/channelAdapterService';
import { distillActivityContinuity } from '../../../utils/automation/memoryDistiller';
import { executeShotRender } from '../../../utils/automation/renderQueueService';
import { getTranslations } from '../../../i18n/translations';
import { dispatchChannelPublish } from './webhookHandlers';
import { sortActivitiesChronologically } from '../../helpers';
import {
  createTrackedController,
  releaseTrackedController,
  resolvePerformanceFeedback,
  type AutomationHelpers,
} from './runtime';

export interface JobExecutionResult {
  waiting?: boolean;
  ok: boolean;
  summary?: string;
  error?: string;
}

export async function executeSingleJob(
  ctx: AutomationHelpers,
  job: AutomationJob,
  externalSignal: AbortSignal,
): Promise<JobExecutionResult> {
  const { set, get, appendLog, ensureQuotaReset, updateJobRecord } = ctx;
  if (externalSignal.aborted || get().activePersonaId !== job.personaId) {
    return { ok: false, error: 'Aborted' };
  }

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
    return { ok: false, error: 'Persona or Automation config not active.' };
  }

  try {
    await updateJobRecord(job.id, {
      status: 'running',
      startedAt: Date.now(),
      attempts: job.attempts + 1,
      errorMessage: undefined,
    });
    const feedback = resolvePerformanceFeedback(state, config.usePerformanceFeedback);

    if (job.kind === 'auto-script-shots' && job.activityId) {
      const activity = get().activities.find(
        (a) => a.id === job.activityId && a.personaId === persona.id,
      );
      if (!activity) throw new Error('Activity not found.');

      if (!emptyStoryboard(activity)) throw new Error(getTranslations(get().language).automation.activityChanged);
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

      if (get().authUser?.id !== state.authUser?.id || get().activities.find((a) => a.id === activity.id) !== activity) {
        throw new Error(getTranslations(get().language).automation.activityChanged);
      }
      const updatedActivity: Activity = {
        ...activity,
        shots: scripted.shots,
        attachedVaultItemIds:
          activity.attachedVaultItemIds.length > 0
            ? activity.attachedVaultItemIds
            : scripted.suggestedVaultIds,
        continuityNote: scripted.continuityNote,
        productionStatus:
          activity.productionStatus === 'idea' ? 'storyboarding' : activity.productionStatus,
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
      return { ok: true, summary: `Generated ${scripted.shots.length} shots` };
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

      if (provider === 'mock-render') {
        const guide = getTranslations(state.language).automation.inline;
        throw new Error(mode === 'image' ? guide.manualImage : guide.manualVideo);
      }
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
          status: rendered.skippedLocalWatch ? 'waiting-file' : 'waiting-callback',
          resultSummary: undefined,
        });
        await appendLog(persona.id, job.kind, 'info', job.title, rendered.summary, job.id);
        return { ok: true, waiting: true, summary: rendered.summary };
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

      const quota = { generationsToday: freshConfig.generationsToday + 1, updatedAt: Date.now() };
      await db.automationConfigs.update(persona.id, quota);
      const current = get().automationConfig;
      if (current?.personaId === persona.id) {
        set({ automationConfig: { ...current, ...quota } });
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
      return { ok: true, summary: rendered.summary };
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
        (e) =>
          e.personaId === persona.id &&
          e.date === activity.date &&
          e.title === distilled.entryTitle,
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
      return { ok: true, summary: 'Continuity memory distilled' };
    }

    if (job.kind === 'adapt-channel-packs' && job.activityId) {
      const activity = get().activities.find(
        (a) => a.id === job.activityId && a.personaId === persona.id,
      );
      if (!activity) throw new Error('Activity not found.');

      const storyArc = get().storyArcs.find((a) => a.id === activity.storyArcId);
      const platforms = pendingChannels(activity, get().automationJobs).filter(platform => {
        const entry = activity.publishing[platform];
        return !entry.caption || !entry.hook || !entry.hashtags;
      });
      const local = get().copilotSettings.provider === 'qwen35-local';
      const adapted = local || !platforms.length ? null : await generateAdaptedChannelPacks({
        activity, persona, storyArc, vaultItems: get().vaultItems, preferredTimes: config.preferredPublishTimes,
        feedback, copilotSettings: get().copilotSettings, language: get().language,
      });
      const drafts = local && platforms.length
        ? await draftPosts(persona, activity, get(), platforms, get().language)
        : [];

      if (signal.aborted || get().activePersonaId !== persona.id) {
        throw new Error('Job aborted due to pause or persona switch.');
      }

      for (const platform of platforms) {
        const current = get().activities.find((a) => a.id === activity.id)?.publishing[platform];
        if (!current || current.status !== 'pending' || current.delivery ||
            (current.hook && current.caption && current.hashtags)) continue;
        const generated = adapted?.packs[platform] ?? drafts.find(d => d.platform === platform);
        if (!generated) continue;
        const saved = await get().updateChannelPublish(activity.id, platform, {
          hook: current.hook || generated.hook,
          caption: current.caption || generated.caption,
          hashtags: current.hashtags || generated.hashtags,
        });
        if (!saved) throw new Error(getTranslations(get().language).automation.activityChanged);
      }

      const labels = getTranslations(get().language).automation;
      const summary = adapted?.usedFallback
        ? labels.templatePacks(adapted.fallbackPlatforms.join(', '))
        : labels.aiPacks;
      await updateJobRecord(job.id, { status: 'succeeded', completedAt: Date.now(), resultSummary: summary });
      await appendLog(persona.id, job.kind, adapted?.usedFallback ? 'warning' : 'success', job.title, summary, job.id);
      return { ok: true, summary };
    }

    if (job.kind === 'dispatch-publish-webhook' && job.activityId && job.platform) {
      const activity = get().activities.find(
        (a) => a.id === job.activityId && a.personaId === persona.id,
      );
      const bridge = get().webhookBridge;
      if (!activity || !bridge || bridge.personaId !== persona.id) {
        throw new Error('Activity or Webhook Bridge missing.');
      }

      const ok = await dispatchChannelPublish(ctx, activity.id, job.platform);
      const labels = getTranslations(get().language).publishing;
      const delivery = get().activities.find((a) => a.id === activity.id)?.publishing[job.platform].delivery;
      if (!ok || signal.aborted || get().activePersonaId !== persona.id) {
        throw new Error(delivery === 'unknown' ? labels.unknown : labels.failed);
      }
      const result = { message: delivery === 'cloud' ? labels.cloud : labels.accepted };
      await updateJobRecord(job.id, {
        status: 'succeeded',
        completedAt: Date.now(),
        resultSummary: result.message,
      });
      await appendLog(persona.id, job.kind, 'success', job.title, result.message, job.id);
      return { ok: true, summary: result.message };
    }

    await updateJobRecord(job.id, {
      status: 'succeeded',
      completedAt: Date.now(),
      resultSummary: 'Completed',
    });
    return { ok: true, summary: 'Completed' };
  } catch (err) {
    const latest = await db.automationJobs.get(job.id);
    if (latest?.status === 'cancelled') {
      return { ok: false, error: 'Cancelled' };
    }
    const message = err instanceof Error
      ? copilotErrorMessage(err.message, getTranslations(get().language).v3.copilot)
      : getTranslations(get().language).automation.cycleFailed;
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
    return { ok: false, error: message };
  } finally {
    externalSignal.removeEventListener('abort', onExternalAbort);
    releaseTrackedController(jobController, job.id);
  }
}
