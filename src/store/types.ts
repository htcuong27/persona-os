import type { ChannelDraft } from '../utils/copilot/channelDrafts';
import type { StateCreator } from 'zustand';
import type {
  Activity,
  ActivityShot,
  ApprovalGateItem,
  ApprovalGateKind,
  AspectRatio,
  AuthUser,
  AutomationJob,
  AutomationRule,
  AutomationRunLog,
  AutomationSecretStore,
  AutopilotCycleSummary,
  ChannelPublishEntry,
  CharacterSheetTag,
  CloudSyncConfig,
  CloudSyncLog,
  CloudSyncStatus,
  CompilerMode,
  CompilerTarget,
  ContinuityEntry,
  CopilotActivitySuggestion,
  CopilotRunRecord,
  CopilotSettings,
  CopilotSuggestionKind,
  IdentityDNA,
  ImageCompilerTarget,
  Language,
  MediaRecord,
  Persona,
  PersonaAutomationConfig,
  PlannerViewMode,
  ProductionStatus,
  RoutineTemplate,
  ShotRole,
  SocialPlatform,
  StoryArc,
  StoryArcColor,
  StoryArcGraphEdge,
  StoryArcGraphNode,
  StoryArcStatus,
  StoryboardViewMode,
  TeamMember,
  TeamRole,
  ToastAction,
  ToastMessage,
  ToastVariant,
  VaultItem,
  VaultItemType,
  VideoCompilerTarget,
  VisionDescribeResult,
  WebhookBridgeConfig,
  Weekday,
  WorkflowStage,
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

export interface StoryArcInput {
  title: string;
  description: string;
  status?: StoryArcStatus;
  color: StoryArcColor;
  startDate?: string;
  endDate?: string;
}

export type StoryArcPatch = Partial<StoryArcInput> & {
  graphNodes?: StoryArcGraphNode[];
  graphEdges?: StoryArcGraphEdge[];
};

export interface ContinuityEntryInput {
  date: string;
  storyArcId?: string;
  title: string;
  content: string;
}

export type ContinuityEntryPatch = Partial<ContinuityEntryInput>;

export interface RoutineTemplateInput {
  title: string;
  summary?: string;
  timeSlot: string;
  weekdays: Weekday[];
  aspectRatio?: AspectRatio;
  storyArcId?: string;
  attachedVaultItemIds?: string[];
  isActive?: boolean;
}

export type RoutineTemplatePatch = Partial<RoutineTemplateInput>;

export interface ActivityInput {
  date: string;
  timeSlot: string;
  title: string;
  summary?: string;
  storyArcId?: string;
  routineTemplateId?: string;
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
    | 'storyArcId'
    | 'workflowStage'
    | 'stageAssignees'
    | 'handoffLogs'
    | 'productionStatus'
    | 'aspectRatio'
    | 'attachedVaultItemIds'
    | 'continuityNote'
    | 'boardPositions'
    | 'outputVideo'
  >
>;

export interface TeamMemberInput {
  name: string;
  email?: string;
  role: TeamRole;
  avatarColor: StoryArcColor;
}

export type TeamMemberPatch = Partial<TeamMemberInput> & {
  isActive?: boolean;
};

export type ShotPatch = Partial<
  Pick<
    ActivityShot,
    | 'role'
    | 'title'
    | 'durationSec'
    | 'keyframeImageId'
    | 'remoteKeyframeUrl'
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
  label?: string;
  markAsFinal?: boolean;
  mode: CompilerMode;
  target: CompilerTarget;
  promptText: string;
  negativePrompt?: string;
  resultThumbnailMediaId?: string;
  localMediaRelativePath?: string;
  localMediaFileName?: string;
  localMediaMimeType?: string;
  remoteMediaUrl?: string;
  remoteThumbnailUrl?: string;
  remoteMediaMimeType?: string;
  webhookJobId?: string;
  notes?: string;
}

export interface PersonaSlice {
  personas: Persona[];
  activePersonaId: string | null;
  vaultItems: VaultItem[];
  activities: Activity[];
  storyArcs: StoryArc[];
  continuityEntries: ContinuityEntry[];
  routineTemplates: RoutineTemplate[];
  isHydrated: boolean;
  isLoading: boolean;
  hydrate: () => Promise<void>;
  setActivePersona: (personaId: string) => Promise<void>;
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
    v2Extras?: {
      storyArcs?: StoryArc[];
      continuityEntries?: ContinuityEntry[];
      routineTemplates?: RoutineTemplate[];
      teamMembers?: TeamMember[];
      automationConfig?: PersonaAutomationConfig;
      automationRules?: AutomationRule[];
      webhookBridge?: WebhookBridgeConfig;
    },
  ) => Promise<void>;
}

