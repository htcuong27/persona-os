import type { StoryArcColor } from './enums';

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
