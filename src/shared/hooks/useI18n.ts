import { translate, type TranslationKey } from '@/core/i18n';
import { useSettingsStore } from '@/features/settings/settingsStore';

export function useI18n() {
  const language = useSettingsStore((state) => state.language);
  return {
    language,
    t: (key: TranslationKey) => translate(language, key),
  };
}
