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
  | 'team';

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

/** Ảnh tham chiếu/keyframe/thumbnail lưu tách biệt trong bảng IndexedDB `media` */
export interface MediaRecord {
  id: string;
  personaId: string;
  blob: Blob;
  mimeType: string;
  fileName: string;
  width: number;
  height: number;
  sizeBytes: number;
  createdAt: number;
}

/** Hồ sơ ngoại hình & tính cách xuyên suốt của Persona */
export interface IdentityDNA {
  ageRange: string;
  faceAndHair: string;
  bodyAndBuild: string;
  voiceAndPacing: string;
  personality: string;
  catchphrases: string;
  filmingStyle: string;
}

/** Nhân vật AI trung tâm (Multi-Persona Mode) */
export interface Persona {
  id: string;
  name: string;
  niche: string;
  bio: string;
  avatarMediaId?: string;
  identity: IdentityDNA;
  /** Danh sách VaultItem.id (loại character-sheet) làm bộ ảnh mặc định */
  defaultCharacterSheetIds: string[];
  defaultImageCompiler: ImageCompilerTarget;
  defaultVideoCompiler: VideoCompilerTarget;
  createdAt: number;
  updatedAt: number;
}

/** Tài nguyên trong Media Vault của một Persona */
export interface VaultItem {
  id: string;
  personaId: string;
  type: VaultItemType;
  name: string;
  /** Mô tả tiếng Anh cố định đưa vào compiler */
  promptDescription: string;
  /** Ghi chú nội bộ / nguồn ảnh / link affiliate */
  notes?: string;
  sheetTag?: CharacterSheetTag;
  referenceImageId?: string;
  /** Tăng +1 mỗi khi sửa ảnh hoặc promptDescription */
  version: number;
  createdAt: number;
  updatedAt: number;
}

/** Trụ cột 2 (V2): Tuyến chuyện dài kỳ gom nhiều hoạt động */
export interface StoryArc {
  id: string;
  personaId: string;
  title: string;
  description: string;
  status: StoryArcStatus;
  color: StoryArcColor;
  startDate?: string;
  endDate?: string;
  createdAt: number;
  updatedAt: number;
}

/** Trụ cột 2 (V2): Cột mốc / sự kiện ký ức độc lập trong Continuity Log */
export interface ContinuityEntry {
  id: string;
  personaId: string;
  /** Ngày YYYY-MM-DD */
  date: string;
  storyArcId?: string;
  title: string;
  content: string;
  createdAt: number;
  updatedAt: number;
}

/** Trụ cột 3 (V2): Mẫu lịch sinh hoạt lặp theo tuần */
export interface RoutineTemplate {
  id: string;
  personaId: string;
  title: string;
  summary?: string;
  timeSlot: string;
  weekdays: Weekday[];
  aspectRatio: AspectRatio;
  storyArcId?: string;
  attachedVaultItemIds: string[];
  isActive: boolean;
  createdAt: number;
  updatedAt: number;
}

/** Bản chụp bất biến của 1 tài nguyên tại thời điểm lưu Take */
export interface VaultItemSnapshot {
  itemId: string;
  version: number;
  type: VaultItemType;
  name: string;
  promptDescription: string;
  referenceImageId?: string;
  sheetTag?: CharacterSheetTag;
}

/** Bản chụp bất biến toàn bộ tham chiếu đã dùng khi tạo Take */
export interface ReferenceSnapshot {
  capturedAt: number;
  personaName: string;
  identity: IdentityDNA;
  usedVaultItems: VaultItemSnapshot[];
  keyframeImageId?: string;
}

/** Take lưu kèm shot (V2 hỗ trợ nhiều Take: Take 1 / Take 2 / Final + liên kết file local MP4/ảnh gốc) */
export interface SavedTake {
  id: string;
  /** Nhãn hiển thị: vd "Take 1", "Take 2" */
  label?: string;
  /** Đánh dấu phiên bản chốt cuối cho shot */
  isFinal?: boolean;
  savedAt: number;
  mode: CompilerMode;
  target: CompilerTarget;
  promptText: string;
  negativePrompt?: string;
  resultThumbnailMediaId?: string;
  /** Đường dẫn tương đối tới file gốc (ảnh hoặc MP4) trong thư mục media local */
  localMediaRelativePath?: string;
  localMediaFileName?: string;
  localMediaMimeType?: string;
  notes?: string;
  snapshot: ReferenceSnapshot;
}

/** Một shot trong Storyboard của Activity (mặc định 9:16) */
export interface ActivityShot {
  id: string;
  order: number;
  role: ShotRole;
  title: string;
  durationSec: number;
  keyframeImageId?: string;
  /** Nếu có phần tử -> ghi đè bộ Character Sheet mặc định của Persona cho shot này */
  characterSheetIds: string[];
  /** Tài nguyên bổ sung gắn riêng ở cấp shot */
  vaultItemIds: string[];
  cameraAngle: CameraAngle;
  cameraMotion: CameraMotion;
  lighting: LightingStyle;
  lightingNotes?: string;
  action: string;
  audioDialogue: string;
  negativePrompt?: string;
  promptOverrides: Partial<Record<CompilerTarget, string>>;
  /** Take đang chọn / Final (giữ đồng bộ cho tương thích ngược V1) */
  selectedTake?: SavedTake;
  /** V2: Lịch sử nhiều Take (Take 1 / Take 2 / Final) */
  takes?: SavedTake[];
  createdAt: number;
  updatedAt: number;
}

