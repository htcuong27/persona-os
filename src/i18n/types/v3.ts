import type {
  CloudSyncProvider,
  CopilotProvider,
  CopilotSuggestionKind,
  TeamRole,
  WorkflowStage,
} from '../../types/models';

export interface V3Translations {
  v3: {
    roles: Record<TeamRole, string>;
    roleDescriptions: Record<TeamRole, string>;
    stages: Record<WorkflowStage, string>;
    stageDescriptions: Record<WorkflowStage, string>;
    toastSwitchedRole: (name: string) => string;
    toastAddedMember: (name: string) => string;
    toastDeletedMember: (name: string) => string;
    toastPermissionDenied: string;
    toastHandoffSuccess: (title: string, stageLabel: string) => string;
    toastCopilotSuccess: (count: number) => string;
    toastCopilotFailed: string;
    toastAppliedSuggestion: (title: string) => string;
    toastSyncTestSuccess: string;
    toastSyncPushSuccess: string;
    toastSyncPullSuccess: string;
    team: {
      heading: string;
      subtitle: string;
      pipelineTab: string;
      membersTab: (count: number) => string;
      addMemberButton: string;
      adminOnlyHint: string;
      actingAsLabel: string;
      readOnlyBadge: string;
      readOnlyStageHint: string;
      emptyStage: string;
      assigneeLabel: string;
      unassigned: string;
      handoffNotePlaceholder: string;
      handoffTo: (stageLabel: string) => string;
      activeBadge: string;
      switchToMember: string;
      permissionMatrixTitle: string;
      colCopilot: string;
      colAdmin: string;
      newMemberTitle: string;
      editMemberTitle: string;
      nameLabel: string;
      namePlaceholder: string;
      emailLabel: string;
      roleLabel: string;
      colorLabel: string;
      deleteMemberTitle: string;
      deleteMemberDesc: (name: string) => string;
    };
    copilot: {
      heading: string;
      subtitle: string;
      contextLoaded: string;
      contextArcs: (count: number) => string;
      contextMemories: (count: number) => string;
      contextVault: (count: number) => string;
      settingsTitle: string;
      localKeyHint: string;
      providers: Record<CopilotProvider, string>;
      providerDescs: Record<CopilotProvider, string>;
      apiKeyLabel: string;
      modelLabel: string;
      baseUrlLabel: string;
      kinds: Record<CopilotSuggestionKind, string>;
      kindDescs: Record<CopilotSuggestionKind, string>;
      promptPlaceholder: string;
      memoryAutoInjectHint: string;
      generateButton: string;
      generating: string;
      emptyTitle: string;
      emptyDesc: string;
      applyButton: string;
      deleteRunTitle: string;
      deleteRunDesc: string;
    };
    sync: {
      topBarLabel: string;
      topBarLocal: string;
      modalTitle: string;
      subtitle: string;
      providers: Record<CloudSyncProvider, string>;
      providerDescs: Record<CloudSyncProvider, string>;
      supabaseUrlLabel: string;
      endpointUrlLabel: string;
      apiKeyLabel: string;
      workspaceKeyLabel: string;
      tableNameLabel: string;
      includeMediaLabel: string;
      sqlSetupTitle: string;
      lastSynced: (time: string) => string;
      neverSynced: string;
      testButton: string;
      pullButton: string;
      pushButton: string;
      logsTitle: string;
    };
  };
}
