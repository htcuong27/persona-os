import type {
  Activity,
  ProductionStatus,
  TeamRole,
  WorkflowStage,
} from '../types/models';

export interface RolePermissions {
  canManageTeam: boolean;
  canManageSync: boolean;
  canUseCopilot: boolean;
  canEditScriptStage: boolean;
  canEditGenAiStage: boolean;
  canEditPublishingStage: boolean;
}

export function getRolePermissions(role: TeamRole): RolePermissions {
  switch (role) {
    case 'admin':
      return {
        canManageTeam: true,
        canManageSync: true,
        canUseCopilot: true,
        canEditScriptStage: true,
        canEditGenAiStage: true,
        canEditPublishingStage: true,
      };
    case 'script':
      return {
        canManageTeam: false,
        canManageSync: false,
        canUseCopilot: true,
        canEditScriptStage: true,
        canEditGenAiStage: false,
        canEditPublishingStage: false,
      };
    case 'gen-ai':
      return {
        canManageTeam: false,
        canManageSync: false,
        canUseCopilot: true,
        canEditScriptStage: false,
        canEditGenAiStage: true,
        canEditPublishingStage: false,
      };
    case 'publisher':
      return {
        canManageTeam: false,
        canManageSync: false,
        canUseCopilot: true,
        canEditScriptStage: false,
        canEditGenAiStage: false,
        canEditPublishingStage: true,
      };
  }
}

export function deriveWorkflowStageFromStatus(status: ProductionStatus): WorkflowStage {
  switch (status) {
    case 'idea':
    case 'storyboarding':
      return 'script';
    case 'generating':
    case 'post-production':
      return 'gen-ai';
    case 'ready':
      return 'publishing';
  }
}

export function getActivityWorkflowStage(activity: Activity): WorkflowStage {
  return activity.workflowStage ?? deriveWorkflowStageFromStatus(activity.productionStatus);
}

export function canRoleOperateStage(role: TeamRole, stage: WorkflowStage): boolean {
  const perms = getRolePermissions(role);
  switch (stage) {
    case 'script':
      return perms.canEditScriptStage;
    case 'gen-ai':
      return perms.canEditGenAiStage;
    case 'publishing':
      return perms.canEditPublishingStage;
  }
}

export function getNextWorkflowStage(stage: WorkflowStage): WorkflowStage | null {
  if (stage === 'script') return 'gen-ai';
  if (stage === 'gen-ai') return 'publishing';
  return null;
}

export function getPrevWorkflowStage(stage: WorkflowStage): WorkflowStage | null {
  if (stage === 'publishing') return 'gen-ai';
  if (stage === 'gen-ai') return 'script';
  return null;
}

export function getDefaultStatusForStage(stage: WorkflowStage): ProductionStatus {
  switch (stage) {
    case 'script':
      return 'storyboarding';
    case 'gen-ai':
      return 'generating';
    case 'publishing':
      return 'ready';
  }
}
