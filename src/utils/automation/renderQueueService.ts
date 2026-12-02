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
import { getProviderCredentials } from '../copilot/settings';
import { createId } from '../id';
import { executeCustomWebhookRender } from './customWebhookRender';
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
  if (provider === 'gemini-media') {
    return getProviderCredentials(copilotSettings, 'gemini').apiKey;
  }
  if (provider === 'openai-media') {
    return getProviderCredentials(copilotSettings, 'openai-compatible').apiKey;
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
  if (provider === 'custom-webhook') {
    return executeCustomWebhookRender({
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
      apiKey: resolveProviderKey(provider, copilotSettings, secrets),
      secrets,
      webhookBridge,
    });
  }

  // Cloud API path — fail explicitly instead of silently falling back to mock preview
  if (provider !== 'mock-render') {
    const apiKey = resolveProviderKey(provider, copilotSettings, secrets);
    let res: Response;
    try {
      res = await fetch('/api/render', {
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
    } catch (err) {
      throw new Error(
        `Cannot reach /api/render for "${provider}": ${err instanceof Error ? err.message : 'Network error'}. Make sure local dev server (npm run dev / npm run cf:dev) is running.`,
      );
    }

    const contentType = res.headers.get('Content-Type') ?? '';
    if (res.status === 404 || !contentType.includes('application/json')) {
      throw new Error(
        `Render API (/api/render) is not active on this server. Run \`npm run dev\` (local API) or \`npm run cf:dev\` (Cloudflare Worker), or switch provider to "Sandbox Storyboard (mock-render)".`,
      );
    }

    const data: unknown = await res.json().catch(() => null);
    if (!res.ok || !isRecord(data) || data.ok !== true) {
      const serverMsg =
        isRecord(data) && typeof data.error === 'string' && data.error.trim()
          ? data.error.trim()
          : `Render API error (HTTP ${res.status})`;
      throw new Error(`[${provider}] ${serverMsg}`);
    }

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
                  remoteMediaUrl: data.mediaUrl,
                  notes: `Rendered via ${provider} · URL: ${data.mediaUrl}`,
                },
                keyframeMediaId: media.id,
                remoteKeyframeUrl: data.mediaUrl,
                usedFallbackMock: false,
                summary: `Rendered image via ${provider}`,
              };
            }
          }
        } catch {
          // CORS-blocked image URL — keep remoteMediaUrl directly so UI can render <img src={remoteMediaUrl}>
        }
      }

      const isVideo = mode === 'video';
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
      return {
        takeInput: {
          label: `Auto ${isVideo ? 'VID' : 'IMG'} (${provider})`,
          markAsFinal,
          mode,
          target,
          promptText,
          negativePrompt,
          resultThumbnailMediaId: media.id,
          remoteMediaUrl: data.mediaUrl,
          remoteMediaMimeType: isVideo ? 'video/mp4' : 'image/png',
          notes: isVideo
            ? `Remote ${provider} video URL: ${data.mediaUrl}`
            : `Remote ${provider} image URL: ${data.mediaUrl}`,
        },
        keyframeMediaId: isVideo ? undefined : media.id,
        remoteKeyframeUrl: isVideo ? undefined : data.mediaUrl,
        usedFallbackMock: false,
        summary: isVideo
          ? `Rendered video via ${provider} (remote URL saved)`
          : `Rendered image via ${provider} (remote URL saved)`,
      };
    }

    if (typeof data.queuedRemoteId === 'string' && data.queuedRemoteId) {
      throw new Error(
        `[${provider}] Remote job ${data.queuedRemoteId} is still processing on upstream server (timed out waiting for immediate output). Retry shortly or use custom-webhook async callback.`,
      );
    }

    throw new Error(`[${provider}] Render succeeded but upstream did not return an image or media URL.`);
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
      label: `Preview ${mode} (Sandbox)`,
      markAsFinal: false,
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
