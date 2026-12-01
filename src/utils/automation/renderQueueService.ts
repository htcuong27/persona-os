import { dataUrlToBlob, saveMediaBlob } from '../../db/mediaService';
import { resolveEffectiveVaultItems } from '../../store/helpers';
import type { SaveTakeInput } from '../../store/types';
import type {
  Activity,
  ActivityShot,
  AspectRatio,
  AutomationSecretStore,
  CompilerMode,
  CompilerTarget,
  CopilotSettings,
  Persona,
  RenderProviderKind,
  VaultItem,
  WebhookBridgeConfig,
} from '../../types/models';
import { compileShotPrompt } from '../compilers';
import { formatShotCode } from '../format';
import { createId } from '../id';
import {
  buildCompositeReferenceBoardPayload,
  buildReferenceBoardSlots,
  validateShotForImageWebhook,
  validateShotForVideoWebhook,
} from '../referenceBoard';
import { renderMockStoryboardFrame } from './mockMediaRenderer';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export interface ExecuteShotRenderParams {
  persona: Persona;
  activity: Activity;
  shot: ActivityShot;
  vaultItems: VaultItem[];
  mode: CompilerMode;
  provider: RenderProviderKind;
  markAsFinal: boolean;
  copilotSettings: CopilotSettings;
  secrets: AutomationSecretStore;
  webhookBridge?: WebhookBridgeConfig;
  jobId?: string;
}

export interface ExecuteShotRenderResult {
  takeInput: SaveTakeInput;
  keyframeMediaId?: string;
  remoteKeyframeUrl?: string;
  usedFallbackMock: boolean;
  skippedLocalWatch?: boolean;
  awaitedCallback?: boolean;
  summary: string;
}

function getFallbackDimensions(aspectRatio: AspectRatio): { width: number; height: number } {
  switch (aspectRatio) {
    case '16:9':
      return { width: 960, height: 540 };
    case '1:1':
      return { width: 720, height: 720 };
    case '2.39:1':
      return { width: 960, height: 402 };
    case '9:16':
    default:
      return { width: 540, height: 960 };
  }
}

async function getImageDimensions(
  blob: Blob,
  aspectRatio: AspectRatio,
): Promise<{ width: number; height: number }> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(blob);
      const width = bitmap.width;
      const height = bitmap.height;
      bitmap.close();
      if (width > 0 && height > 0) {
        return { width, height };
      }
    } catch {
      // Fall back to aspect-ratio dimensions
    }
  }
  return getFallbackDimensions(aspectRatio);
}

function resolveProviderKey(
  provider: RenderProviderKind,
  copilotSettings: CopilotSettings,
  secrets: AutomationSecretStore,
): string {
  if (provider === 'gemini-media' && copilotSettings.provider === 'gemini') {
    return copilotSettings.apiKey;
  }
  if (provider === 'openai-media' && copilotSettings.provider === 'openai-compatible') {
    return copilotSettings.apiKey;
  }
  if (provider === 'fal-ai') return secrets.falKey;
  if (provider === 'replicate') return secrets.replicateToken;
  if (provider === 'custom-webhook') return secrets.customWebhookToken;
  return '';
}

