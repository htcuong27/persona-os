import type { Translations } from '../types';
import { VI_CORE } from './core';
import { VI_PERSONA } from './persona';
import { VI_MEMORY } from './memory';
import { VI_PLANNER } from './planner';
import { VI_STUDIO } from './studio';
import { VI_PUBLISHING } from './publishing';
import { automationVi } from './automation';
import { VI_AUTH } from './auth';
import { VI_CLOUD_SYNC } from './cloudSync';
import { VI_COPILOT } from './copilot';
import { VI_TEAM_WORKFLOW } from './teamWorkflow';

export const VI_TRANSLATIONS: Translations = {
  ...VI_CORE,
  ...VI_PERSONA,
  ...VI_MEMORY,
  ...VI_PLANNER,
  ...VI_STUDIO,
  ...VI_PUBLISHING,
  v3: {
    ...VI_TEAM_WORKFLOW,
    ...VI_COPILOT,
    ...VI_AUTH,
    ...VI_CLOUD_SYNC,
  },
  ...automationVi,
};
