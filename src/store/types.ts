import type { StateCreator } from 'zustand';
import type {
  Activity,
  ActivityShot,
  AspectRatio,
  ChannelPublishEntry,
  CharacterSheetTag,
  CompilerMode,
  CompilerTarget,
  IdentityDNA,
  ImageCompilerTarget,
  Language,
  MediaRecord,
  Persona,
  ProductionStatus,
  ShotRole,
  SocialPlatform,
  StoryboardViewMode,
  ToastMessage,
  ToastVariant,
  VaultItem,
  VaultItemType,
  VideoCompilerTarget,
  WorkspaceTab,
} from '../types/models';

export interface CreatePersonaInput {
  name: string;
  niche: string;
  bio: string;
  avatarMediaId?: string;
  identity: IdentityDNA;
  defaultImageCompiler?: ImageCompilerTarget;
  defaultVideoCompiler?: VideoCompilerTarget;
}

export interface PersonaPatch {
  name?: string;
  niche?: string;
  bio?: string;
  avatarMediaId?: string;
  defaultImageCompiler?: ImageCompilerTarget;
  defaultVideoCompiler?: VideoCompilerTarget;
}

export interface VaultItemInput {
  type: VaultItemType;
  name: string;
  promptDescription: string;
  notes?: string;
  sheetTag?: CharacterSheetTag;
  referenceImageId?: string;
}

export interface ActivityInput {
  date: string;
  timeSlot: string;
  title: string;
  summary?: string;
  aspectRatio?: AspectRatio;
  attachedVaultItemIds?: string[];
  continuityNote?: string;
}

export type ActivityPatch = Partial<
  Pick<
    Activity,
    | 'date'
    | 'timeSlot'
    | 'title'
    | 'summary'
    | 'productionStatus'
    | 'aspectRatio'
    | 'attachedVaultItemIds'
    | 'continuityNote'
  >
>;

export type ShotPatch = Partial<
  Pick<
    ActivityShot,
    | 'role'
    | 'title'
    | 'durationSec'
    | 'keyframeImageId'
    | 'characterSheetIds'
    | 'vaultItemIds'
    | 'cameraAngle'
    | 'cameraMotion'
    | 'lighting'
    | 'lightingNotes'
    | 'action'
    | 'audioDialogue'
    | 'negativePrompt'
  >
>;

export interface SaveTakeInput {
  mode: CompilerMode;
  target: CompilerTarget;
  promptText: string;
  negativePrompt?: string;
  resultThumbnailMediaId?: string;
  notes?: string;
}

export interface PersonaSlice {
  personas: Persona[];
  activePersonaId: string | null;
  vaultItems: VaultItem[];
  activities: Activity[];
  isHydrated: boolean;
  isLoading: boolean;
  hydrate: () => Promise<void>;
  createPersona: (input: CreatePersonaInput) => Promise<void>;
  updatePersona: (patch: PersonaPatch) => Promise<void>;
  updateIdentity: (patch: Partial<IdentityDNA>) => Promise<void>;
  deletePersona: (personaId: string) => Promise<void>;
  loadSamplePersona: () => Promise<void>;
  importPersonaPayload: (
    persona: Persona,
    vaultItems: VaultItem[],
    activities: Activity[],
    mediaRecords: MediaRecord[],
  ) => Promise<void>;
}

export interface VaultSlice {
  addVaultItem: (input: VaultItemInput) => Promise<void>;
  updateVaultItem: (itemId: string, input: VaultItemInput) => Promise<void>;
  deleteVaultItem: (itemId: string) => Promise<void>;
  toggleDefaultCharacterSheet: (itemId: string) => Promise<void>;
}

export interface PlannerSlice {
  selectedDate: string;
  setSelectedDate: (date: string) => Promise<void>;
  addActivity: (input: ActivityInput) => Promise<Activity | null>;
  updateActivity: (activityId: string, patch: ActivityPatch) => Promise<void>;
  deleteActivity: (activityId: string) => Promise<void>;
  setProductionStatus: (activityId: string, status: ProductionStatus) => Promise<void>;
  updateContinuityNote: (activityId: string, note: string) => Promise<void>;
  toggleVaultItemOnActivity: (activityId: string, itemId: string) => Promise<void>;
  updateChannelPublish: (
    activityId: string,
    platform: SocialPlatform,
    patch: Partial<ChannelPublishEntry>,
  ) => Promise<void>;
}

export interface StudioSlice {
  activeActivityId: string | null;
  selectedShotId: string | null;
  activeCompilerMode: CompilerMode;
  openActivityInStudio: (activityId: string) => void;
  selectShot: (shotId: string | null) => void;
  setActiveCompilerMode: (mode: CompilerMode) => void;
  addShot: (activityId: string, role?: ShotRole) => Promise<void>;
  updateShot: (activityId: string, shotId: string, patch: ShotPatch) => Promise<void>;
  duplicateShot: (activityId: string, shotId: string) => Promise<void>;
  deleteShot: (activityId: string, shotId: string) => Promise<void>;
  reorderShot: (activityId: string, fromIndex: number, toIndex: number) => Promise<void>;
  toggleShotCharacterSheet: (activityId: string, shotId: string, itemId: string) => Promise<void>;
  toggleShotVaultItem: (activityId: string, shotId: string, itemId: string) => Promise<void>;
  setShotPromptOverride: (
    activityId: string,
    shotId: string,
    target: CompilerTarget,
    value: string,
  ) => Promise<void>;
  clearShotPromptOverride: (
    activityId: string,
    shotId: string,
    target: CompilerTarget,
  ) => Promise<void>;
  saveTake: (activityId: string, shotId: string, input: SaveTakeInput) => Promise<void>;
  deleteTake: (activityId: string, shotId: string) => Promise<void>;
}

export interface UiSlice {
  activeTab: WorkspaceTab;
  viewMode: StoryboardViewMode;
  language: Language;
  toasts: ToastMessage[];
  setActiveTab: (tab: WorkspaceTab) => Promise<void>;
  setViewMode: (mode: StoryboardViewMode) => void;
  setLanguage: (language: Language) => Promise<void>;
  addToast: (message: string, variant?: ToastVariant) => void;
  dismissToast: (id: string) => void;
}

export type PersonaStoreState = PersonaSlice &
  VaultSlice &
  PlannerSlice &
  StudioSlice &
  UiSlice;

export type SliceCreator<T> = StateCreator<PersonaStoreState, [], [], T>;
