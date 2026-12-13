import type {
  AspectRatio,
  CameraAngle,
  CameraMotion,
  ChannelPublishStatus,
  CharacterSheetTag,
  CompilerMode,
  CompilerTarget,
  LightingStyle,
  ProductionStatus,
  ShotRole,
  SocialPlatform,
  VaultItemType,
} from './enums';
import type { IdentityDNA } from './persona';
import type { StageHandoffLog, WorkflowStage } from './teamWorkflow';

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
  /** URL ảnh/video lưu trên Cloudflare R2 (trả về qua Webhook Contract v1.0) */
  remoteMediaUrl?: string;
  remoteThumbnailUrl?: string;
  remoteMediaMimeType?: string;
  /** ID job webhook để chống trùng lặp khi callback retry */
  webhookJobId?: string;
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
  /** URL ảnh R2 đã duyệt (từ GPT Image Webhook) dùng làm start frame cho Meta AI Video */
  remoteKeyframeUrl?: string;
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
  delivery?: 'cloud' | 'accepted' | 'failed' | 'unknown';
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
  boardPositions?: Record<string, { x: number; y: number }>;
  outputVideo?: { relativePath: string; fileName: string };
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
