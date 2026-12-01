import type { AutomationTranslations } from './automation';
import type { CoreTranslations } from './core';
import type { PersonaTranslations } from './persona';
import type { MemoryTranslations } from './memory';
import type { PlannerTranslations } from './planner';
import type { StudioTranslations } from './studio';
import type { PublishingTranslations } from './publishing';
import type { V3Translations } from './v3';

export interface Translations
  extends CoreTranslations,
    PersonaTranslations,
    MemoryTranslations,
    PlannerTranslations,
    StudioTranslations,
    PublishingTranslations,
    V3Translations,
    AutomationTranslations {}

export type { AutomationTranslations } from './automation';

export type { CoreTranslations } from './core';
export type { PersonaTranslations } from './persona';
export type { MemoryTranslations } from './memory';
export type { PlannerTranslations } from './planner';
export type { StudioTranslations } from './studio';
export type { PublishingTranslations } from './publishing';
export type { V3Translations } from './v3';
