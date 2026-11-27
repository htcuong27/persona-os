export type AssetType = 'character' | 'environment' | 'style';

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

export type CompilerTarget =
  | 'veo-3.1'
  | 'kling-3.0'
  | 'runway-gen-4.5'
  | 'wan-ltx';

export type AspectRatio = '16:9' | '9:16' | '1:1' | '2.39:1';

export type StoryboardViewMode = 'grid' | 'list';

export type Language = 'en' | 'vi';

/** Ảnh tham chiếu/keyframe lưu tách biệt trong bảng IndexedDB `media` */
export interface MediaRecord {
  id: string;
  projectId: string;
  blob: Blob;
  mimeType: string;
  fileName: string;
  width: number;
  height: number;
  sizeBytes: number;
  createdAt: number;
}

/** Thẻ Asset trong Asset & Character Bible */
export interface Asset {
  id: string;
  type: AssetType;
  name: string;
  /** Mô tả tiếng Anh cố định dùng trực tiếp khi biên dịch prompt */
  promptDescription: string;
  /** Ghi chú nội bộ (không đưa vào prompt) */
  notes?: string;
  /** Tham chiếu tới MediaRecord.id trong IndexedDB */
  referenceImageId?: string;
  createdAt: number;
  updatedAt: number;
}

/** Một cảnh quay đơn lẻ thuộc Scene */
export interface Shot {
  id: string;
  sceneId: string;
  order: number;
  title: string;
  /** Thời lượng dự kiến tính bằng giây (ví dụ: 4, 5, 8, 10) */
  durationSec: number;
  /** Ảnh keyframe/tham chiếu của shot (MediaRecord.id) */
  keyframeImageId?: string;
  /** Danh sách Asset.id gắn vào shot để giữ tính nhất quán */
  assetIds: string[];
  cameraAngle: CameraAngle;
  cameraMotion: CameraMotion;
  lighting: LightingStyle;
  /** Mô tả ánh sáng tùy chỉnh thêm (optional, tiếng Anh) */
  lightingNotes?: string;
  /** Hành động chính trong shot (tiếng Anh) */
  action: string;
  /** Lời thoại, SFX, ambient sound hoặc hướng dẫn âm thanh */
  audioDialogue: string;
  /** Negative prompt tùy chọn cho model hỗ trợ (vd: Wan/LTX, Kling) */
  negativePrompt?: string;
  /** Cho phép người dùng chỉnh tay prompt đã biên dịch theo từng model */
  promptOverrides: Partial<Record<CompilerTarget, string>>;
  createdAt: number;
  updatedAt: number;
}

/** Phân cảnh nhóm các Shot liên tiếp */
export interface Scene {
  id: string;
  order: number;
  title: string;
  summary?: string;
  collapsed?: boolean;
  shots: Shot[];
}

/** Dự án video hoàn chỉnh */
export interface Project {
  id: string;
  name: string;
  description?: string;
  aspectRatio: AspectRatio;
  defaultCompiler: CompilerTarget;
  assets: Asset[];
  scenes: Scene[];
  createdAt: number;
  updatedAt: number;
}

/** Kết quả trả về từ mỗi Prompt Compiler */
export interface CompiledPromptOutput {
  target: CompilerTarget;
  /** Prompt chính đã biên dịch */
  prompt: string;
  /** Negative prompt (nếu model hỗ trợ/cần thiết) */
  negativePrompt?: string;
  /** Ghi chú/khuyến nghị kỹ thuật ngắn cho model đó (vd: duration, motion strength) */
  hints: string[];
}

/** Schema cho file Export / Import JSON */
export interface SerializedMedia {
  id: string;
  mimeType: string;
  fileName: string;
  width: number;
  height: number;
  dataUrl: string;
}

export interface ShotCraftExportPayload {
  schemaVersion: 1;
  exportedAt: string;
  app: 'ShotCraft';
  project: Project;
  media: SerializedMedia[];
}

export type ToastVariant = 'info' | 'success' | 'error';

export interface ToastMessage {
  id: string;
  message: string;
  variant: ToastVariant;
}
