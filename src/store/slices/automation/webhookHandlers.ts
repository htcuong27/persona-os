import { getTranslations } from '../../../i18n/translations';
import type { SocialPlatform } from '../../../types/models';
import {
  ackInboundWebhookEvents,
  dispatchChannelWebhook,
  pullInboundWebhookEvents,
  scheduleCloudChannelWebhook,
  testOutboundWebhookPing,
} from '../../../utils/automation/webhookBridgeService';
import { compileShotPrompt } from '../../../utils/compilers';
import { getShotTakes, resolveEffectiveVaultItems } from '../../helpers';
import type { AutomationHelpers } from './runtime';

export async function syncInboundWebhookEvents(
  ctx: AutomationHelpers,
  options?: { silent?: boolean },
): Promise<number> {
  const { get, appendLog } = ctx;
  const personaId = get().activePersonaId;
  if (!personaId) return 0;
  const { authUser, webhookBridge, automationSecrets, automationJobs } = get();
  if (authUser?.id === 'local-dev' && !webhookBridge?.outboundPublishUrl &&
      !webhookBridge?.outboundRenderUrl && !webhookBridge?.outboundVideoRenderUrl &&
      !automationSecrets.inboundCallbackToken && !automationJobs.some((j) => j.status === 'waiting-callback')) return 0;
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

      const waiting = get().automationJobs.find((j) => j.id === evt.jobId && j.status === 'waiting-callback' &&
        j.personaId === personaId && j.activityId === activity?.id && j.shotId === shot?.id &&
        j.kind === (mode === 'video' ? 'render-shot-video' : 'render-shot-image'));

      if (evt.renderStatus === 'failed' || evt.eventType.endsWith('_failed')) {
        if (waiting) await ctx.updateJobRecord(waiting.id, {
          status: 'failed', completedAt: Date.now(), errorMessage: evt.errorMessage,
        });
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
        if (waiting) await ctx.updateJobRecord(waiting.id, { status: 'succeeded', completedAt: Date.now() });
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
    const saved = await get().updateChannelPublish(activity.id, evt.platform, {
      status: evt.status ?? existingEntry.status,
      postUrl: evt.postUrl ?? existingEntry.postUrl,
      performance: evt.performance
        ? { ...(existingEntry.performance ?? {}), ...evt.performance }
        : existingEntry.performance,
    });
    if (!saved) continue;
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
}

const dispatching = new Set<string>();

export async function dispatchChannelPublish(
  ctx: AutomationHelpers,
  activityId: string,
  platform: SocialPlatform,
  retryUnknown = false,
): Promise<boolean> {
  const { get, appendLog } = ctx;
  const state = get();
  const persona = state.personas.find((p) => p.id === state.activePersonaId);
  const activity = state.activities.find((a) => a.id === activityId && a.personaId === persona?.id);
  const bridge = state.webhookBridge;
  const tr = getTranslations(state.language);
  if (!persona || !activity) return false;
  if (!bridge?.outboundPublishUrl.trim() || bridge.personaId !== persona.id) {
    state.addToast(tr.publishing.failed, 'error', {
      label: tr.automation.actions.openWebhooks,
      onClick: () => state.openSettingsModal('webhooks'),
    });
    return false;
  }
  if (!activity.outputVideo) {
    state.addToast(tr.studio.needsOutput, 'error', {
      label: tr.automation.actions.openStudioBoard,
      onClick: () => {
        state.openActivityOutput(activity.id);
      },
    });
    return false;
  }
  const entry = activity.publishing[platform];
  const key = JSON.stringify([persona.id, activityId, platform]);
  if (dispatching.has(key) || entry.status === 'published' || entry.status === 'skipped' ||
      entry.delivery === 'cloud' || entry.delivery === 'accepted' ||
      (entry.delivery === 'unknown' && !retryUnknown)) return false;
  const time = entry.scheduledAt ? Date.parse(entry.scheduledAt) : undefined;
  if ((time !== undefined && !Number.isFinite(time)) || (entry.status === 'scheduled' && time === undefined)) {
    state.addToast(tr.studio.needsDate, 'error');
    return false;
  }
  dispatching.add(key);
  try {
    // Persist before I/O so a reload or interrupted response cannot trigger an automatic resend.
    if (!await state.updateChannelPublish(activityId, platform, { delivery: 'unknown' })) return false;
    if (get().activePersonaId !== persona.id) return false;
    const params = { persona, activity, platform, webhookBridge: bridge, secrets: state.automationSecrets };
    const scheduledAt = time !== undefined && time > Date.now() ? new Date(time).toISOString() : undefined;
    const result = scheduledAt
      ? await scheduleCloudChannelWebhook({ ...params, scheduledAt })
      : await dispatchChannelWebhook(params);
    if (get().activePersonaId !== persona.id) return false;
    const current = get().activities.find((a) => a.id === activityId)?.publishing[platform];
    if (!current || current.status === 'published') return current?.status === 'published';
    const delivery = result.ok ? (scheduledAt ? 'cloud' : 'accepted') : result.uncertain ? 'unknown' : 'failed';
    const saved = await get().updateChannelPublish(activityId, platform, {
      delivery,
      ...(result.ok && scheduledAt ? { status: 'scheduled', scheduledAt } : {}),
    });
    if (!saved) return false;
    const message = tr.publishing[delivery];
    await appendLog(persona.id, 'dispatch-publish-webhook', result.ok ? 'success' : 'error',
      activity.title, message);
    get().addToast(message, result.ok ? 'success' : 'error');
    return result.ok;
  } finally {
    dispatching.delete(key);
  }
}

export async function testWebhookBridge(ctx: AutomationHelpers): Promise<boolean> {
  const { get } = ctx;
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
  const tr = getTranslations(get().language).automation;
  get().addToast(
    res.message,
    res.ok ? 'success' : 'error',
    res.ok
      ? undefined
      : {
          label: tr.actions.openWebhooks,
          onClick: () => {
            get().setAutomationSubTab('webhooks');
            void get().setActiveTab('automation');
          },
        },
  );
  return res.ok;
}
