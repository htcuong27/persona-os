import type {
  ChannelPublishEntry,
  ChannelPublishStatus,
  CharacterSheetTag,
  CloudSyncConfig,
  CloudSyncProvider,
  CopilotProvider,
  CopilotSettings,
  IdentityDNA,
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
} from '../types/models';

export const VAULT_ITEM_TYPES: readonly VaultItemType[] = [
  'character-sheet',
  'wardrobe',
  'location',
  'prop',
  'supporting-cast',
];

export const CHARACTER_SHEET_TAGS: readonly CharacterSheetTag[] = [
  'front',
  'three-quarter',
  'profile',
  'full-body',
  'happy',
  'surprised',
  'focused',
  'other',
];

export const PRODUCTION_STATUSES: readonly ProductionStatus[] = [
  'idea',
  'storyboarding',
  'generating',
  'post-production',
  'ready',
];

export const SHOT_ROLES: readonly ShotRole[] = ['hook', 'body', 'twist', 'cta'];

export const SOCIAL_PLATFORMS: readonly SocialPlatform[] = [
  'tiktok',
  'instagram',
  'youtube',
  'facebook',
];

export const CHANNEL_PUBLISH_STATUSES: readonly ChannelPublishStatus[] = [
  'pending',
  'scheduled',
  'published',
  'skipped',
];

export const STORY_ARC_STATUSES: readonly StoryArcStatus[] = ['active', 'paused', 'completed'];

export const STORY_ARC_COLORS: readonly StoryArcColor[] = [
  'indigo',
  'emerald',
  'amber',
  'rose',
  'sky',
  'violet',
];

export const STORY_ARC_COLOR_STYLES: Record<
  StoryArcColor,
  { badge: string; dot: string; border: string }
> = {
  indigo: {
    badge: 'border-indigo-500/40 bg-indigo-500/15 text-indigo-300',
    dot: 'bg-indigo-400',
    border: 'border-l-indigo-500',
  },
  emerald: {
    badge: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
    dot: 'bg-emerald-400',
    border: 'border-l-emerald-500',
  },
  amber: {
    badge: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
    dot: 'bg-amber-400',
    border: 'border-l-amber-500',
  },
  rose: {
    badge: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
    dot: 'bg-rose-400',
    border: 'border-l-rose-500',
  },
  sky: {
    badge: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
    dot: 'bg-sky-400',
    border: 'border-l-sky-500',
  },
  violet: {
    badge: 'border-violet-500/40 bg-violet-500/15 text-violet-300',
    dot: 'bg-violet-400',
    border: 'border-l-violet-500',
  },
};

/** Thứ tự hiển thị tuần từ Thứ 2 đến Chủ Nhật */
export const WEEKDAYS_ORDERED: readonly Weekday[] = [1, 2, 3, 4, 5, 6, 0];

/** Mặc định ưu tiên 1 đích Ảnh + 1 đích Video */
export const DEFAULT_IMAGE_COMPILER: ImageCompilerTarget = 'flux';
export const DEFAULT_VIDEO_COMPILER: VideoCompilerTarget = 'kling-3.0';

export const EMPTY_IDENTITY_DNA: IdentityDNA = {
  ageRange: '',
  faceAndHair: '',
  bodyAndBuild: '',
  voiceAndPacing: '',
  personality: '',
  catchphrases: '',
  filmingStyle: '',
};

export function createEmptyPublishingMap(): Record<SocialPlatform, ChannelPublishEntry> {
  return {
    tiktok: { status: 'pending', hook: '', caption: '', hashtags: '' },
    instagram: { status: 'pending', hook: '', caption: '', hashtags: '' },
    youtube: { status: 'pending', hook: '', caption: '', hashtags: '' },
    facebook: { status: 'pending', hook: '', caption: '', hashtags: '' },
  };
}

export const TEAM_ROLES: readonly TeamRole[] = ['admin', 'script', 'gen-ai', 'publisher'];

export const WORKFLOW_STAGES: readonly WorkflowStage[] = ['script', 'gen-ai', 'publishing'];

export const COPILOT_PROVIDERS: readonly CopilotProvider[] = [
  'offline-heuristic',
  'gemini',
  'openai-compatible',
];

export const CLOUD_SYNC_PROVIDERS: readonly CloudSyncProvider[] = [
  'none',
  'supabase-rest',
  'custom-rest',
];

export const TEAM_ROLE_STYLES: Record<TeamRole, string> = {
  admin: 'border-indigo-500/40 bg-indigo-500/15 text-indigo-300',
  script: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  'gen-ai': 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  publisher: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
};

export const WORKFLOW_STAGE_STYLES: Record<
  WorkflowStage,
  { badge: string; headerBorder: string; accent: string }
> = {
  script: {
    badge: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
    headerBorder: 'border-t-2 border-t-amber-500/70',
    accent: 'text-amber-300',
  },
  'gen-ai': {
    badge: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
    headerBorder: 'border-t-2 border-t-sky-500/70',
    accent: 'text-sky-300',
  },
  publishing: {
    badge: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
    headerBorder: 'border-t-2 border-t-emerald-500/70',
    accent: 'text-emerald-300',
  },
};

export const DEFAULT_COPILOT_SETTINGS: CopilotSettings = {
  provider: 'offline-heuristic',
  apiKey: '',
  model: 'gemini-2.5-flash',
  baseUrl: 'https://api.openai.com/v1',
};

export const DEFAULT_CLOUD_SYNC_CONFIG: CloudSyncConfig = {
  provider: 'none',
  endpointUrl: '',
  apiKey: '',
  tableName: 'persona_os_snapshots',
  workspaceKey: 'default-workspace',
  includeMedia: false,
};
