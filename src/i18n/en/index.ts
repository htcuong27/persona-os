import type { Translations } from '../types';
import { EN_CORE } from './core';
import { EN_PERSONA } from './persona';
import { EN_MEMORY } from './memory';
import { EN_PLANNER } from './planner';
import { EN_STUDIO } from './studio';
import { EN_PUBLISHING } from './publishing';
import { automationEn } from './automation';
import { EN_AUTH } from './auth';
import { EN_CLOUD_SYNC } from './cloudSync';
import { EN_COPILOT } from './copilot';
import { EN_TEAM_WORKFLOW } from './teamWorkflow';

export const EN_TRANSLATIONS: Translations = {
  ...EN_CORE,
  ...EN_PERSONA,
  ...EN_MEMORY,
  ...EN_PLANNER,
  ...EN_STUDIO,
  ...EN_PUBLISHING,
  v3: {
    ...EN_TEAM_WORKFLOW,
    ...EN_COPILOT,
    ...EN_AUTH,
    ...EN_CLOUD_SYNC,
  },
  ...automationEn,
};