/** Trụ cột 5 (V2): Ghi chú hiệu quả & chuyển đổi affiliate theo từng nền tảng */
export interface ChannelPerformance {
  views?: number;
  likes?: number;
  comments?: number;
  shares?: number;
  saves?: number;
  affiliateOrders?: number;
  revenueNote?: string;
  notes?: string;
  updatedAt?: number;
}

/** Thông tin xuất bản & Content Pack riêng từng nền tảng */
export interface ChannelPublishEntry {
  status: ChannelPublishStatus;
  hook: string;
  caption: string;
  hashtags: string;
  scheduledAt?: string;
  postUrl?: string;
  performance?: ChannelPerformance;
}

/** Hoạt động trong ngày — đơn vị trung tâm của Persona OS */
export interface Activity {
  id: string;
  personaId: string;
  /** Ngày định dạng YYYY-MM-DD */
  date: string;
  /** Khung giờ trong ngày định dạng HH:mm */
  timeSlot: string;
  title: string;
  summary?: string;
  /** V2: Gắn vào tuyến chuyện dài kỳ (Story Arc) */
  storyArcId?: string;
  /** V2: Nguồn Routine Template nếu được tạo từ mẫu lặp tuần */
  routineTemplateId?: string;
  /** V3: Công đoạn bàn giao nhóm (Script → Gen AI → Đăng kênh) */
  workflowStage?: WorkflowStage;
  /** V3: Thành viên phụ trách từng công đoạn (WorkflowStage -> TeamMember.id) */
  stageAssignees?: Partial<Record<WorkflowStage, string>>;
  /** V3: Lịch sử bàn giao công đoạn */
  handoffLogs?: StageHandoffLog[];
  productionStatus: ProductionStatus;
  aspectRatio: AspectRatio;
  /** Outfit, Location, Prop, Supporting Cast gắn ở cấp hoạt động */
  attachedVaultItemIds: string[];
  /** Trụ cột 2: Ghi chú continuity cho tập sau */
  continuityNote: string;
  shots: ActivityShot[];
  publishing: Record<SocialPlatform, ChannelPublishEntry>;
  createdAt: number;
  updatedAt: number;
}

/** Kết quả trả về từ mỗi Prompt Compiler */
export interface CompiledPromptOutput {
  mode: CompilerMode;
  target: CompilerTarget;
  prompt: string;
  negativePrompt?: string;
  hints: string[];
}

/** Schema cho file Export / Import Backup JSON (hỗ trợ cả V1 và V2) */
export interface SerializedMedia {
  id: string;
  mimeType: string;
  fileName: string;
  width: number;
  height: number;
  dataUrl: string;
}

export interface PersonaOSExportPayload {
  schemaVersion: 1 | 2 | 3;
  exportedAt: string;
  app: 'PersonaOS';
  persona: Persona;
  vaultItems: VaultItem[];
  activities: Activity[];
  storyArcs?: StoryArc[];
  continuityEntries?: ContinuityEntry[];
  routineTemplates?: RoutineTemplate[];
  teamMembers?: TeamMember[];
  media: SerializedMedia[];
}

/** V3: Phân quyền công đoạn nhóm (Script → Gen AI → Đăng kênh) */
export type TeamRole = 'admin' | 'script' | 'gen-ai' | 'publisher';

export type WorkflowStage = 'script' | 'gen-ai' | 'publishing';

export interface TeamMember {
  id: string;
  name: string;
  email?: string;
  role: TeamRole;
  avatarColor: StoryArcColor;
  isActive: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface StageHandoffLog {
  id: string;
  fromStage: WorkflowStage;
  toStage: WorkflowStage;
  actorName: string;
  actorRole: TeamRole;
  note?: string;
  createdAt: number;
}

/** V3: AI Copilot (BYOK Gemini / OpenAI-compatible + Offline Heuristic) */
export type CopilotProvider = 'offline-heuristic' | 'gemini' | 'openai-compatible';

export type CopilotSuggestionKind = 'daily-plan' | 'episode-script' | 'content-pack';

export interface CopilotSettings {
  provider: CopilotProvider;
  apiKey: string;
  model: string;
  baseUrl?: string;
}

export interface CopilotGeneratedShot {
  role: ShotRole;
  title: string;
  durationSec: number;
  cameraAngle: CameraAngle;
  cameraMotion: CameraMotion;
  lighting: LightingStyle;
  action: string;
  audioDialogue: string;
}

export interface CopilotActivitySuggestion {
  id: string;
  date: string;
  timeSlot: string;
  title: string;
  summary: string;
  storyArcId?: string;
  attachedVaultItemIds: string[];
  continuityNote: string;
  shots: CopilotGeneratedShot[];
  hook: string;
  caption: string;
  hashtags: string;
}

export interface CopilotRunRecord {
  id: string;
  personaId: string;
  kind: CopilotSuggestionKind;
  promptInput: string;
  provider: CopilotProvider;
  summary: string;
  suggestions: CopilotActivitySuggestion[];
  createdAt: number;
}

/** V3: Cloud Sync (Local-first + Optional REST/Supabase Adapter) */
export type CloudSyncProvider = 'none' | 'supabase-rest' | 'custom-rest';

export type CloudSyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

export interface CloudSyncConfig {
  provider: CloudSyncProvider;
  endpointUrl: string;
  apiKey: string;
  tableName: string;
  workspaceKey: string;
  includeMedia: boolean;
}

export interface CloudSyncLog {
  id: string;
  action: 'push' | 'pull' | 'test';
  status: 'success' | 'error';
  message: string;
  timestamp: number;
}

export type ToastVariant = 'info' | 'success' | 'error';

export interface ToastMessage {
  id: string;
  message: string;
  variant: ToastVariant;
}
