import { getFinalShotTake } from '../../store/helpers';
import { getProviderCredentials } from '../copilot/settings';
import type {
  Activity,
  ApprovalGateItem,
  AutomationJob,
  AutomationSecretStore,
  CopilotSettings,
  PersonaAutomationConfig,
  RenderProviderKind,
  WebhookBridgeConfig,
} from '../../types/models';

export interface RuntimeHealthSnapshot {
  ok: boolean;
  runtime?: string;
  qwen35?: RuntimeHealthSnapshot['qwen4'];
  qwen4?: 'available' | 'memory' | 'offline' | 'missing';
  copilotSecrets?: { gemini?: boolean; groq?: boolean; openai?: boolean };
  automationSecrets?: { fal?: boolean; replicate?: boolean; webhookSigning?: boolean };
}

export type DiagnosticCheckStatus = 'manual' | 'ready' | 'simulated' | 'blocked';

export type DiagnosticActionTarget = 'ai-keys' | 'webhooks' | 'approvals' | 'queue' | 'studio-board';

export interface RuntimeCheckResult {
  id: 'backend' | 'copilot' | 'img' | 'vid' | 'publish';
  status: DiagnosticCheckStatus;
  detailKey:
    | 'backendLocalDev'
    | 'backendCloudflare'
    | 'backendOffline'
    | 'qwen4'
    | 'copilotHeuristic'
    | 'copilotMissingKey'
    | 'copilotReady'
    | 'renderMock'
    | 'renderLocalWatch'
    | 'renderVideoUnsupported'
    | 'renderMissingWebhook'
    | 'renderMissingKey'
    | 'renderReady'
    | 'publishNotConfigured'
    | 'publishReady';
  provider?: string;
  source?: string;
  host?: string;
  actionTarget?: DiagnosticActionTarget;
}