export async function executeShotRender(
  params: ExecuteShotRenderParams,
): Promise<ExecuteShotRenderResult> {
  const {
    persona,
    activity,
    shot,
    vaultItems,
    mode,
    provider,
    markAsFinal,
    copilotSettings,
    secrets,
    webhookBridge,
  } = params;

  const target: CompilerTarget =
    mode === 'image' ? persona.defaultImageCompiler : persona.defaultVideoCompiler;
  const resolvedVaultItems = resolveEffectiveVaultItems(persona, activity, shot, vaultItems);
  const compiled = compileShotPrompt(target, {
    personaName: persona.name,
    identity: persona.identity,
    shot,
    resolvedVaultItems,
    aspectRatio: activity.aspectRatio,
  });

  const promptText = shot.promptOverrides[target] ?? compiled.prompt;
  const negativePrompt = compiled.negativePrompt?.trim() || shot.negativePrompt?.trim() || '';
  const assetNames = resolvedVaultItems.map((v) => v.name);
  const webhookJobId = params.jobId || createId(mode === 'video' ? 'job_vid' : 'job_img');

  if (provider === 'local-folder-watch') {
    return {
      takeInput: {
        label: `Pending Local Watch (${mode})`,
        markAsFinal: false,
        mode,
        target,
        promptText,
        negativePrompt,
      },
      usedFallbackMock: false,
      skippedLocalWatch: true,
      summary: 'Awaiting Local Folder Auto-Watcher file match',
    };
  }

  // Dedicated 2-stage GPT Image / Meta AI Video Webhook path (JSON Contract v1.0)
  // Enforces single-image + complete script (including mandatory negativePrompt) hard gates.
  if (provider === 'custom-webhook') {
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

    const apiKey = resolveProviderKey(provider, copilotSettings, secrets);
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

  // Cloud API path (with automatic graceful fallback to local mock storyboard if key/API fails)
  if (provider !== 'mock-render') {
    try {
      const apiKey = resolveProviderKey(provider, copilotSettings, secrets);
      const res = await fetch('/api/render', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          mode,
          prompt: promptText,
          negativePrompt,
          aspectRatio: activity.aspectRatio,
          apiKey,
          webhookUrl: webhookBridge?.outboundRenderUrl ?? '',
          meta: {
            personaId: persona.id,
            activityId: activity.id,
            shotId: shot.id,
            shotOrder: shot.order + 1,
          },
        }),
      });

      const data: unknown = await res.json().catch(() => null);
      if (res.ok && isRecord(data) && data.ok === true) {
        if (typeof data.imageDataUrl === 'string' && data.imageDataUrl.startsWith('data:image/')) {
          const blob = await dataUrlToBlob(data.imageDataUrl);
          const dims = await getImageDimensions(blob, activity.aspectRatio);
          const media = await saveMediaBlob(
            persona.id,
            blob,
            `${provider}-shot${shot.order + 1}.png`,
            dims.width,
            dims.height,
          );
          return {
            takeInput: {
              label: `Auto ${mode === 'image' ? 'IMG' : 'VID'} (${provider})`,
              markAsFinal,
              mode,
              target,
              promptText,
              negativePrompt,
              resultThumbnailMediaId: media.id,
              notes: `Auto-rendered via ${provider}`,
            },
            keyframeMediaId: mode === 'image' ? media.id : undefined,
            usedFallbackMock: false,
            summary: `Rendered ${mode} via ${provider}`,
          };
        }

        if (typeof data.mediaUrl === 'string' && data.mediaUrl) {
          if (mode === 'image') {
            try {
              const imgRes = await fetch(data.mediaUrl);
              if (imgRes.ok) {
                const imgBlob = await imgRes.blob();
                if (imgBlob.type.startsWith('image/')) {
                  const dims = await getImageDimensions(imgBlob, activity.aspectRatio);
                  const media = await saveMediaBlob(
                    persona.id,
                    imgBlob,
                    `${provider}-shot${shot.order + 1}.png`,
                    dims.width,
                    dims.height,
                  );
                  return {
                    takeInput: {
                      label: `Auto IMG (${provider})`,
                      markAsFinal,
                      mode,
                      target,
                      promptText,
                      negativePrompt,
                      resultThumbnailMediaId: media.id,
                      notes: `Rendered via ${provider} · URL: ${data.mediaUrl}`,
                    },
                    keyframeMediaId: media.id,
                    usedFallbackMock: false,
                    summary: `Rendered image via ${provider}`,
                  };
                }
              }
            } catch {
              // CORS or network error fetching remote image — fall back to poster preview below
            }
          }

          // For video renders (MP4 not stored in db.media) or CORS-blocked image URLs:
          // generate compact storyboard poster thumbnail while keeping the remote mediaUrl in notes.
          const posterThumb = await renderMockStoryboardFrame({
            personaName: persona.name,
            activityTitle: activity.title,
            shot,
            aspectRatio: activity.aspectRatio,
            mode,
            assetNames,
          });
          const media = await saveMediaBlob(
            persona.id,
            posterThumb.blob,
            posterThumb.fileName,
            posterThumb.width,
            posterThumb.height,
          );
          const isVideo = mode === 'video';
          return {
            takeInput: {
              label: `Auto ${isVideo ? 'VID' : 'IMG'} (${provider})`,
              markAsFinal,
              mode,
              target,
              promptText,
              negativePrompt,
              resultThumbnailMediaId: media.id,
              notes: isVideo
                ? `Remote ${provider} video URL: ${data.mediaUrl}`
                : `Remote ${provider} URL (poster fallback): ${data.mediaUrl}`,
            },
            keyframeMediaId: isVideo ? undefined : media.id,
            usedFallbackMock: !isVideo,
            summary: isVideo
              ? `Rendered video via ${provider} (remote URL + poster)`
              : `Rendered via ${provider} (remote URL saved, poster preview fallback)`,
          };
        }
      }
    } catch {
      // Fall through to local 0-key storyboard fallback below
    }
  }

  // Zero-Key Local Storyboard Mock Renderer
  const mockFrame = await renderMockStoryboardFrame({
    personaName: persona.name,
    activityTitle: activity.title,
    shot,
    aspectRatio: activity.aspectRatio,
    mode,
    assetNames,
  });

  const media = await saveMediaBlob(
    persona.id,
    mockFrame.blob,
    mockFrame.fileName,
    mockFrame.width,
    mockFrame.height,
  );

  return {
    takeInput: {
      label: `Auto ${mode === 'image' ? 'Keyframe' : 'Take'} (Sandbox)`,
      markAsFinal,
      mode,
      target,
      promptText,
      negativePrompt,
      resultThumbnailMediaId: media.id,
      notes:
        provider === 'mock-render'
          ? 'Generated by 0-key Auto Storyboard Renderer'
          : `Provider "${provider}" unavailable — saved sandbox storyboard preview`,
    },
    keyframeMediaId: mode === 'image' ? media.id : undefined,
    usedFallbackMock: true,
    summary: `Generated local storyboard ${mode} preview`,
  };
}
