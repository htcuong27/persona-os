import type {
  Activity,
  ActivityShot,
  AutomationSecretStore,
  CompilerMode,
  CompilerTarget,
  Persona,
  VaultItem,
  WebhookBridgeConfig,
} from '../../types/models';
import { formatShotCode } from '../format';
import {
  buildCompositeReferenceBoardPayload,
  buildReferenceBoardSlots,
  validateShotForImageWebhook,
  validateShotForVideoWebhook,
} from '../referenceBoard';
import type { ExecuteShotRenderResult } from './renderQueueService';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export interface CustomWebhookRenderParams {
  persona: Persona;
  activity: Activity;
  shot: ActivityShot;
  vaultItems: VaultItem[];
  mode: CompilerMode;
  target: CompilerTarget;
  promptText: string;
  negativePrompt: string;
  markAsFinal: boolean;
  webhookJobId: string;
  apiKey: string;
  secrets: AutomationSecretStore;
  webhookBridge?: WebhookBridgeConfig;
}

/**
 * Dedicated 2-stage GPT Image / Meta AI Video Webhook path (JSON Contract v1.0).
 * Enforces single-image + complete script (including mandatory negativePrompt) hard gates.
 */
export async function executeCustomWebhookRender(
  params: CustomWebhookRenderParams,
): Promise<ExecuteShotRenderResult> {
  const {
    persona,
    activity,
    shot,
    vaultItems,
    mode,
    target,
    promptText,
    negativePrompt,
    markAsFinal,
    webhookJobId,
    apiKey,
    secrets,
    webhookBridge,
  } = params;

  const targetWebhookUrl =
    mode === 'video'
      ? webhookBridge?.outboundVideoRenderUrl?.trim() ||
        webhookBridge?.outboundRenderUrl?.trim() ||
        ''
      : webhookBridge?.outboundRenderUrl?.trim() || '';

  if (!targetWebhookUrl) {
    throw new Error(
      mode === 'video'
        ? 'Missing Meta AI Video Webhook URL in Automation -> Webhook Bridge.'
        : 'Missing GPT Image Webhook URL in Automation -> Webhook Bridge.',
    );
  }

  const callbackUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/webhooks/callback`
      : '/api/webhooks/callback';
  const shotCode = formatShotCode(shot.order);

  let contractPayload: Record<string, unknown>;
  if (mode === 'video') {
    const gate = validateShotForVideoWebhook(shot, promptText, negativePrompt);
    if (!gate.ready || !gate.sourceImageUrl) {
      throw new Error(
        `Video webhook blocked — missing required fields: ${gate.missing.join(', ')}.`,
      );
    }
    contractPayload = {
      contractVersion: '1.0',
      jobId: webhookJobId,
      mode: 'video',
      provider: 'meta-ai-video-webhook',
      context: {
        personaId: persona.id,
        activityId: activity.id,
        shotId: shot.id,
        shotOrder: shot.order + 1,
        shotCode,
      },
      sourceImage: {
        url: gate.sourceImageUrl,
        mimeType: 'image/png',
      },
      script: {
        compiledPrompt: promptText,
        negativePrompt,
        action: shot.action.trim(),
        audioDialogue: shot.audioDialogue.trim(),
        cameraAngle: shot.cameraAngle,
        cameraMotion: shot.cameraMotion,
        lighting: shot.lighting,
        lightingNotes: shot.lightingNotes?.trim() || '',
        durationSec: shot.durationSec,
        aspectRatio: activity.aspectRatio,
      },
      callback: {
        url: callbackUrl,
        eventType: 'render_video_completed',
      },
    };
  } else {
    const gate = validateShotForImageWebhook(promptText, negativePrompt);
    if (!gate.ready) {
      throw new Error(
        `Image webhook blocked — missing required fields: ${gate.missing.join(', ')}.`,
      );
    }
    const slots = buildReferenceBoardSlots(persona, activity, shot, vaultItems);
    const compositeBoard = await buildCompositeReferenceBoardPayload({
      persona,
      activity,
      shot,
      shotCode,
      slots,
    });
    contractPayload = {
      contractVersion: '1.0',
      jobId: webhookJobId,
      mode: 'image',
      provider: 'gpt-image-webhook',
      context: {
        personaId: persona.id,
        activityId: activity.id,
        shotId: shot.id,
        shotOrder: shot.order + 1,
        shotCode,
      },
      referenceImage: compositeBoard,
      script: {
        compiledPrompt: promptText,
        negativePrompt,
        aspectRatio: activity.aspectRatio,
        cameraAngle: shot.cameraAngle,
        lighting: shot.lighting,
        lightingNotes: shot.lightingNotes?.trim() || '',
        action: shot.action.trim(),
      },
      callback: {
        url: callbackUrl,
        eventType: 'render_image_completed',
      },
    };
  }

  const res = await fetch('/api/render', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      provider: 'custom-webhook',
      mode,
      jobId: webhookJobId,
      prompt: promptText,
      negativePrompt,
      aspectRatio: activity.aspectRatio,
      apiKey,
      signingSecret: secrets.webhookSigningSecret,
      webhookUrl: targetWebhookUrl,
      contractPayload,
      meta: {
        personaId: persona.id,
        activityId: activity.id,
        shotId: shot.id,
        shotOrder: shot.order + 1,
      },
    }),
  });

  const data: unknown = await res.json().catch(() => null);
  if (!res.ok || !isRecord(data) || data.ok !== true) {
    const errMsg =
      isRecord(data) && typeof data.error === 'string'
        ? data.error
        : `Webhook dispatch failed (${res.status})`;
    throw new Error(errMsg);
  }

  if (typeof data.mediaUrl === 'string' && data.mediaUrl) {
    const isVideo = mode === 'video';
    return {
      takeInput: {
        label: isVideo ? 'Meta AI Video (R2)' : 'GPT Image (R2)',
        markAsFinal,
        mode,
        target,
        promptText,
        negativePrompt,
        remoteMediaUrl: data.mediaUrl,
        remoteThumbnailUrl: typeof data.thumbnailUrl === 'string' ? data.thumbnailUrl : undefined,
        remoteMediaMimeType:
          typeof data.mimeType === 'string'
            ? data.mimeType
            : isVideo
              ? 'video/mp4'
              : 'image/png',
        webhookJobId,
        notes: isVideo
          ? `Meta AI Video (R2): ${data.mediaUrl}`
          : `GPT Image (R2): ${data.mediaUrl}`,
      },
      remoteKeyframeUrl: isVideo ? undefined : data.mediaUrl,
      usedFallbackMock: false,
      summary: isVideo
        ? 'Meta AI video returned via R2 URL'
        : 'GPT image returned & saved via R2 URL',
    };
  }

  // Async 202 Accepted — await R2 callback via /api/webhooks/callback
  return {
    takeInput: {
      label: mode === 'video' ? 'Pending Meta AI Video' : 'Pending GPT Image',
      markAsFinal: false,
      mode,
      target,
      promptText,
      negativePrompt,
      webhookJobId,
    },
    usedFallbackMock: false,
    awaitedCallback: true,
    summary:
      mode === 'video'
        ? `Dispatched to Meta AI Video Webhook (${webhookJobId}) — awaiting R2 callback`
        : `Dispatched to GPT Image Webhook (${webhookJobId}) — awaiting R2 callback`,
  };
}
