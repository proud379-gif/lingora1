export type WorldDifficulty =
  | "intermediate"
  | "upper_intermediate"
  | "advanced"
  | "expert";

export type WorldModuleType =
  | "vocabulary"
  | "grammar"
  | "conversation"
  | "listening"
  | "reading"
  | "writing"
  | "final_exam";

export type WorldMedalTier = "bronze" | "silver" | "gold" | "diamond";

export type ScenarioCategory =
  | "airport_travel"
  | "restaurant_hotel"
  | "job_interview"
  | "meeting_presentation"
  | "native_social"
  | "emergency_problem";

export interface WorldDifficultyMeta {
  id: WorldDifficulty;
  label: string;
  labelTh: string;
  cefr: string;
  xpMultiplier: number;
  passScore: number;
  recommendedRate: number;
  descriptionTh: string;
  descriptionEn: string;
  colorClass: string;
}

export const WORLD_DIFFICULTIES: WorldDifficultyMeta[] = [
  {
    id: "intermediate",
    label: "Intermediate",
    labelTh: "ระดับกลาง",
    cefr: "B1–B2",
    xpMultiplier: 1.0,
    passScore: 65,
    recommendedRate: 0.9,
    descriptionTh: "ฝึกไวยากรณ์ระดับกลาง คำเชื่อม และโครงสร้างประโยคที่ใช้ในชีวิตจริง",
    descriptionEn: "Build solid intermediate structures, connectors, and real-life replies.",
    colorClass: "bg-brand-mintSoft text-brand-mint border-brand-mint/40",
  },
  {
    id: "upper_intermediate",
    label: "Upper Intermediate",
    labelTh: "ระดับกลางสูง",
    cefr: "B2",
    xpMultiplier: 1.2,
    passScore: 72,
    recommendedRate: 1.0,
    descriptionTh: "เน้นสำนวนธรรมชาติ ความสุภาพตามบริบท และการฟังที่ความเร็วปกติ",
    descriptionEn: "Master natural idioms, polite register shifts, and normal native speed.",
    colorClass: "bg-brand-primarySoft text-brand-primary border-brand-primary/40",
  },
  {
    id: "advanced",
    label: "Advanced",
    labelTh: "ระดับสูง",
    cefr: "C1",
    xpMultiplier: 1.4,
    passScore: 80,
    recommendedRate: 1.08,
    descriptionTh: "เจาะลึกความหมายแฝง ภาษาเชิงวิชาชีพ การอ่านบทความเชิงวิเคราะห์ และการเขียนทางการ",
    descriptionEn: "Navigate subtle nuance, workplace diplomacy, analytical reading, and formal prose.",
    colorClass: "bg-brand-secondarySoft text-brand-secondary border-brand-secondary/40",
  },
  {
    id: "expert",
    label: "Expert Challenge",
    labelTh: "ภารกิจผู้เชี่ยวชาญ",
    cefr: "C2",
    xpMultiplier: 1.75,
    passScore: 88,
    recommendedRate: 1.15,
    descriptionTh: "ท้าทายความเร็วใกล้เคียงเจ้าของภาษาแบบเข้มข้น ไม่มีคำใบ้ และเกณฑ์คะแนนสูง",
    descriptionEn: "Fast native cadence, minimal hints, and executive-level accuracy threshold.",
    colorClass: "bg-brand-pinkSoft text-brand-pink border-brand-pink/40",
  },
];

export interface WorldVocabTeachingItem {
  term: string;
  reading: string;
  meaningTh: string;
  meaningEn: string;
  register: "Formal" | "Workplace" | "Idiomatic" | "Colloquial" | "Academic";
  nuanceNoteTh: string;
  nuanceNoteEn: string;
  exampleTarget: string;
  exampleMeaningTh: string;
  exampleMeaningEn: string;
}

export interface WorldGrammarPoint {
  pattern: string;
  nameTh: string;
  nameEn: string;
  explanationTh: string;
  explanationEn: string;
  contrastTipTh: string;
  commonMistake: string;
  nativeCorrection: string;
  examples: Array<{
    target: string;
    reading?: string;
    meaningTh: string;
    meaningEn: string;
  }>;
}

