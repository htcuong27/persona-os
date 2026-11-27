import type { Language } from '../types/models';
import { en } from './en';
import type { Translations } from './types';
import { vi } from './vi';

export const TRANSLATIONS: Record<Language, Translations> = {
  en,
  vi,
};

export function getTranslations(language: Language): Translations {
  return TRANSLATIONS[language];
}

export type { Translations } from './types';
