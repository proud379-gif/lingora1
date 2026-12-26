export type StudioThemeColor = "blue" | "violet" | "mint" | "amber" | "pink";
export type StudioLevelCode = "A1" | "A2" | "B1" | "B2" | "C1";

export const STUDIO_LEVELS: Array<{
  code: StudioLevelCode;
  labelTh: string;
  labelEn: string;
  badgeClass: string;
}> = [
  { code: "A1", labelTh: "พื้นฐาน (A1)", labelEn: "Beginner", badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { code: "A2", labelTh: "ต้น (A2)", labelEn: "Elementary", badgeClass: "bg-sky-50 text-sky-700 border-sky-200" },
  { code: "B1", labelTh: "กลาง (B1)", labelEn: "Intermediate", badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  { code: "B2", labelTh: "กลางสูง (B2)", labelEn: "Upper Int.", badgeClass: "bg-violet-50 text-violet-700 border-violet-200" },
  { code: "C1", labelTh: "สูง (C1)", labelEn: "Advanced", badgeClass: "bg-rose-50 text-rose-700 border-rose-200" },
];

export interface StudioLanguageOption {
  code: string;
  name: string;
  nativeName: string;
  flag: string;
  speechLocale: string;
}

export const STUDIO_LANGUAGES: StudioLanguageOption[] = [
  { code: "en", name: "English", nativeName: "English", flag: "🇬🇧", speechLocale: "en-US" },
  { code: "ja", name: "Japanese", nativeName: "日本語", flag: "🇯🇵", speechLocale: "ja-JP" },
  { code: "ko", name: "Korean", nativeName: "한국어", flag: "🇰🇷", speechLocale: "ko-KR" },
  { code: "zh", name: "Chinese", nativeName: "中文", flag: "🇨🇳", speechLocale: "zh-CN" },
  { code: "fr", name: "French", nativeName: "Français", flag: "🇫🇷", speechLocale: "fr-FR" },
  { code: "es", name: "Spanish", nativeName: "Español", flag: "🇪🇸", speechLocale: "es-ES" },
  { code: "de", name: "German", nativeName: "Deutsch", flag: "🇩🇪", speechLocale: "de-DE" },
  { code: "th", name: "Thai", nativeName: "ภาษาไทย", flag: "🇹🇭", speechLocale: "th-TH" },
];

export function getStudioLanguage(code: string): StudioLanguageOption {
  const normalized = (code || "en").trim().toLowerCase();
  return STUDIO_LANGUAGES.find((l) => l.code === normalized) || STUDIO_LANGUAGES[0];
}

export interface StudioCategory {
  id: string;
  slug: string;
  name_th: string;
  name_en: string;
  description_th: string;
  emoji: string;
  theme_color: StudioThemeColor;
  sort_order: number;
  word_count?: number;
  total_all_langs?: number;
}

export interface StudioWord {
  id: string;
  category_id: string;
  language_code: string;
  level_code?: StudioLevelCode | string;
  term: string;
  thai_reading: string;
  meaning_th: string;
  meaning_en: string;
  visual_emoji: string;
  image_url: string | null;
  example_sentence: string;
  example_meaning_th: string;
  category_name_th?: string;
  category_name_en?: string;
  category_emoji?: string;
  category_theme_color?: StudioThemeColor;
}