export interface VaultSlice {
  addVaultItem: (input: VaultItemInput) => Promise<void>;
  updateVaultItem: (itemId: string, input: VaultItemInput) => Promise<void>;
  deleteVaultItem: (itemId: string) => Promise<void>;
  toggleDefaultCharacterSheet: (itemId: string) => Promise<void>;
}

export interface MemorySlice {
  addStoryArc: (input: StoryArcInput) => Promise<StoryArc | null>;
  updateStoryArc: (arcId: string, patch: StoryArcPatch) => Promise<void>;
  deleteStoryArc: (arcId: string) => Promise<void>;
  addContinuityEntry: (input: ContinuityEntryInput) => Promise<void>;
  updateContinuityEntry: (entryId: string, patch: ContinuityEntryPatch) => Promise<void>;
  deleteContinuityEntry: (entryId: string) => Promise<void>;
  addRoutineTemplate: (input: RoutineTemplateInput) => Promise<void>;
  updateRoutineTemplate: (templateId: string, patch: RoutineTemplatePatch) => Promise<void>;
  deleteRoutineTemplate: (templateId: string) => Promise<void>;
  applyRoutineTemplatesToWeek: (anchorDate: string) => Promise<number>;
  applyRoutineTemplateToDate: (templateId: string, date: string) => Promise<boolean>;
}

export interface PlannerSlice {
  selectedDate: string;
  plannerViewMode: PlannerViewMode;
  setSelectedDate: (date: string) => Promise<void>;
  setPlannerViewMode: (mode: PlannerViewMode) => Promise<void>;
  addActivity: (input: ActivityInput) => Promise<Activity | null>;
  updateActivity: (activityId: string, patch: ActivityPatch) => Promise<void>;
  deleteActivity: (activityId: string) => Promise<void>;
  setProductionStatus: (activityId: string, status: ProductionStatus) => Promise<void>;
  updateContinuityNote: (activityId: string, note: string) => Promise<void>;
  toggleVaultItemOnActivity: (activityId: string, itemId: string) => Promise<void>;
  applyChannelDrafts: (activity: Activity, drafts: ChannelDraft[]) => Promise<void>;
  updateChannelPublish: (
    activityId: string,
    platform: SocialPlatform,
    patch: Partial<ChannelPublishEntry>,
  ) => Promise<boolean>;
}

export interface StudioSlice {
  focusActivityId: string | null;
  activeActivityId: string | null;
  selectedShotId: string | null;
  activeCompilerMode: CompilerMode;
  openActivityOutput: (activityId: string) => void;
  focusOutput: boolean;
  openActivityInStudio: (activityId: string) => void;
  selectShot: (shotId: string | null) => void;
  setActiveCompilerMode: (mode: CompilerMode) => void;
  applyEmptyStoryboard: (activity: Activity, shots: ActivityShot[]) => Promise<void>;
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
  setFinalTake: (activityId: string, shotId: string, takeId: string) => Promise<void>;
  deleteTakeById: (activityId: string, shotId: string, takeId: string) => Promise<void>;
  deleteTake: (activityId: string, shotId: string) => Promise<void>;
}

export type SettingsSection = 'general' | 'persona' | 'ai-keys' | 'webhooks' | 'data';

export type VaultSubTab = 'assets' | 'memory';

export type StudioSurfaceMode = 'storyboard' | 'board';

export type AutomationSubTab = 'control' | 'approvals' | 'queue';

export interface UiSlice {
  activeTab: WorkspaceTab;
  vaultSubTab: VaultSubTab;
  studioSurface: StudioSurfaceMode;
  automationSubTab: AutomationSubTab;
  viewMode: StoryboardViewMode;
  language: Language;
  toasts: ToastMessage[];
  settingsModalOpen: boolean;
  settingsModalSection: SettingsSection;
  copilotDrawerOpen: boolean;
  teamModeEnabled: boolean;
  setActiveTab: (tab: WorkspaceTab) => Promise<void>;
  setVaultSubTab: (subTab: VaultSubTab) => void;
  setStudioSurface: (surface: StudioSurfaceMode) => void;
  setAutomationSubTab: (subTab: AutomationSubTab) => void;
  setViewMode: (mode: StoryboardViewMode) => void;
  setLanguage: (language: Language) => Promise<void>;
  openSettingsModal: (section?: SettingsSection) => void;
  closeSettingsModal: () => void;
  setCopilotDrawerOpen: (open: boolean) => void;
  setTeamModeEnabled: (enabled: boolean) => Promise<void>;
  addToast: (message: string, variant?: ToastVariant, action?: ToastAction) => void;
  dismissToast: (id: string) => void;
}

export interface V3Slice {
  teamMembers: TeamMember[];
  activeMemberId: string | null;
  copilotSettings: CopilotSettings;
  copilotRuns: CopilotRunRecord[];
  isCopilotGenerating: boolean;
  cloudSyncConfig: CloudSyncConfig;
  cloudSyncStatus: CloudSyncStatus;
  lastSyncedAt: number | null;
  cloudSyncLogs: CloudSyncLog[];
  cloudSyncModalOpen: boolean;

