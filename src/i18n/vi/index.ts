import type { Translations } from '../types';
import { VI_CORE } from './core';
import { VI_PERSONA } from './persona';
import { VI_MEMORY } from './memory';
import { VI_PLANNER } from './planner';
import { VI_STUDIO } from './studio';
import { VI_PUBLISHING } from './publishing';
import { automationVi } from './automation';
import { VI_V3 } from './v3';

export const VI_TRANSLATIONS: Translations = {
  ...VI_CORE,
  ...VI_PERSONA,
  ...VI_MEMORY,
  ...VI_PLANNER,
  ...VI_STUDIO,
  ...VI_PUBLISHING,
  ...VI_V3,
  ...automationVi,
};