export interface WorldDialogueLine {
  speaker: string;
  role: string;
  text: string;
  reading?: string;
  meaningTh: string;
}

export interface WorldScenarioPrompt {
  id: string;
  category: ScenarioCategory;
  titleTh: string;
  titleEn: string;
  settingTh: string;
  settingEn: string;
  partnerName: string;
  partnerRole: string;
  partnerLine: string;
  partnerReading?: string;
  partnerMeaningTh: string;
  goalTh: string;
  options: Array<{
    id: string;
    text: string;
    reading?: string;
    tone: "best" | "acceptable" | "awkward";
    feedbackTh: string;
    feedbackEn: string;
    points: number;
  }>;
  freeResponseGuide: {
    promptHintTh: string;
    keyPhrases: string[];
    modelAnswer: string;
    modelReading?: string;
    modelExplanationTh: string;
  };
}

export interface WorldQuizQuestion {
  id: string;
  kind: "multiple_choice" | "fill_blank" | "inference";
  difficultyMin?: WorldDifficulty;
  promptTh: string;
  promptEn: string;
  contextLine?: string;
  options: string[];
  correctAnswer: string;
  hintTh: string;
  explanationTh: string;
  explanationEn: string;
  points: number;
}

export interface WorldWritingTask {
  titleTh: string;
  titleEn: string;
  scenarioTh: string;
  scenarioEn: string;
  registerLabel: string;
  minLength: number;
  maxLengthHint: string;
  structureChecklistTh: string[];
  requiredConnectors: string[];
  sampleAnswer: string;
  sampleNotesTh: string;
}

export interface WorldReadingPassage {
  headline: string;
  sourceStyle: string;
  estimatedReadMin: number;
  paragraphs: string[];
  glossary: Array<{ term: string; reading?: string; meaningTh: string }>;
  summaryTakeawayTh: string;
}

export interface WorldModule {
  id: string;
  order: number;
  type: WorldModuleType;
  titleTh: string;
  titleEn: string;
  subtitleTh: string;
  subtitleEn: string;
  xpReward: number;
  estimatedMinutes: number;
  difficultyDefault: WorldDifficulty;
  overviewTh: string;
  overviewEn: string;
  // Teaching content (always taught BEFORE assessment)
  vocabItems?: WorldVocabTeachingItem[];
  grammarPoints?: WorldGrammarPoint[];
  scenarios?: WorldScenarioPrompt[];
  listeningDialogue?: {
    titleTh: string;
    contextTh: string;
    recommendedSpeed: number;
    lines: WorldDialogueLine[];
    coachingTipsTh: string[];
  };
  readingPassage?: WorldReadingPassage;
  writingTask?: WorldWritingTask;
  // Interactive evaluation
  questions: WorldQuizQuestion[];
}

export interface WorldMission {
  id: string;
  titleTh: string;
  titleEn: string;
  requirementType: "complete_count" | "complete_module" | "exam_score" | "medal";
  targetValue: string | number;
  xpBonus: number;
}

export interface WorldCountryTrack {
  code: string; // matches languages.code ('en', 'ja', 'ko', 'zh', 'fr', 'es', 'de', 'th')
  countryNameEn: string;
  countryNameTh: string;
  cityHub: string;
  flag: string;
  speechLocale: string;
  cefrRange: string;
  taglineTh: string;
  taglineEn: string;
  culturalNoteTh: string;
  themeColor: "blue" | "violet" | "mint" | "amber" | "pink";
  // Position on the 1000x500 SVG World Map
  mapCoords: { x: number; y: number };
  regionLabel: string;
  modules: WorldModule[];
  missions: WorldMission[];
}

export interface WorldModuleProgressRow {
  country_code: string;
  module_id: string;
  module_type: WorldModuleType;
  difficulty: WorldDifficulty;
  score: number;
  max_score: number;
  accuracy_pct: number;
  attempts: number;
  completed_at: string;
  updated_at: string;
}

export interface WorldMedalRow {
  country_code: string;
  medal_tier: WorldMedalTier;
  earned_at: string;
}
