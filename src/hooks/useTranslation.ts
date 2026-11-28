import { getTranslations } from '../i18n/translations';
import { usePersonaStore } from '../store/usePersonaStore';

export function useTranslation() {
  const language = usePersonaStore((s) => s.language);
  const setLanguage = usePersonaStore((s) => s.setLanguage);

  return {
    t: getTranslations(language),
    language,
    setLanguage,
  };
}
