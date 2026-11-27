import type { StateCreator } from 'zustand';
import type {
  AssetType,
  CompilerTarget,
  Language,
  MediaRecord,
  Project,
  Shot,
  StoryboardViewMode,
  ToastMessage,
  ToastVariant,
} from '../types/models';

export interface AssetInput {
  type: AssetType;
  name: string;
  promptDescription: string;
  notes?: string;
  referenceImageId?: string;
}

export type ShotPatch = Partial<
  Pick<
    Shot,
    | 'title'
    | 'durationSec'
    | 'keyframeImageId'
    | 'assetIds'
    | 'cameraAngle'
    | 'cameraMotion'
    | 'lighting'
    | 'lightingNotes'
    | 'action'
    | 'audioDialogue'
    | 'negativePrompt'
  >
>;

export interface ProjectSlice {
  projects: Project[];
  activeProjectId: string | null;
  isHydrated: boolean;
  isLoading: boolean;
  hydrate: () => Promise<void>;
  setActiveProject: (projectId: string) => Promise<void>;
  createProject: (name: string, description?: string) => Promise<void>;
  renameProject: (projectId: string, name: string) => Promise<void>;
  deleteProject: (projectId: string) => Promise<void>;
  importProjectPayload: (project: Project, mediaRecords: MediaRecord[]) => Promise<void>;
}

export interface AssetSlice {
  addAsset: (input: AssetInput) => Promise<void>;
  updateAsset: (assetId: string, input: AssetInput) => Promise<void>;
  deleteAsset: (assetId: string) => Promise<void>;
}

export interface StoryboardSlice {
  selectedShotId: string | null;
  addScene: (title?: string) => Promise<void>;
  renameScene: (sceneId: string, title: string) => Promise<void>;
  toggleSceneCollapsed: (sceneId: string) => Promise<void>;
  deleteScene: (sceneId: string) => Promise<void>;
  addShot: (sceneId: string) => Promise<void>;
  updateShot: (shotId: string, patch: ShotPatch) => Promise<void>;
  duplicateShot: (sceneId: string, shotId: string) => Promise<void>;
  deleteShot: (sceneId: string, shotId: string) => Promise<void>;
  reorderShot: (sceneId: string, fromIndex: number, toIndex: number) => Promise<void>;
  toggleAssetOnShot: (shotId: string, assetId: string) => Promise<void>;
}

export interface CompilerSlice {
  activeCompiler: CompilerTarget;
  setActiveCompiler: (target: CompilerTarget) => Promise<void>;
  setShotPromptOverride: (shotId: string, target: CompilerTarget, value: string) => Promise<void>;
  clearShotPromptOverride: (shotId: string, target: CompilerTarget) => Promise<void>;
}

export interface UiSlice {
  viewMode: StoryboardViewMode;
  language: Language;
  toasts: ToastMessage[];
  setLanguage: (language: Language) => Promise<void>;
  setViewMode: (mode: StoryboardViewMode) => void;
  selectShot: (shotId: string | null) => void;
  addToast: (message: string, variant?: ToastVariant) => void;
  dismissToast: (id: string) => void;
}

export type ShotCraftState = ProjectSlice &
  AssetSlice &
  StoryboardSlice &
  CompilerSlice &
  UiSlice;

export type SliceCreator<T> = StateCreator<ShotCraftState, [], [], T>;
