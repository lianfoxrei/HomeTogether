import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import viTranslation from '../locales/vi/translation.json';
import enTranslation from '../locales/en/translation.json';
import jaTranslation from '../locales/ja/translation.json';
import zhCNTranslation from '../locales/zh-CN/translation.json';

export const SUPPORTED_LANGUAGES = [
  { code: 'vi', shortLabel: 'VI', nativeName: 'Tiếng Việt', locale: 'vi-VN' },
  { code: 'en', shortLabel: 'EN', nativeName: 'English', locale: 'en-US' },
  { code: 'ja', shortLabel: '日本語', nativeName: '日本語', locale: 'ja-JP' },
  { code: 'zh-CN', shortLabel: '中文', nativeName: '简体中文', locale: 'zh-CN' },
] as const;

export type SupportedLanguageCode = (typeof SUPPORTED_LANGUAGES)[number]['code'];

const LANG_STORAGE_KEY = 'hometogether_lang';

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      vi: { translation: viTranslation },
      en: { translation: enTranslation },
      ja: { translation: jaTranslation },
      'zh-CN': { translation: zhCNTranslation },
      zh: { translation: zhCNTranslation },
    },
    fallbackLng: 'vi',
    supportedLngs: ['vi', 'en', 'ja', 'zh-CN', 'zh'],
    detection: {
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: LANG_STORAGE_KEY,
      caches: ['localStorage'],
    },
    interpolation: {
      escapeValue: false,
    },
  });

i18n.on('languageChanged', (lng) => {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lng === 'zh' ? 'zh-CN' : lng;
  }
});

export function getActiveLocale(lang: string): string {
  const normalized = lang.startsWith('zh') ? 'zh-CN' : lang.split('-')[0];
  const found = SUPPORTED_LANGUAGES.find((item) => item.code === normalized);
  return found ? found.locale : 'vi-VN';
}

export function formatLocaleNumber(value: number, lang: string): string {
  return new Intl.NumberFormat(getActiveLocale(lang)).format(value);
}

export function formatLocaleCurrency(amountVnd: number, lang: string): string {
  return new Intl.NumberFormat(getActiveLocale(lang), {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amountVnd);
}

export default i18n;
