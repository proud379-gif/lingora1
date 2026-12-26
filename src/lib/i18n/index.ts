import i18next, { type i18n as I18nInstance } from "i18next";
import { initReactI18next } from "react-i18next";
import { DEFAULT_LOCALE, INTERFACE_LOCALE_OPTIONS, type InterfaceLocale } from "./types";
import { EN_DICT, type TranslationKey } from "./locales/en";
import { TH_DICT } from "./locales/th";
import { ZH_DICT } from "./locales/zh";
import { JA_DICT } from "./locales/ja";
import { KO_DICT } from "./locales/ko";
import { FR_DICT } from "./locales/fr";
import { ES_DICT } from "./locales/es";

export const SUPPORTED_LOCALES: InterfaceLocale[] = INTERFACE_LOCALE_OPTIONS.map((o) => o.code);

export function isValidLocale(value: string | null | undefined): value is InterfaceLocale {
  if (!value) return false;
  return SUPPORTED_LOCALES.includes(value as InterfaceLocale);
}

/**
 * Matches a BCP-47 tag (e.g. "th-TH", "zh-Hant", "ja", "ko-KR", "fr-CA", "es-MX")
 * against supported interface locales.
 */
export function matchBrowserLocale(tag: string | null | undefined): InterfaceLocale | null {
  if (!tag) return null;
  const lower = tag.trim().toLowerCase();
  if (isValidLocale(lower)) return lower;
  const prefix = lower.split(/[-_]/)[0];
  if (isValidLocale(prefix)) return prefix;
  return null;
}

export function detectBrowserLocale(): InterfaceLocale {
  if (typeof navigator === "undefined") return DEFAULT_LOCALE;
  const candidates =
    Array.isArray(navigator.languages) && navigator.languages.length > 0
      ? navigator.languages
      : [navigator.language];
  for (const cand of candidates) {
    const matched = matchBrowserLocale(cand);
    if (matched) return matched;
  }
  return DEFAULT_LOCALE;
}

const resources = {
  en: { translation: EN_DICT },
  th: { translation: TH_DICT },
  zh: { translation: ZH_DICT },
  ja: { translation: JA_DICT },
  ko: { translation: KO_DICT },
  fr: { translation: FR_DICT },
  es: { translation: ES_DICT },
};

const instance: I18nInstance = i18next.createInstance();

if (!instance.isInitialized) {
  instance.use(initReactI18next).init({
    resources,
    lng: DEFAULT_LOCALE,
    fallbackLng: DEFAULT_LOCALE,
    supportedLngs: SUPPORTED_LOCALES,
    interpolation: {
      escapeValue: false,
    },
    returnEmptyString: false,
    returnNull: false,
    react: {
      useSuspense: false,
    },
  });
}

export { instance as i18nInstance };
export type { TranslationKey };
