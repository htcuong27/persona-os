import { useShotCraftStore } from '../store/useShotCraftStore';
import { getTranslations } from '../i18n/translations';

export function useTranslation() {
  const language = useShotCraftStore((s) => s.language);
  const setLanguage = useShotCraftStore((s) => s.setLanguage);

  return {
    t: getTranslations(language),
    language,
    setLanguage,
  };
}
