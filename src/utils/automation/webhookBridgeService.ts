import { getFinalShotTake } from '../../store/helpers';
import type {
  Activity,
  AutomationSecretStore,
  ChannelPerformance,
  ChannelPublishStatus,
  Persona,
  SocialPlatform,
  WebhookBridgeConfig,
} from '../../types/models';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export interface InboundWebhookEventItem {
  id: string;
  eventType: string;
  activityId: string;
  shotId?: string;
  platform?: SocialPlatform;
  status?: ChannelPublishStatus;
  postUrl?: string;
  performance?: Partial<ChannelPerformance>;
  /** Contract v1.0 media render callback fields (GPT Image / Meta AI Video + R2) */
  jobId?: string;
  renderMode?: 'image' | 'video';
  renderProvider?: string;
  renderStatus?: 'completed' | 'failed';
  mediaUrl?: string;
  thumbnailUrl?: string;
  mediaMimeType?: string;
  errorMessage?: string;
  createdAt: string;
}

const VALID_PLATFORMS = new Set<SocialPlatform>(['tiktok', 'instagram', 'youtube', 'facebook']);
const VALID_STATUSES = new Set<ChannelPublishStatus>([
  'pending',
  'scheduled',
  'published',
  'skipped',
]);

export function buildOutboundPublishPayload(
  persona: Persona,
  activity: Activity,
  platform: SocialPlatform,
): Record<string, unknown> {
  const entry = activity.publishing[platform];
  const finalTakes = activity.shots.map((shot) => {
    const take = getFinalShotTake(shot);
    return {
      shotId: shot.id,
      order: shot.order + 1,
      role: shot.role,
      title: shot.title,
      durationSec: shot.durationSec,
      localMediaRelativePath: take?.localMediaRelativePath,
      localMediaFileName: take?.localMediaFileName,
      takeMode: take?.mode,
      takeTarget: take?.target,
      notes: take?.notes,
    };
  });

  const callbackUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/api/webhooks/callback` : '/api/webhooks/callback';

  return {
    schema: 'PersonaOS-PublishDispatch-v4',
    personaId: persona.id,
    personaName: persona.name,
    activityId: activity.id,
    activityDate: activity.date,
    activityTitle: activity.title,
    aspectRatio: activity.aspectRatio,
    platform,
    contentPack: {
      hook: entry.hook,
      caption: entry.caption,
      hashtags: entry.hashtags,
      scheduledAt: entry.scheduledAt,
    },
    shots: finalTakes,
    callbackUrl,
  };
}

export async function dispatchChannelWebhook(params: {
  persona: Persona;
  activity: Activity;
  platform: SocialPlatform;
  webhookBridge: WebhookBridgeConfig;
  secrets: AutomationSecretStore;
}): Promise<{ ok: boolean; message: string }> {
  const targetUrl = params.webhookBridge.outboundPublishUrl.trim();
  if (!targetUrl) {
    return { ok: false, message: 'Outbound Publish Webhook URL is not configured.' };
  }

  const payload = buildOutboundPublishPayload(params.persona, params.activity, params.platform);

  try {
    // Try Cloudflare Worker signed proxy first
    const res = await fetch('/api/webhooks/dispatch', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetUrl,
        signingSecret: params.secrets.webhookSigningSecret,
        payload,
      }),
    });

    const data: unknown = await res.json().catch(() => null);
    if (res.ok && isRecord(data) && data.ok === true) {
      return {
        ok: true,
        message: typeof data.message === 'string' ? data.message : 'Dispatched via Worker proxy',
      };
    }

    // Fallback: direct browser POST when running purely local without Worker dev server
    if (res.status === 404 || res.status === 401) {
      const directRes = await fetch(targetUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return {
        ok: directRes.ok,
        message: directRes.ok
          ? `Delivered directly (${directRes.status})`
          : `Direct webhook HTTP ${directRes.status}`,
      };
    }

    const errMsg =
      isRecord(data) && typeof data.message === 'string'
        ? data.message
        : isRecord(data) && typeof data.error === 'string'
          ? data.error
          : `Dispatch failed (${res.status})`;
    return { ok: false, message: errMsg };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Network error dispatching webhook',
    };
  }
}

export async function scheduleCloudChannelWebhook(params: {
  persona: Persona;
  activity: Activity;
  platform: SocialPlatform;
  scheduledAt: string;
  webhookBridge: WebhookBridgeConfig;
  secrets: AutomationSecretStore;
}): Promise<{ ok: boolean; message: string }> {
  const targetUrl = params.webhookBridge.outboundPublishUrl.trim();
  if (!targetUrl) {
    return { ok: false, message: 'Outbound Publish Webhook URL is not configured.' };
  }

  const payload = buildOutboundPublishPayload(params.persona, params.activity, params.platform);
  try {
    const res = await fetch('/api/webhooks/schedule', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        personaId: params.persona.id,
        activityId: params.activity.id,
        platform: params.platform,
        scheduledAt: params.scheduledAt,
        targetUrl,
        inboundToken: params.secrets.inboundCallbackToken,
        payload,
      }),
    });
    if (!res.ok) {
      return { ok: false, message: `Cloud schedule unavailable (${res.status}) — kept local.` };
    }
    return { ok: true, message: 'Scheduled in Cloudflare D1 dispatch queue.' };
  } catch {
    return { ok: false, message: 'Offline — scheduled in local runner queue.' };
  }
}

export async function testOutboundWebhookPing(
  targetUrl: string,
  signingSecret: string,
  personaName: string,
): Promise<{ ok: boolean; message: string }> {
  if (!targetUrl.trim()) {
    return { ok: false, message: 'Enter an Outbound Webhook URL first.' };
  }
  const payload = {
    schema: 'PersonaOS-Ping-v4',
    event: 'ping',
    personaName,
    sentAt: new Date().toISOString(),
  };

  try {
    const res = await fetch('/api/webhooks/dispatch', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetUrl: targetUrl.trim(), signingSecret, payload }),
    });
    const data: unknown = await res.json().catch(() => null);
    if (res.ok && isRecord(data) && data.ok === true) {
      return {
        ok: true,
        message: typeof data.message === 'string' ? data.message : 'Ping OK (200)',
      };
    }
    if (res.status === 404 || res.status === 401) {
      const direct = await fetch(targetUrl.trim(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return {
        ok: direct.ok,
        message: direct.ok ? `Direct Ping OK (${direct.status})` : `Direct HTTP ${direct.status}`,
      };
    }
    return {
      ok: false,
      message:
        isRecord(data) && typeof data.message === 'string'
          ? data.message
          : `Ping failed (${res.status})`,
    };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : 'Ping failed' };
  }
}

export async function pullInboundWebhookEvents(
  personaId: string,
): Promise<InboundWebhookEventItem[]> {
  try {
    const res = await fetch(`/api/webhooks/events?personaId=${encodeURIComponent(personaId)}`, {
      credentials: 'include',
    });
    if (!res.ok) return [];
    const data: unknown = await res.json();
    if (!isRecord(data) || data.ok !== true || !Array.isArray(data.events)) return [];

    const out: InboundWebhookEventItem[] = [];
    for (const raw of data.events) {
      if (!isRecord(raw) || typeof raw.id !== 'string' || typeof raw.activityId !== 'string') {
        continue;
      }
      let parsedPayload: Record<string, unknown> = {};
      if (typeof raw.payloadJson === 'string') {
        try {
          const obj: unknown = JSON.parse(raw.payloadJson);
          if (isRecord(obj)) parsedPayload = obj;
        } catch {
          parsedPayload = {};
        }
      }

      const rawPlatform =
        typeof raw.platform === 'string'
          ? raw.platform
          : typeof parsedPayload.platform === 'string'
            ? parsedPayload.platform
            : '';
      const platform = VALID_PLATFORMS.has(rawPlatform as SocialPlatform)
        ? (rawPlatform as SocialPlatform)
        : undefined;

      const rawStatus = typeof parsedPayload.status === 'string' ? parsedPayload.status : '';
      const status = VALID_STATUSES.has(rawStatus as ChannelPublishStatus)
        ? (rawStatus as ChannelPublishStatus)
        : undefined;

      const perfRaw = isRecord(parsedPayload.performance) ? parsedPayload.performance : undefined;
      const performance: Partial<ChannelPerformance> | undefined = perfRaw
        ? {
            views: typeof perfRaw.views === 'number' ? perfRaw.views : undefined,
            likes: typeof perfRaw.likes === 'number' ? perfRaw.likes : undefined,
            comments: typeof perfRaw.comments === 'number' ? perfRaw.comments : undefined,
            shares: typeof perfRaw.shares === 'number' ? perfRaw.shares : undefined,
            saves: typeof perfRaw.saves === 'number' ? perfRaw.saves : undefined,
            affiliateOrders:
              typeof perfRaw.affiliateOrders === 'number' ? perfRaw.affiliateOrders : undefined,
            revenueNote:
              typeof perfRaw.revenueNote === 'string' ? perfRaw.revenueNote : undefined,
            notes: typeof perfRaw.notes === 'string' ? perfRaw.notes : undefined,
            updatedAt: Date.now(),
          }
        : undefined;

      const mediaObj = isRecord(parsedPayload.media) ? parsedPayload.media : undefined;
      const errorObj = isRecord(parsedPayload.error) ? parsedPayload.error : undefined;
      const eventType = typeof raw.eventType === 'string' ? raw.eventType : 'metrics_update';
      const rawRenderMode = typeof parsedPayload.mode === 'string' ? parsedPayload.mode : '';
      const renderMode: 'image' | 'video' | undefined =
        rawRenderMode === 'video' || eventType.includes('video')
          ? 'video'
          : rawRenderMode === 'image' || eventType.includes('image')
            ? 'image'
            : undefined;
      const renderStatus: 'completed' | 'failed' | undefined =
        parsedPayload.status === 'completed' || eventType.endsWith('_completed')
          ? 'completed'
          : parsedPayload.status === 'failed' || eventType.endsWith('_failed')
            ? 'failed'
            : undefined;
      const mediaUrl =
        mediaObj && typeof mediaObj.url === 'string'
          ? mediaObj.url
          : typeof parsedPayload.mediaUrl === 'string'
            ? parsedPayload.mediaUrl
            : undefined;
      const thumbnailUrl =
        mediaObj && typeof mediaObj.thumbnailUrl === 'string'
          ? mediaObj.thumbnailUrl
          : typeof parsedPayload.thumbnailUrl === 'string'
            ? parsedPayload.thumbnailUrl
            : undefined;
      const mediaMimeType =
        mediaObj && typeof mediaObj.mimeType === 'string'
          ? mediaObj.mimeType
          : typeof parsedPayload.mimeType === 'string'
            ? parsedPayload.mimeType
            : undefined;
      const errorMessage =
        errorObj && typeof errorObj.message === 'string'
          ? errorObj.message
          : typeof parsedPayload.error === 'string'
            ? parsedPayload.error
            : undefined;

      out.push({
        id: raw.id,
        eventType,
        activityId: raw.activityId,
        shotId:
          typeof raw.shotId === 'string' && raw.shotId
            ? raw.shotId
            : typeof parsedPayload.shotId === 'string'
              ? parsedPayload.shotId
              : undefined,
        platform,
        status,
        postUrl: typeof parsedPayload.postUrl === 'string' ? parsedPayload.postUrl : undefined,
        performance,
        jobId: typeof parsedPayload.jobId === 'string' ? parsedPayload.jobId : undefined,
        renderMode,
        renderProvider:
          typeof parsedPayload.provider === 'string' ? parsedPayload.provider : undefined,
        renderStatus,
        mediaUrl,
        thumbnailUrl,
        mediaMimeType,
        errorMessage,
        createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
      });
    }
    return out;
  } catch {
    return [];
  }
}

export async function ackInboundWebhookEvents(eventIds: string[]): Promise<void> {
  if (eventIds.length === 0) return;
  try {
    await fetch('/api/webhooks/events/ack', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventIds }),
    });
  } catch {
    // Non-fatal: unacked events remain queued for the next sync cycle
  }
}

/**
 * Generates and downloads a ready-to-import n8n workflow JSON connecting
 * Persona OS Outbound Publish Webhook -> 4-Platform Switch -> Inbound Metrics Callback.
 */
export function downloadN8nWorkflowBlueprint(
  persona: Persona,
  inboundToken: string,
): string {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://your-persona-os.pages.dev';
  const callbackUrl = `${origin}/api/webhooks/callback`;

  const workflow = {
    name: `Persona OS V4 Auto-Publisher — ${persona.name}`,
    nodes: [
      {
        id: 'persona-os-trigger',
        name: 'Persona OS Publish Webhook',
        type: 'n8n-nodes-base.webhook',
        typeVersion: 2,
        position: [240, 300],
        parameters: {
          httpMethod: 'POST',
          path: `persona-os-${persona.id.slice(-6)}`,
          responseMode: 'onReceived',
        },
      },
      {
        id: 'platform-router',
        name: 'Route By Platform',
        type: 'n8n-nodes-base.switch',
        typeVersion: 3,
        position: [520, 300],
        parameters: {
          rules: {
            values: [
              { outputKey: 'tiktok', conditions: { string: [{ value1: '={{$json.body.platform}}', value2: 'tiktok' }] } },
              { outputKey: 'instagram', conditions: { string: [{ value1: '={{$json.body.platform}}', value2: 'instagram' }] } },
              { outputKey: 'youtube', conditions: { string: [{ value1: '={{$json.body.platform}}', value2: 'youtube' }] } },
              { outputKey: 'facebook', conditions: { string: [{ value1: '={{$json.body.platform}}', value2: 'facebook' }] } },
            ],
          },
        },
      },
      {
        id: 'persona-os-callback',
        name: 'Send Published Status & Metrics Back to Persona OS',
        type: 'n8n-nodes-base.httpRequest',
        typeVersion: 4.2,
        position: [860, 300],
        parameters: {
          method: 'POST',
          url: callbackUrl,
          sendHeaders: true,
          headerParameters: {
            parameters: [
              { name: 'Authorization', value: `Bearer ${inboundToken}` },
              { name: 'Content-Type', value: 'application/json' },
            ],
          },
          sendBody: true,
          specifyBody: 'json',
          jsonBody: JSON.stringify(
            {
              eventType: 'metrics_update',
              personaId: '={{$json.body.personaId}}',
              activityId: '={{$json.body.activityId}}',
              platform: '={{$json.body.platform}}',
              status: 'published',
              postUrl: 'https://example.com/post-url',
              performance: {
                views: 12000,
                likes: 950,
                comments: 42,
                shares: 38,
                saves: 210,
                affiliateOrders: 5,
              },
            },
            null,
            2,
          ),
        },
      },
    ],
    connections: {
      'Persona OS Publish Webhook': {
        main: [[{ node: 'Route By Platform', type: 'main', index: 0 }]],
      },
      'Route By Platform': {
        main: [
          [{ node: 'Send Published Status & Metrics Back to Persona OS', type: 'main', index: 0 }],
          [{ node: 'Send Published Status & Metrics Back to Persona OS', type: 'main', index: 0 }],
          [{ node: 'Send Published Status & Metrics Back to Persona OS', type: 'main', index: 0 }],
          [{ node: 'Send Published Status & Metrics Back to Persona OS', type: 'main', index: 0 }],
        ],
      },
    },
  };

  const blob = new Blob([JSON.stringify(workflow, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const fileName = `persona-os-n8n-blueprint-${persona.id.slice(-6)}.json`;
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  return fileName;
}
