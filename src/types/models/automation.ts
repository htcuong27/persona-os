import type {
  ApprovalGateKind,
  AspectRatio,
  AutomationAutonomyMode,
  AutomationJobKind,
  AutomationJobStatus,
  AutomationLogLevel,
  AutomationTriggerEvent,
  CharacterSheetTag,
  ImageCompilerTarget,
  RenderProviderKind,
  SocialPlatform,
  StoryArcColor,
  VaultItemType,
  VideoCompilerTarget,
  Weekday,
} from './enums';
import type { IdentityDNA } from './persona';
import type { TeamRole, WorkflowStage } from './teamWorkflow';

/** V4: Cấu hình tự hành theo từng Persona */
export interface PersonaAutomationConfig {
  personaId: string;
  enabled: boolean;
  autonomyMode: AutomationAutonomyMode;
  /** Số ngày tự động lên lịch trước (Rolling Horizon) */
  lookaheadDays: number;
  autoApplyRoutines: boolean;
  autoScriptEmptyActivities: boolean;
  autoRenderKeyframes: boolean;
  autoRenderVideos: boolean;
  autoMarkFirstTakeFinal: boolean;
  autoWatchLocalFolder: boolean;
  autoDistillMemory: boolean;
  autoAdaptChannels: boolean;
  autoDispatchWebhooks: boolean;
  usePerformanceFeedback: boolean;
  approvalGates: ApprovalGateKind[];
  imageRenderProvider: RenderProviderKind;
  videoRenderProvider: RenderProviderKind;
  maxDailyGenerations: number;
  generationsToday: number;
  /** YYYY-MM-DD để tự động reset hạn mức mỗi ngày */
  quotaDate: string;
  preferredPublishTimes: Record<SocialPlatform, string>;
  updatedAt: number;
}

/** V4: Công việc trong hàng đợi tự động hoá */
export interface AutomationJob {
  id: string;
  personaId: string;
  kind: AutomationJobKind;
  status: AutomationJobStatus;
  priority: number;
  activityId?: string;
  shotId?: string;
  vaultItemId?: string;
  platform?: SocialPlatform;
  title: string;
  payloadJson: string;
  resultSummary?: string;
  errorMessage?: string;
  attempts: number;
  maxAttempts: number;
  scheduledFor: number;
  startedAt?: number;
  completedAt?: number;
  createdAt: number;
  updatedAt: number;
}

/** V4: Cổng duyệt 1 chạm (Semi-Auto Approval Gate) */
export interface ApprovalGateItem {
  id: string;
  personaId: string;
  gateKind: ApprovalGateKind;
  status: 'pending' | 'approved' | 'rejected';
  activityId: string;
  shotId?: string;
  title: string;
  summary: string;
  previewDataJson: string;
  resumeJobKind: AutomationJobKind;
  createdAt: number;
  resolvedAt?: number;
}

/** V4: Quy tắc sự kiện -> hành động (Pipeline Rule Engine) */
export interface AutomationRule {
  id: string;
  personaId: string;
  trigger: AutomationTriggerEvent;
  enabled: boolean;
  title: string;
  actionDescription: string;
  targetStage?: WorkflowStage;
  autoAssignRole?: TeamRole;
  updatedAt: number;
}

/** V4: Cấu hình cầu nối Webhook Outbound / Inbound (không chứa secret) */
export interface WebhookBridgeConfig {
  personaId: string;
  outboundPublishUrl: string;
  /** Outbound Webhook tạo ảnh (GPT Image + R2) */
  outboundRenderUrl: string;
  /** Outbound Webhook tạo video (Meta AI Video + R2) */
  outboundVideoRenderUrl?: string;
  enabledPlatforms: SocialPlatform[];
  autoRetryCount: number;
  lastTestedAt?: number;
  lastTestStatus?: 'success' | 'error';
  lastTestMessage?: string;
  updatedAt: number;
}

/**
 * V4: Khoá bí mật riêng cho Render & Webhook — CHỈ lưu cục bộ trong `db.meta`,
 * tuyệt đối không xuất ra Backup JSON.
 */
export interface AutomationSecretStore {
  falKey: string;
  replicateToken: string;
  customWebhookToken: string;
  webhookSigningSecret: string;
  inboundCallbackToken: string;
}

/** V4: Nhật ký kiểm toán hệ thống tự động hoá */
export interface AutomationRunLog {
  id: string;
  personaId: string;
  jobId?: string;
  kind: AutomationJobKind | 'system';
  level: AutomationLogLevel;
  title: string;
  detail: string;
  createdAt: number;
}

/** V4: Kết quả phân tích vòng lặp hiệu quả (Analytics Feedback Loop) */
export interface PerformanceFeedbackSummary {
  totalTrackedPosts: number;
  topArcIds: string[];
  topArcTitles: string[];
  topVaultItemIds: string[];
  topVaultItemNames: string[];
  bestPlatform: SocialPlatform | null;
  bestTimeSlots: Partial<Record<SocialPlatform, string>>;
  winningHooks: string[];
  promptDirective: string;
}

/** V4: Bản thiết kế sinh ra từ 1-Prompt Persona Genesis */
export interface PersonaGenesisBlueprint {
  name: string;
  niche: string;
  bio: string;
  identity: IdentityDNA;
  defaultImageCompiler: ImageCompilerTarget;
  defaultVideoCompiler: VideoCompilerTarget;
  starterVaultItems: Array<{
    type: VaultItemType;
    name: string;
    promptDescription: string;
    notes?: string;
    sheetTag?: CharacterSheetTag;
  }>;
  starterStoryArc: {
    title: string;
    description: string;
    color: StoryArcColor;
  };
  starterRoutines: Array<{
    title: string;
    summary: string;
    timeSlot: string;
    weekdays: Weekday[];
    aspectRatio: AspectRatio;
  }>;
}

/** V4: Kết quả bóc tách ảnh tham chiếu bằng AI Vision */
export interface VisionDescribeResult {
  name: string;
  suggestedType: VaultItemType;
  suggestedSheetTag?: CharacterSheetTag;
  promptDescription: string;
  notes?: string;
  usedFallback: boolean;
  errorMessage?: string;
}

/** Tóm tắt kết quả thực tế sau mỗi lần chạy Autopilot Cycle */
export interface AutopilotCycleSummary {
  personaId: string;
  ranAt: number;
  plannedEpisodes: number;
  ingestedLocalFiles: number;
  syncedWebhooks: number;
  jobsSucceeded: number;
  jobsFailed: number;
  lastError?: string;
  gatesCreated: number;
  pendingGatesTotal: number;
  blockedMissingOutputVideoCount: number;
  blockedMissingOutputActivityId?: string;
  webhookDispatchCount: number;
  destinationHint: 'planner' | 'studio' | 'approvals' | 'queue' | 'publishing' | 'idle';
}
