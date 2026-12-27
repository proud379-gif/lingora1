export type GrammarCefrLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

export type GrammarLanguageCode =
  | "en"
  | "ja"
  | "ko"
  | "zh"
  | "fr"
  | "es"
  | "de"
  | "th";

export type GrammarCategoryId =
  | "sentence_basics"
  | "tenses_aspect"
  | "particles_articles"
  | "questions_negation"
  | "modals_politeness"
  | "clauses_connectors"
  | "conditionals_mood"
  | "discourse_style";

export interface GrammarLevelMeta {
  code: GrammarCefrLevel;
  labelTh: string;
  labelEn: string;
  descTh: string;
  badgeClass: string;
  barClass: string;
}

export const GRAMMAR_LEVELS: GrammarLevelMeta[] = [
  {
    code: "A1",
    labelTh: "พื้นฐาน (A1)",
    labelEn: "Beginner",
    descTh: "โครงสร้างประโยคแรกเริ่ม คำพื้นฐาน และคำกริยาประจำวัน",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    barClass: "bg-emerald-500",
  },
  {
    code: "A2",
    labelTh: "ต้น (A2)",
    labelEn: "Elementary",
    descTh: "อดีต อนาคต การเปรียบเทียบ และการสื่อสารในชีวิตประจำวัน",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
    barClass: "bg-sky-500",
  },
  {
    code: "B1",
    labelTh: "กลาง (B1)",
    labelEn: "Intermediate",
    descTh: "การเชื่อมประโยค เหตุผล กรรมวาจก และประสบการณ์",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
    barClass: "bg-indigo-500",
  },
  {
    code: "B2",
    labelTh: "กลางสูง (B2)",
    labelEn: "Upper Int.",
    descTh: "ประโยคเงื่อนไขซับซ้อน การแสดงความเห็น และภาษาที่สุภาพขึ้น",
    badgeClass: "bg-violet-50 text-violet-700 border-violet-200",
    barClass: "bg-violet-500",
  },
  {
    code: "C1",
    labelTh: "สูง (C1)",
    labelEn: "Advanced",
    descTh: "โครงสร้างเชิงวิชาการ ความหมายแฝง และการเน้นข้อความ",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    barClass: "bg-amber-500",
  },
  {
    code: "C2",
    labelTh: "เชี่ยวชาญ (C2)",
    labelEn: "Mastery",
    descTh: "โวหารระดับเจ้าของภาษา วรรณศิลป์ และการควบคุมน้ำเสียงแม่นยำ",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    barClass: "bg-rose-500",
  },
];

export interface GrammarLanguageMeta {
  code: GrammarLanguageCode;
  name: string;
  nativeName: string;
  flag: string;
  speechLocale: string;
}

export const GRAMMAR_LANGUAGES: GrammarLanguageMeta[] = [
  { code: "en", name: "English", nativeName: "English", flag: "🇬🇧", speechLocale: "en-US" },
  { code: "ja", name: "Japanese", nativeName: "日本語", flag: "🇯🇵", speechLocale: "ja-JP" },
  { code: "ko", name: "Korean", nativeName: "한국어", flag: "🇰🇷", speechLocale: "ko-KR" },
  { code: "zh", name: "Chinese", nativeName: "中文", flag: "🇨🇳", speechLocale: "zh-CN" },
  { code: "fr", name: "French", nativeName: "Français", flag: "🇫🇷", speechLocale: "fr-FR" },
  { code: "es", name: "Spanish", nativeName: "Español", flag: "🇪🇸", speechLocale: "es-ES" },
  { code: "de", name: "German", nativeName: "Deutsch", flag: "🇩🇪", speechLocale: "de-DE" },
  { code: "th", name: "Thai", nativeName: "ภาษาไทย", flag: "🇹🇭", speechLocale: "th-TH" },
];

export function getGrammarLanguage(code: string): GrammarLanguageMeta {
  const normalized = (code || "en").trim().toLowerCase();
  return GRAMMAR_LANGUAGES.find((l) => l.code === normalized) || GRAMMAR_LANGUAGES[0];
}

export interface GrammarCategoryMeta {
  id: GrammarCategoryId;
  nameTh: string;
  nameEn: string;
  emoji: string;
}

export const GRAMMAR_CATEGORIES: GrammarCategoryMeta[] = [
  { id: "sentence_basics", nameTh: "โครงสร้างประโยคพื้นฐาน", nameEn: "Sentence Basics", emoji: "🧱" },
  { id: "particles_articles", nameTh: "คำช่วยและคำนำหน้านาม", nameEn: "Articles & Particles", emoji: "🏷️" },
  { id: "tenses_aspect", nameTh: "กาลและเวลา", nameEn: "Tenses & Aspect", emoji: "⏳" },
  { id: "questions_negation", nameTh: "คำถามและปฏิเสธ", nameEn: "Questions & Negation", emoji: "❓" },
  { id: "modals_politeness", nameTh: "กริยาช่วยและความสุภาพ", nameEn: "Modals & Politeness", emoji: "🤝" },
  { id: "clauses_connectors", nameTh: "อนุประโยคและคำเชื่อม", nameEn: "Clauses & Connectors", emoji: "🔗" },
  { id: "conditionals_mood", nameTh: "ประโยคเงื่อนไขและมาลา", nameEn: "Conditionals & Mood", emoji: "🔀" },
  { id: "discourse_style", nameTh: "โวหารและภาษาขั้นสูง", nameEn: "Discourse & Style", emoji: "✨" },
];

export interface GrammarExample {
  target: string;
  reading?: string;
  meaningTh: string;
  meaningEn: string;
}

export interface GrammarMistake {
  wrong: string;
  right: string;
  reasonTh: string;
  reasonEn: string;
}

export interface GrammarExercise {
  id: string;
  kind: "mcq" | "fill";
  promptTh: string;
  promptEn: string;
  options?: string[];
  correctAnswer: string;
  hintTh: string;
  explanationTh: string;
  explanationEn: string;
}

export interface GrammarTopic {
  id: string;
  languageCode: GrammarLanguageCode;
  level: GrammarCefrLevel;
  category: GrammarCategoryId;
  order: number;
  title: string;
  titleTh: string;
  summaryTh: string;
  summaryEn: string;
  explanationTh: string;
  explanationEn: string;
  structure: string;
  usageRulesTh: string[];
  usageRulesEn: string[];
  examples: GrammarExample[];
  commonMistakes: GrammarMistake[];
  exercises: GrammarExercise[];
  xpReward: number;
}

export interface GrammarProgressRow {
  topic_id: string;
  language_code: string;
  level_code: GrammarCefrLevel;
  score: number;
  max_score: number;
  accuracy_pct: number;
  attempts: number;
  xp_earned: number;
  completed_at: string;
  updated_at: string;
}
