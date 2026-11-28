import type { Language } from '../types/models';
import { EN_TRANSLATIONS } from './en';
import type { Translations } from './types';
import { VI_TRANSLATIONS } from './vi';

export const TRANSLATIONS: Record<Language, Translations> = {
  en: EN_TRANSLATIONS,
  vi: VI_TRANSLATIONS,
};

export function getTranslations(language: Language): Translations {
  return TRANSLATIONS[language];
}

export type { Translations } from './types';
