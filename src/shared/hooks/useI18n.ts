import {
  localeTag,
  translate,
  translateCount,
  translateMetadata,
  translatePhrase,
  translateQueueName,
  type TranslationKey,
  type TranslationVars,
} from '@/core/i18n';
import type { LanguageId, QueueSourceType } from '@/core/types';
import { useSettingsStore } from '@/features/settings/settingsStore';

export type Translator = (phrase: string, vars?: TranslationVars) => string;

function createI18n(language: LanguageId) {
  const tr: Translator = (phrase, vars) => translatePhrase(language, phrase, vars);
  return {
    language,
    locale: localeTag(language),
    isRTL: language === 'ar' || language === 'ur',
    t: (key: TranslationKey) => translate(language, key),
    tr,
    count: (value: number, singular: string) => translateCount(language, value, singular),
    meta: (value: string) => translateMetadata(language, value),
    queueName: (value: string, sourceType: QueueSourceType) => translateQueueName(language, value, sourceType),
  };
}

export type I18n = ReturnType<typeof createI18n>;

const cache = new Map<LanguageId, I18n>();

function i18nFor(language: LanguageId): I18n {
  let value = cache.get(language);
  if (!value) {
    value = createI18n(language);
    cache.set(language, value);
  }
  return value;
}

// For code outside React components, such as toasts and widget updates.
export function currentI18n(): I18n {
  return i18nFor(useSettingsStore.getState().language);
}

export function useI18n(): I18n {
  const language = useSettingsStore((state) => state.language);
  return i18nFor(language);
}
