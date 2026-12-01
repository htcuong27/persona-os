import type {
  AspectRatio,
  CharacterSheetTag,
  ImageCompilerTarget,
  StoryArcColor,
  StoryArcStatus,
  VaultItemType,
  VideoCompilerTarget,
  Weekday,
} from './enums';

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

/** Một nút cảnh (Scene Node) trên bảng Story Arc nối dây */
export interface StoryArcGraphNode {
  id: string;
  title: string;
  note?: string;
  x: number;
  y: number;
  /** Danh sách VaultItem.id làm ảnh tham chiếu (nhân vật A, bối cảnh, trang phục...) */
  vaultItemIds: string[];
  /** Liên kết tùy chọn tới Activity trong Planner/Studio */
  activityId?: string;
}

/** Đường nối giữa hai nút cảnh trong Story Arc */
export interface StoryArcGraphEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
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
  /** Bảng trực quan các cảnh & đường nối (Visual Story Flow) */
  graphNodes?: StoryArcGraphNode[];
  graphEdges?: StoryArcGraphEdge[];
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
