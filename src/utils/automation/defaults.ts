import type {
  AutomationRule,
  AutomationSecretStore,
  PersonaAutomationConfig,
  WebhookBridgeConfig,
} from '../../types/models';
import { createId } from '../id';

export function getTodayDateKey(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function parseValidDateKey(dateKey: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
  const resolved = match ? dateKey.trim() : getTodayDateKey();
  const [yyyy, mm, dd] = resolved.split('-').map(Number);
  return new Date(yyyy, mm - 1, dd);
}

export function addDaysToDateKey(baseDateKey: string, offsetDays: number): string {
  const d = parseValidDateKey(baseDateKey);
  d.setDate(d.getDate() + offsetDays);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getWeekdayFromDateKey(dateKey: string): 0 | 1 | 2 | 3 | 4 | 5 | 6 {
  return parseValidDateKey(dateKey).getDay() as 0 | 1 | 2 | 3 | 4 | 5 | 6;
}

export function createDefaultAutomationConfig(personaId: string): PersonaAutomationConfig {
  return {
    personaId,
    enabled: true,
    autonomyMode: 'semi-auto',
    lookaheadDays: 7,
    autoApplyRoutines: true,
    autoScriptEmptyActivities: true,
    autoRenderKeyframes: true,
    autoRenderVideos: false,
    autoMarkFirstTakeFinal: true,
    autoWatchLocalFolder: true,
    autoDistillMemory: true,
    autoAdaptChannels: true,
    autoDispatchWebhooks: false,
    usePerformanceFeedback: true,
    approvalGates: ['script-before-render', 'take-before-publish'],
    imageRenderProvider: 'mock-render',
    videoRenderProvider: 'mock-render',
    maxDailyGenerations: 20,
    generationsToday: 0,
    quotaDate: getTodayDateKey(),
    preferredPublishTimes: {
      tiktok: '19:30',
      instagram: '20:00',
      youtube: '18:30',
      facebook: '20:30',
    },
    updatedAt: Date.now(),
  };
}

export function createDefaultAutomationRules(personaId: string): AutomationRule[] {
  const now = Date.now();
  return [
    {
      id: createId('rule'),
      personaId,
      trigger: 'schedule_horizon_low',
      enabled: true,
      title: 'Rolling 7-Day Auto-Schedule',
      actionDescription:
        'Auto-apply active Routine Templates & generate missing episodes using top-performing insights.',
      targetStage: 'script',
      autoAssignRole: 'script',
      updatedAt: now,
    },
    {
      id: createId('rule'),
      personaId,
      trigger: 'activity_created_empty',
      enabled: true,
      title: 'Auto-Script 4-Shot 9:16 Storyboard',
      actionDescription:
        'When an activity has 0 shots, auto-write Hook/Body/Twist/CTA shots with Vault references.',
      targetStage: 'script',
      autoAssignRole: 'script',
      updatedAt: now,
    },
    {
      id: createId('rule'),
      personaId,
      trigger: 'shots_scripted',
      enabled: true,
      title: 'Auto-Handoff Script -> Gen AI & Enqueue Render',
      actionDescription:
        'Advance status to storyboarding/generating, assign Gen AI owner, and queue keyframe/video renders.',
      targetStage: 'gen-ai',
      autoAssignRole: 'gen-ai',
      updatedAt: now,
    },
    {
      id: createId('rule'),
      personaId,
      trigger: 'all_shots_finalized',
      enabled: true,
      title: 'Auto-Distill Memory + Adapt 4 Channels + Handoff Publishing',
      actionDescription:
        'Freeze Continuity Log, generate 4 platform-native Content Packs, and handoff to Publishing.',
      targetStage: 'publishing',
      autoAssignRole: 'publisher',
      updatedAt: now,
    },
    {
      id: createId('rule'),
      personaId,
      trigger: 'publish_time_due',
      enabled: true,
      title: 'Scheduled Webhook Publish Dispatcher',
      actionDescription:
        'Dispatch signed payload to n8n / Make / Custom Webhook when scheduled publish time arrives.',
      targetStage: 'publishing',
      autoAssignRole: 'publisher',
      updatedAt: now,
    },
    {
      id: createId('rule'),
      personaId,
      trigger: 'metrics_received',
      enabled: true,
      title: 'Closed-Loop Analytics Optimization',
      actionDescription:
        'Feed winning Story Arcs, Vault Items, and Hooks from inbound metrics back into Auto-Planner.',
      updatedAt: now,
    },
  ];
}

export function createDefaultWebhookBridge(personaId: string): WebhookBridgeConfig {
  return {
    personaId,
    outboundPublishUrl: '',
    outboundRenderUrl: '',
    outboundVideoRenderUrl: '',
    enabledPlatforms: ['tiktok', 'instagram', 'youtube', 'facebook'],
    autoRetryCount: 3,
    updatedAt: Date.now(),
  };
}

export function createDefaultAutomationSecrets(): AutomationSecretStore {
  return {
    falKey: '',
    replicateToken: '',
    customWebhookToken: '',
    webhookSigningSecret: '',
    inboundCallbackToken: `pos_cb_${Math.random().toString(36).slice(2, 12)}${Date.now().toString(36)}`,
  };
}
