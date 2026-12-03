import type { AutomationTranslations } from './automation';
import type { CoreTranslations } from './core';
import type { PersonaTranslations } from './persona';
import type { MemoryTranslations } from './memory';
import type { PlannerTranslations } from './planner';
import type { StudioTranslations } from './studio';
import type { PublishingTranslations } from './publishing';
import type { AuthTranslations } from './auth';
import type { CloudSyncTranslations } from './cloudSync';
import type { CopilotTranslations } from './copilot';
import type { TeamWorkflowTranslations } from './teamWorkflow';

export interface Translations
  extends CoreTranslations,
    PersonaTranslations,
    MemoryTranslations,
    PlannerTranslations,
    StudioTranslations,
    PublishingTranslations,
    AutomationTranslations {
  v3: TeamWorkflowTranslations & CopilotTranslations & AuthTranslations & CloudSyncTranslations;
}

export type { AutomationTranslations } from './automation';

export type { CoreTranslations } from './core';
export type { PersonaTranslations } from './persona';
export type { MemoryTranslations } from './memory';
export type { PlannerTranslations } from './planner';
export type { StudioTranslations } from './studio';
export type { PublishingTranslations } from './publishing';
export type { AuthTranslations } from './auth';
export type { CloudSyncTranslations } from './cloudSync';
export type { CopilotTranslations } from './copilot';
export type { TeamWorkflowTranslations } from './teamWorkflow';
