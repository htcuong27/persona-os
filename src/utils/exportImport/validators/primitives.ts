import type {
  AspectRatio,
  ChannelPublishStatus,
  CharacterSheetTag,
  CompilerMode,
  CompilerTarget,
  ImageCompilerTarget,
  ProductionStatus,
  ShotRole,
  SocialPlatform,
  StoryArcColor,
  StoryArcStatus,
  TeamRole,
  VaultItemType,
  VideoCompilerTarget,
  Weekday,
  WorkflowStage,
} from '../../../types/models';

export const VAULT_TYPES: readonly VaultItemType[] = [
  'character-sheet',
  'wardrobe',
  'location',
  'prop',
  'supporting-cast',
];
export const SHEET_TAGS: readonly CharacterSheetTag[] = [
  'front',
  'three-quarter',
  'profile',
  'full-body',
  'happy',
  'surprised',
  'focused',
  'other',
];
export const PROD_STATUSES: readonly ProductionStatus[] = [
  'idea',
  'storyboarding',
  'generating',
  'post-production',
  'ready',
];
export const SHOT_ROLES: readonly ShotRole[] = ['hook', 'body', 'twist', 'cta'];
export const PLATFORMS: readonly SocialPlatform[] = ['tiktok', 'instagram', 'youtube', 'facebook'];
export const PUBLISH_STATUSES: readonly ChannelPublishStatus[] = [
  'pending',
  'scheduled',
  'published',
  'skipped',
];
export const IMAGE_TARGETS: readonly ImageCompilerTarget[] = ['flux', 'midjourney', 'nano-banana'];
export const VIDEO_TARGETS: readonly VideoCompilerTarget[] = [
  'veo-3.1',
  'kling-3.0',
  'runway-gen-4.5',
  'wan-ltx',
];
export const ASPECT_RATIOS: readonly AspectRatio[] = ['9:16', '16:9', '1:1', '2.39:1'];
export const ARC_STATUSES: readonly StoryArcStatus[] = ['active', 'paused', 'completed'];
export const ARC_COLORS: readonly StoryArcColor[] = [
  'indigo',
  'emerald',
  'amber',
  'rose',
  'sky',
  'violet',
];
export const TEAM_ROLES_LIST: readonly TeamRole[] = ['admin', 'script', 'gen-ai', 'publisher'];
export const WORKFLOW_STAGES_LIST: readonly WorkflowStage[] = ['script', 'gen-ai', 'publishing'];

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isString(value: unknown): value is string {
  return typeof value === 'string';
}

export function isOptionalString(value: unknown): value is string | undefined {
  return value === undefined || typeof value === 'string';
}

export function isOptionalBoolean(value: unknown): value is boolean | undefined {
  return value === undefined || typeof value === 'boolean';
}

export function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function isOptionalNumber(value: unknown): value is number | undefined {
  return value === undefined || isNumber(value);
}

export function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

export function isOneOf<T extends string>(value: unknown, list: readonly T[]): value is T {
  return typeof value === 'string' && list.includes(value as T);
}

export function isWeekday(value: unknown): value is Weekday {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 6
  );
}

export function isCompilerMode(value: unknown): value is CompilerMode {
  return value === 'image' || value === 'video';
}

export function isCompilerTarget(value: unknown): value is CompilerTarget {
  return isOneOf(value, IMAGE_TARGETS) || isOneOf(value, VIDEO_TARGETS);
}