export interface PipelineBlockersSummary {
  pendingGates: number;
  failedCount: number;
  latestFailedMessage?: string;
  missingOutputCount: number;
  firstMissingOutputId?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseRuntimeHealthPayload(raw: unknown): RuntimeHealthSnapshot | null {
  if (!isRecord(raw) || raw.ok !== true) return null;
  const copilot = isRecord(raw.copilotSecrets) ? raw.copilotSecrets : undefined;
  const auto = isRecord(raw.automationSecrets) ? raw.automationSecrets : undefined;
  return {
    ok: true,
    qwen35: raw.qwen35 === 'available' || raw.qwen35 === 'memory' || raw.qwen35 === 'missing' ||
      raw.qwen35 === 'offline' ? raw.qwen35 : undefined,
    qwen4: raw.qwen4 === 'available' || raw.qwen4 === 'memory' || raw.qwen4 === 'missing' ||
      raw.qwen4 === 'offline' ? raw.qwen4 : undefined,
    runtime: typeof raw.runtime === 'string' ? raw.runtime : undefined,
    copilotSecrets: copilot
      ? {
          gemini: Boolean(copilot.gemini),
          groq: Boolean(copilot.groq),
          openai: Boolean(copilot.openai),
        }
      : undefined,
    automationSecrets: auto
      ? {
          fal: Boolean(auto.fal),
          replicate: Boolean(auto.replicate),
          webhookSigning: Boolean(auto.webhookSigning),
        }
      : undefined,
  };
}

export function extractSafeHost(rawUrl: string): string {
  try {
    return new URL(rawUrl).host;
  } catch {
    return rawUrl.slice(0, 40);
  }
}

function evaluateRenderCheck(
  id: 'img' | 'vid',
  provider: RenderProviderKind,
  mode: 'image' | 'video',
  health: RuntimeHealthSnapshot | null,
  copilotSettings: CopilotSettings,
  secrets: AutomationSecretStore,
  webhookBridge: WebhookBridgeConfig | null,
): RuntimeCheckResult {
  if (provider === 'mock-render') {
    return { id, status: 'manual', detailKey: 'renderMock', provider };
  }
  if (provider === 'local-folder-watch') {
    return { id, status: 'simulated', detailKey: 'renderLocalWatch', provider };
  }
  if (!health) {
    return { id, status: 'blocked', detailKey: 'backendOffline', provider };
  }
  if (mode === 'video' && (provider === 'gemini-media' || provider === 'openai-media')) {
    return { id, status: 'blocked', detailKey: 'renderVideoUnsupported', provider };
  }
  if (provider === 'custom-webhook') {
    const targetUrl =
      mode === 'video'
        ? webhookBridge?.outboundVideoRenderUrl?.trim() || webhookBridge?.outboundRenderUrl?.trim()
        : webhookBridge?.outboundRenderUrl?.trim();
    if (!targetUrl) {
      return {
        id,
        status: 'blocked',
        detailKey: 'renderMissingWebhook',
        provider,
        actionTarget: 'webhooks',
      };
    }
    return {
      id,
      status: 'ready',
      detailKey: 'renderReady',
      provider,
      host: extractSafeHost(targetUrl),
    };
  }

  const hasKey =
    (provider === 'gemini-media' &&
      Boolean(
        getProviderCredentials(copilotSettings, 'gemini').apiKey.trim() ||
          health.copilotSecrets?.gemini,
      )) ||
    (provider === 'openai-media' &&
      Boolean(
        getProviderCredentials(copilotSettings, 'openai-compatible').apiKey.trim() ||
          health.copilotSecrets?.openai,
      )) ||
    (provider === 'fal-ai' && Boolean(secrets.falKey.trim() || health.automationSecrets?.fal)) ||
    (provider === 'replicate' &&
      Boolean(secrets.replicateToken.trim() || health.automationSecrets?.replicate));

  if (!hasKey) {
    return {
      id,
      status: 'blocked',
      detailKey: 'renderMissingKey',
      provider,
      actionTarget: provider === 'gemini-media' || provider === 'openai-media' ? 'ai-keys' : 'webhooks',
    };
  }
  return { id, status: 'ready', detailKey: 'renderReady', provider };
}

export function evaluateRuntimeChecks(params: {
  health: RuntimeHealthSnapshot | null;
  config: PersonaAutomationConfig;
  copilotSettings: CopilotSettings;
  secrets: AutomationSecretStore;
  webhookBridge: WebhookBridgeConfig | null;
}): RuntimeCheckResult[] {
  const { health, config, copilotSettings, secrets, webhookBridge } = params;

  const backend: RuntimeCheckResult = health
    ? {
        id: 'backend',
        status: 'ready',
        detailKey: health.runtime === 'vite-local-dev' ? 'backendLocalDev' : 'backendCloudflare',
      }
    : { id: 'backend', status: 'blocked', detailKey: 'backendOffline' };

  let copilot: RuntimeCheckResult;
  if (copilotSettings.provider === 'qwen4-local' || copilotSettings.provider === 'qwen35-local') {
    const key = copilotSettings.provider === 'qwen35-local' ? 'qwen35' : 'qwen4';
    copilot = {
      id: 'copilot', detailKey: 'qwen4',
      status: health?.[key] === 'available' ? 'ready' : 'blocked',
      actionTarget: 'ai-keys',
    };
  } else if (copilotSettings.provider === 'offline-heuristic') {
    copilot = {
      id: 'copilot',
      status: 'simulated',
      detailKey: 'copilotHeuristic',
      actionTarget: 'ai-keys',
    };
  } else {
    const hasClientKey = Boolean(copilotSettings.apiKey.trim());
    const hasServerKey =
      copilotSettings.provider === 'gemini'
        ? Boolean(health?.copilotSecrets?.gemini)
        : copilotSettings.provider === 'groq'
          ? Boolean(health?.copilotSecrets?.groq)
          : Boolean(health?.copilotSecrets?.openai);
    if (hasClientKey || hasServerKey) {
      copilot = {
        id: 'copilot',
        status: 'ready',
        detailKey: 'copilotReady',
        provider: copilotSettings.provider,
        source: hasClientKey ? 'BYOK Key' : '.dev.vars / Worker Secret',
      };
    } else {
      copilot = {
        id: 'copilot',
        status: 'blocked',
        detailKey: 'copilotMissingKey',
        provider: copilotSettings.provider,
        actionTarget: 'ai-keys',
      };
    }
  }

  const publishUrl = webhookBridge?.outboundPublishUrl?.trim() ?? '';
  const publish: RuntimeCheckResult = publishUrl
    ? {
        id: 'publish',
        status: 'ready',
        detailKey: 'publishReady',
        host: extractSafeHost(publishUrl),
      }
    : {
        id: 'publish',
        status: config.autoDispatchWebhooks ? 'blocked' : 'manual',
        detailKey: 'publishNotConfigured',
        actionTarget: config.autoDispatchWebhooks ? 'webhooks' : undefined,
      };

  return [
    backend,
    copilot,
    evaluateRenderCheck('img', config.imageRenderProvider, 'image', health, copilotSettings, secrets, webhookBridge),
    evaluateRenderCheck('vid', config.videoRenderProvider, 'video', health, copilotSettings, secrets, webhookBridge),
    publish,
  ];
}

export function computePipelineBlockers(
  activities: Activity[],
  approvalGates: ApprovalGateItem[],
  automationJobs: AutomationJob[],
): PipelineBlockersSummary {
  const pendingGates = approvalGates.filter((g) => g.status === 'pending').length;
  const failedJobs = automationJobs.filter((j) => j.status === 'failed');
  const missingOutputActivities = activities.filter(
    (act) =>
      act.shots.length > 0 &&
      act.shots.every((s) => Boolean(getFinalShotTake(s))) &&
      !act.outputVideo,
  );
  return {
    pendingGates,
    failedCount: failedJobs.length,
    latestFailedMessage: failedJobs[0]?.errorMessage,
    missingOutputCount: missingOutputActivities.length,
    firstMissingOutputId: missingOutputActivities[0]?.id,
  };
}
