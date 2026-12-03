import type { TeamRole, WorkflowStage } from '../../types/models';

export interface TeamWorkflowTranslations {
  roles: Record<TeamRole, string>;
  roleDescriptions: Record<TeamRole, string>;
  stages: Record<WorkflowStage, string>;
  stageDescriptions: Record<WorkflowStage, string>;
  toastSwitchedRole: (name: string) => string;
  toastAddedMember: (name: string) => string;
  toastDeletedMember: (name: string) => string;
  toastPermissionDenied: string;
  toastHandoffSuccess: (title: string, stageLabel: string) => string;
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
}
