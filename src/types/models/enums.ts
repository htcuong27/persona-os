export type CameraMotion =
  | 'static'
  | 'pan-left'
  | 'pan-right'
  | 'tilt-up'
  | 'tilt-down'
  | 'zoom-in'
  | 'zoom-out'
  | 'dolly-in'
  | 'dolly-out'
  | 'tracking'
  | 'handheld'
  | 'orbit'
  | 'drone-aerial'
  | 'crane-jib';

export type CameraAngle =
  | 'eye-level'
  | 'low-angle'
  | 'high-angle'
  | 'birds-eye'
  | 'dutch-angle'
  | 'over-the-shoulder'
  | 'pov'
  | 'close-up'
  | 'extreme-close-up'
  | 'medium-shot'
  | 'wide-shot'
  | 'establishing';

export type LightingStyle =
  | 'natural-daylight'
  | 'golden-hour'
  | 'blue-hour'
  | 'neon-cyberpunk'
  | 'moody-chiaroscuro'
  | 'soft-overcast'
  | 'studio-three-point'
  | 'backlit-silhouette'
  | 'candlelight-warm'
  | 'harsh-noir';

export type AspectRatio = '9:16' | '16:9' | '1:1' | '2.39:1';

export type StoryboardViewMode = 'grid' | 'list';

export type PlannerViewMode = 'day' | 'week' | 'month' | 'kanban' | 'routines';

export type Language = 'en' | 'vi';

export type WorkspaceTab =
  | 'vault'
  | 'memory'
  | 'planner'
  | 'studio'
  | 'publishing'
  | 'copilot'
  | 'team'
  | 'automation';

export type VaultItemType =
  | 'character-sheet'
  | 'wardrobe'
  | 'location'
  | 'prop'
  | 'supporting-cast';

export type CharacterSheetTag =
  | 'front'
  | 'three-quarter'
  | 'profile'
  | 'full-body'
  | 'happy'
  | 'surprised'
  | 'focused'
  | 'other';

export type ProductionStatus =
  | 'idea'
  | 'storyboarding'
  | 'generating'
  | 'post-production'
  | 'ready';

export type ShotRole = 'hook' | 'body' | 'twist' | 'cta';

export type SocialPlatform = 'tiktok' | 'instagram' | 'youtube' | 'facebook';

export type ChannelPublishStatus = 'pending' | 'scheduled' | 'published' | 'skipped';

export type ImageCompilerTarget = 'flux' | 'midjourney' | 'nano-banana';

export type VideoCompilerTarget = 'veo-3.1' | 'kling-3.0' | 'runway-gen-4.5' | 'wan-ltx';

export type CompilerTarget = ImageCompilerTarget | VideoCompilerTarget;

export type CompilerMode = 'image' | 'video';

export type StoryArcStatus = 'active' | 'paused' | 'completed';

export type StoryArcColor = 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky' | 'violet';

/** 0 = Sun, 1 = Mon, ..., 6 = Sat */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type ToastVariant = 'info' | 'success' | 'error';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastMessage {
  id: string;
  message: string;
  variant: ToastVariant;
  action?: ToastAction;
}

/** V4: Autonomous Persona Engine enums */
export type AutomationAutonomyMode = 'assist' | 'semi-auto' | 'full-autopilot';

export type RenderProviderKind =
  | 'mock-render'
  | 'local-folder-watch'
  | 'gemini-media'
  | 'fal-ai'
  | 'replicate'
  | 'openai-media'
  | 'custom-webhook';

export type AutomationJobKind =
  | 'persona-genesis'
  | 'vision-describe-vault'
  | 'auto-plan-horizon'
  | 'auto-script-shots'
  | 'render-shot-image'
  | 'render-shot-video'
  | 'distill-continuity'
  | 'adapt-channel-packs'
  | 'dispatch-publish-webhook';

export type AutomationJobStatus =
  | 'queued'
  | 'awaiting-approval'
  | 'running'
  | 'waiting-file'
  | 'waiting-callback'
  | 'succeeded'
  | 'failed'
  | 'cancelled';

export type ApprovalGateKind = 'script-before-render' | 'take-before-publish';

export type AutomationTriggerEvent =
  | 'schedule_horizon_low'
  | 'activity_created_empty'
  | 'shots_scripted'
  | 'all_shots_finalized'
  | 'publish_time_due'
  | 'metrics_received';

export type AutomationLogLevel = 'info' | 'success' | 'warning' | 'error';
