import type { Translations } from '../types';
import { EN_CORE } from './core';
import { EN_PERSONA } from './persona';
import { EN_MEMORY } from './memory';
import { EN_PLANNER } from './planner';
import { EN_STUDIO } from './studio';
import { EN_PUBLISHING } from './publishing';
import { automationEn } from './automation';
import { EN_V3 } from './v3';

export const EN_TRANSLATIONS: Translations = {
  ...EN_CORE,
  ...EN_PERSONA,
  ...EN_MEMORY,
  ...EN_PLANNER,
  ...EN_STUDIO,
  ...EN_PUBLISHING,
  ...EN_V3,
  ...automationEn,
};
