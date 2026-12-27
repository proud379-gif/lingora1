import type { GrammarCefrLevel, GrammarLanguageCode, GrammarTopic } from "./types";
import { GRAMMAR_EN_TOPICS } from "./languages/en";
import { GRAMMAR_JA_TOPICS } from "./languages/ja";
import { GRAMMAR_KO_TOPICS } from "./languages/ko";
import { GRAMMAR_ZH_TOPICS } from "./languages/zh";
import { GRAMMAR_FR_TOPICS } from "./languages/fr";
import { GRAMMAR_ES_TOPICS } from "./languages/es";
import { GRAMMAR_DE_TOPICS } from "./languages/de";
import { GRAMMAR_TH_TOPICS } from "./languages/th";

export const ALL_GRAMMAR_TOPICS: GrammarTopic[] = [
  ...GRAMMAR_EN_TOPICS,
  ...GRAMMAR_JA_TOPICS,
  ...GRAMMAR_KO_TOPICS,
  ...GRAMMAR_ZH_TOPICS,
  ...GRAMMAR_FR_TOPICS,
  ...GRAMMAR_ES_TOPICS,
  ...GRAMMAR_DE_TOPICS,
  ...GRAMMAR_TH_TOPICS,
];

const LEVEL_ORDER: Record<GrammarCefrLevel, number> = {
  A1: 1,
  A2: 2,
  B1: 3,
  B2: 4,
  C1: 5,
  C2: 6,
};

export function getGrammarTopicsByLanguage(lang: GrammarLanguageCode): GrammarTopic[] {
  return ALL_GRAMMAR_TOPICS.filter((t) => t.languageCode === lang).sort(
    (a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level] || a.order - b.order
  );
}

export function getGrammarTopicById(id: string): GrammarTopic | null {
  return ALL_GRAMMAR_TOPICS.find((t) => t.id === id) || null;
}

export function normalizeAnswer(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}