  authUser: AuthUser | null;
  authChecked: boolean;
  authOAuthConfigured: boolean;
  authWorkerAvailable: boolean;
  sessionRevoked: boolean;

  checkAuthSession: () => Promise<void>;
  logout: () => Promise<void>;
  handleSessionRevoked: () => void;
  enterLocalDevMode: () => Promise<void>;

  setCloudSyncModalOpen: (open: boolean) => void;
  setActiveMember: (memberId: string) => Promise<void>;
  addTeamMember: (input: TeamMemberInput) => Promise<void>;
  updateTeamMember: (memberId: string, patch: TeamMemberPatch) => Promise<void>;
  deleteTeamMember: (memberId: string) => Promise<void>;
  assignActivityStageOwner: (
    activityId: string,
    stage: WorkflowStage,
    memberId: string | undefined,
  ) => Promise<void>;
  handoffActivityStage: (
    activityId: string,
    toStage: WorkflowStage,
    note?: string,
  ) => Promise<boolean>;

  updateCopilotSettings: (patch: Partial<CopilotSettings>) => Promise<void>;
  runCopilot: (kind: CopilotSuggestionKind, promptInput: string) => Promise<CopilotRunRecord | null>;
  applyCopilotSuggestion: (suggestion: CopilotActivitySuggestion) => Promise<Activity | null>;
  deleteCopilotRun: (runId: string) => Promise<void>;

  updateCloudSyncConfig: (patch: Partial<CloudSyncConfig>) => Promise<void>;
  testCloudSyncConnection: () => Promise<boolean>;
  pushPersonaToCloud: (options?: { silent?: boolean }) => Promise<boolean>;
  pullPersonaFromCloud: () => Promise<boolean>;
}

export interface AutomationSlice {
  automationConfig: PersonaAutomationConfig | null;
  automationJobs: AutomationJob[];
  approvalGates: ApprovalGateItem[];
  automationRules: AutomationRule[];
  webhookBridge: WebhookBridgeConfig | null;
  automationSecrets: AutomationSecretStore;
  automationLogs: AutomationRunLog[];
  isAutomationRunning: boolean;
  automationProgress?: string;
  isGenesisGenerating: boolean;
  lastAutopilotCycleAt: number | null;
  lastAutopilotSummary: AutopilotCycleSummary | null;

  updateAutomationConfig: (patch: Partial<PersonaAutomationConfig>) => Promise<void>;
  toggleAutonomyPause: () => Promise<void>;
  updateWebhookBridge: (patch: Partial<WebhookBridgeConfig>) => Promise<void>;
  updateAutomationSecrets: (patch: Partial<AutomationSecretStore>) => Promise<void>;
  toggleAutomationRule: (ruleId: string, enabled: boolean) => Promise<void>;

  runAutopilotCycleNow: (options?: { silent?: boolean }) => Promise<void>;
  runAutoPlanHorizonNow: (options?: { silent?: boolean }) => Promise<number>;
  pollLocalFolderWatcherNow: (options?: { interactive?: boolean }) => Promise<number>;
  syncInboundWebhookEventsNow: (options?: { silent?: boolean }) => Promise<number>;
  testWebhookBridgeNow: () => Promise<boolean>;

  createPersonaFromGenesis: (
    conceptPrompt: string,
    autoRunInitialCycle?: boolean,
  ) => Promise<boolean>;
  autoDescribeVaultImage: (
    file: File,
    hintType?: VaultItemType,
  ) => Promise<VisionDescribeResult>;

  enqueueShotRender: (
    activityId: string,
    shotId: string,
    mode: CompilerMode,
  ) => Promise<void>;
  enqueueActivityRender: (
    activityId: string,
    mode: CompilerMode,
  ) => Promise<void>;
  autoAdaptActivityChannels: (activityId: string) => Promise<void>;
  dispatchChannelNow: (activityId: string, platform: SocialPlatform, retryUnknown?: boolean) => Promise<boolean>;

  approveGateItem: (gateId: string) => Promise<void>;
  rejectGateItem: (gateId: string) => Promise<void>;
  approveAllPendingGates: (kind?: ApprovalGateKind) => Promise<void>;

  retryAutomationJob: (jobId: string) => Promise<void>;
  cancelAutomationJob: (jobId: string) => Promise<void>;
  clearCompletedAutomationJobs: () => Promise<void>;
  clearAutomationLogs: () => Promise<void>;
}

export type PersonaStoreState = PersonaSlice &
  VaultSlice &
  MemorySlice &
  PlannerSlice &
  StudioSlice &
  UiSlice &
  V3Slice &
  AutomationSlice;

export type SliceCreator<T> = StateCreator<PersonaStoreState, [], [], T>;
