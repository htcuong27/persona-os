import type {
  ApprovalGateKind,
  AutomationAutonomyMode,
  AutomationRule,
  AutomationTriggerEvent,
  PersonaAutomationConfig,
  RenderProviderKind,
  SocialPlatform,
  WebhookBridgeConfig,
} from '../../../types/models';
import {
  PLATFORMS,
  TEAM_ROLES_LIST,
  WORKFLOW_STAGES_LIST,
  isNumber,
  isOneOf,
  isOptionalNumber,
  isOptionalString,
  isRecord,
  isString,
} from './primitives';

const AUTONOMY_MODES: readonly AutomationAutonomyMode[] = [
  'assist',
  'semi-auto',
  'full-autopilot',
];

const RENDER_PROVIDERS: readonly RenderProviderKind[] = [
  'mock-render',
  'local-folder-watch',
  'gemini-media',
  'fal-ai',
  'replicate',
  'openai-media',
  'custom-webhook',
];

const APPROVAL_GATES: readonly ApprovalGateKind[] = [
  'script-before-render',
  'take-before-publish',
];

const AUTOMATION_TRIGGERS: readonly AutomationTriggerEvent[] = [
  'schedule_horizon_low',
  'activity_created_empty',
  'shots_scripted',
  'all_shots_finalized',
  'publish_time_due',
  'metrics_received',
];

function isBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean';
}

function isPreferredPublishTimes(value: unknown): value is Record<SocialPlatform, string> {
  if (!isRecord(value)) return false;
  return PLATFORMS.every((platform) => isString(value[platform]));
}

export function isPersonaAutomationConfig(value: unknown): value is PersonaAutomationConfig {
  if (!isRecord(value)) return false;
  return (
    isString(value.personaId) &&
    isBoolean(value.enabled) &&
    isOneOf(value.autonomyMode, AUTONOMY_MODES) &&
    isNumber(value.lookaheadDays) &&
    isBoolean(value.autoApplyRoutines) &&
    isBoolean(value.autoScriptEmptyActivities) &&
    isBoolean(value.autoRenderKeyframes) &&
    isBoolean(value.autoRenderVideos) &&
    isBoolean(value.autoMarkFirstTakeFinal) &&
    isBoolean(value.autoWatchLocalFolder) &&
    isBoolean(value.autoDistillMemory) &&
    isBoolean(value.autoAdaptChannels) &&
    isBoolean(value.autoDispatchWebhooks) &&
    isBoolean(value.usePerformanceFeedback) &&
    Array.isArray(value.approvalGates) &&
    value.approvalGates.every((g) => isOneOf(g, APPROVAL_GATES)) &&
    isOneOf(value.imageRenderProvider, RENDER_PROVIDERS) &&
    isOneOf(value.videoRenderProvider, RENDER_PROVIDERS) &&
    isNumber(value.maxDailyGenerations) &&
    isNumber(value.generationsToday) &&
    isString(value.quotaDate) &&
    isPreferredPublishTimes(value.preferredPublishTimes) &&
    isNumber(value.updatedAt)
  );
}

export function isAutomationRule(value: unknown): value is AutomationRule {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isString(value.personaId) &&
    isOneOf(value.trigger, AUTOMATION_TRIGGERS) &&
    isBoolean(value.enabled) &&
    isString(value.title) &&
    isString(value.actionDescription) &&
    (value.targetStage === undefined || isOneOf(value.targetStage, WORKFLOW_STAGES_LIST)) &&
    (value.autoAssignRole === undefined || isOneOf(value.autoAssignRole, TEAM_ROLES_LIST)) &&
    isNumber(value.updatedAt)
  );
}

export function isWebhookBridgeConfig(value: unknown): value is WebhookBridgeConfig {
  if (!isRecord(value)) return false;
  return (
    isString(value.personaId) &&
    isString(value.outboundPublishUrl) &&
    isString(value.outboundRenderUrl) &&
    Array.isArray(value.enabledPlatforms) &&
    value.enabledPlatforms.every((p) => isOneOf(p, PLATFORMS)) &&
    isNumber(value.autoRetryCount) &&
    isOptionalNumber(value.lastTestedAt) &&
    (value.lastTestStatus === undefined ||
      value.lastTestStatus === 'success' ||
      value.lastTestStatus === 'error') &&
    isOptionalString(value.lastTestMessage) &&
    isNumber(value.updatedAt)
  );
}
