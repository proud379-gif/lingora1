export type InterfaceLocale = "en" | "th" | "zh" | "ja" | "ko" | "fr" | "es";

export interface LocaleMeta {
  code: InterfaceLocale;
  bcp47: string;
  short: string;
  label: string;
  englishName: string;
}

export const INTERFACE_LOCALE_OPTIONS: LocaleMeta[] = [
  { code: "th", bcp47: "th-TH", short: "TH", label: "ไทย", englishName: "Thai" },
  { code: "en", bcp47: "en-US", short: "EN", label: "English", englishName: "English" },
  { code: "zh", bcp47: "zh-CN", short: "ZH", label: "中文", englishName: "Chinese" },
  { code: "ja", bcp47: "ja-JP", short: "JA", label: "日本語", englishName: "Japanese" },
  { code: "ko", bcp47: "ko-KR", short: "KO", label: "한국어", englishName: "Korean" },
  { code: "fr", bcp47: "fr-FR", short: "FR", label: "Français", englishName: "French" },
  { code: "es", bcp47: "es-ES", short: "ES", label: "Español", englishName: "Spanish" },
];

export const DEFAULT_LOCALE: InterfaceLocale = "en";
export const UI_LANG_STORAGE_KEY = "lingora_ui_lang";
export const UI_LANG_EXPLICIT_KEY = "lingora_ui_lang_explicit";
