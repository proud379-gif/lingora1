import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { getGrammarTopicsByLanguage, normalizeAnswer } from "@/lib/grammar/catalog";
import { GRAMMAR_LANGUAGES, type GrammarCefrLevel, type GrammarLanguageCode } from "@/lib/grammar/types";
import { getWorldCountryTrack } from "@/lib/world-map/catalog";

export type ExamSkillCategory = "grammar" | "vocabulary" | "reading" | "usage";

export interface ExamQuestionInternal {
  id: string;
  skill: ExamSkillCategory;
  cefrLevel: string;
  promptTh: string;
  promptEn: string;
  contextPassage?: string;
  options: string[];
  correctAnswer: string;
  explanationTh: string;
  explanationEn: string;
}

export interface PublicExamQuestion {
  id: string;
  skill: ExamSkillCategory;
  cefrLevel: string;
  promptTh: string;
  promptEn: string;
  contextPassage?: string;
  options: string[];
}

export const EXAM_SKILL_LABELS: Record<ExamSkillCategory, { th: string; en: string }> = {
  grammar: { th: "ไวยากรณ์และโครงสร้าง", en: "Grammar & Structure" },
  vocabulary: { th: "คำศัพท์และสำนวน", en: "Vocabulary & Idioms" },
  reading: { th: "การอ่านจับใจความ", en: "Reading Comprehension" },
  usage: { th: "การใช้ภาษาในบริบทจริง", en: "Contextual Usage" },
};

function deterministicHash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function deterministicShuffle<T>(arr: T[], seedStr: string): T[] {
  const copy = [...arr];
  let state = deterministicHash(seedStr);
  for (let i = copy.length - 1; i > 0; i--) {
    state = (state * 1664525 + 1013904223) >>> 0;
    const j = state % (i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Builds an internal pool of real graded exam questions across all 8 languages & CEFR A1-C2
 * using verified Grammar Library items, World Map advanced reading/usage modules, and
 * Listening Studio vocabulary items in SQLite.
 */
export function buildExamQuestionPool(
  db: DatabaseSync,
  langCode: GrammarLanguageCode,
  targetLevel: GrammarCefrLevel | "MIXED"
): ExamQuestionInternal[] {
  const pool: ExamQuestionInternal[] = [];
  const langMeta =
    GRAMMAR_LANGUAGES.find((l) => l.code === langCode) || GRAMMAR_LANGUAGES[0];

  // 1. Grammar Library exercises (with MCQ options)
  const topics = getGrammarTopicsByLanguage(langCode);
  for (const topic of topics) {
    if (targetLevel !== "MIXED" && topic.level !== targetLevel) {
      // Also allow adjacent CEFR levels as backup later if needed
      continue;
    }
    for (const ex of topic.exercises) {
      if (ex.kind === "mcq" && Array.isArray(ex.options) && ex.options.length >= 2) {
        pool.push({
          id: `exm-gr-${ex.id}`,
          skill:
            topic.category === "particles_articles" || topic.category === "discourse_style"
              ? "usage"
              : "grammar",
          cefrLevel: topic.level,
          promptTh: `[${topic.titleTh}] ${ex.promptTh}`,
          promptEn: ex.promptEn,
          options: ex.options,
          correctAnswer: ex.correctAnswer,
          explanationTh: `${ex.explanationTh} (โครงสร้าง: ${topic.structure})`,
          explanationEn: ex.explanationEn,
        });
      }
    }
  }

  // Fallback if chosen CEFR level has fewer grammar MCQs: include all levels for the language
  if (pool.length < 4 && targetLevel !== "MIXED") {
    for (const topic of topics) {
      if (topic.level === targetLevel) continue;
      for (const ex of topic.exercises) {
        if (ex.kind === "mcq" && Array.isArray(ex.options) && ex.options.length >= 2) {
          pool.push({
            id: `exm-gr-${ex.id}`,
            skill: "grammar",
            cefrLevel: topic.level,
            promptTh: `[${topic.titleTh}] ${ex.promptTh}`,
            promptEn: ex.promptEn,
            options: ex.options,
            correctAnswer: ex.correctAnswer,
            explanationTh: `${ex.explanationTh} (โครงสร้าง: ${topic.structure})`,
            explanationEn: ex.explanationEn,
          });
        }
      }
    }
  }

  // 2. World Map reading, vocabulary & final exam questions
  const track = getWorldCountryTrack(langCode);
  if (track) {
    for (const mod of track.modules) {
      const passage = mod.readingPassage
        ? `${mod.readingPassage.headline}\n${mod.readingPassage.paragraphs.slice(0, 2).join(" ")}`
        : undefined;
      for (const q of mod.questions || []) {
        if (!Array.isArray(q.options) || q.options.length < 2) continue;
        const skill: ExamSkillCategory =
          mod.type === "reading"
            ? "reading"
            : mod.type === "vocabulary"
            ? "vocabulary"
            : mod.type === "grammar"
            ? "grammar"
            : "usage";
        pool.push({
          id: `exm-wm-${q.id}`,
          skill,
          cefrLevel: mod.type === "final_exam" ? "C1" : "B2",
          promptTh: q.promptTh,
          promptEn: q.promptEn,
          contextPassage: passage || q.contextLine,
          options: q.options,
          correctAnswer: q.correctAnswer,
          explanationTh: q.explanationTh,
          explanationEn: q.explanationEn,
        });
      }
    }
  }

  // 3. Listening Studio real vocabulary MCQs from SQLite (for chosen language & level)
  const levelFilterSql = targetLevel !== "MIXED" ? "AND level_code = ?" : "";
  const lsParams: string[] =
    targetLevel !== "MIXED" ? [langCode, targetLevel] : [langCode];
  let words = db
    .prepare(
      `SELECT id, term, thai_reading, meaning_th, meaning_en, level_code, example_sentence, example_meaning_th
       FROM listening_studio_words
       WHERE language_code = ? ${levelFilterSql}
       LIMIT 80`
    )
    .all(...lsParams) as Array<{
    id: string;
    term: string;
    thai_reading: string;
    meaning_th: string;
    meaning_en: string;
    level_code: string;
    example_sentence: string;
    example_meaning_th: string;
  }>;

  if (words.length < 16) {
    words = db
      .prepare(
        `SELECT id, term, thai_reading, meaning_th, meaning_en, level_code, example_sentence, example_meaning_th
         FROM listening_studio_words
         WHERE language_code = ?
         LIMIT 80`
      )
      .all(langCode) as typeof words;
  }

  if (words.length >= 4) {
    const picked = words.slice(0, Math.min(8, Math.floor(words.length / 4) * 4));
    for (let i = 0; i < picked.length; i++) {
      const target = picked[i];
      const distractors: string[] = [];
      for (let j = 1; j < words.length && distractors.length < 3; j++) {
        const cand = words[(i * 7 + j * 3) % words.length];
        if (
          cand.id !== target.id &&
          cand.meaning_th !== target.meaning_th &&
          !distractors.includes(cand.meaning_th)
        ) {
          distractors.push(cand.meaning_th);
        }
      }
      if (distractors.length === 3) {
        pool.push({
          id: `exm-voc-${target.id}`,
          skill: "vocabulary",
          cefrLevel: target.level_code || "A1",
          promptTh: `คำว่า "${target.term}" (${langMeta.nativeName} · คำอ่าน: ${target.thai_reading}) มีความหมายตรงกับข้อใด?`,
          promptEn: `What is the meaning of "${target.term}"?`,
          options: deterministicShuffle(
            [target.meaning_th, ...distractors],
            target.id
          ),
          correctAnswer: target.meaning_th,
          explanationTh: `"${target.term}" (${target.thai_reading}) หมายถึง "${target.meaning_th}" (${target.meaning_en}) · ตัวอย่าง: ${target.example_sentence} (${target.example_meaning_th})`,
          explanationEn: `"${target.term}" means "${target.meaning_en}".`,
        });
      }
    }
  }

  return pool;
}

export function generateExamSession(
  db: DatabaseSync,
  params: {
    langCode: GrammarLanguageCode;
    level: GrammarCefrLevel | "MIXED";
    questionCount: number;
  }
): {
  examId: string;
  languageCode: GrammarLanguageCode;
  levelCode: string;
  timeLimitSeconds: number;
  questions: PublicExamQuestion[];
} {
  const pool = buildExamQuestionPool(db, params.langCode, params.level);
  const count = Math.max(4, Math.min(20, params.questionCount));

  // Balance skills where possible
  const bySkill: Record<ExamSkillCategory, ExamQuestionInternal[]> = {
    grammar: [],
    vocabulary: [],
    reading: [],
    usage: [],
  };
  const shuffledPool = deterministicShuffle(
    pool,
    `${params.langCode}-${params.level}-${Date.now()}`
  );
  for (const item of shuffledPool) {
    bySkill[item.skill].push(item);
  }

  const chosen: ExamQuestionInternal[] = [];
  const chosenIds = new Set<string>();
  const skillOrder: ExamSkillCategory[] = ["grammar", "vocabulary", "reading", "usage"];

  let round = 0;
  while (chosen.length < count && round < count * 2) {
    const skill = skillOrder[round % skillOrder.length];
    const nextItem = bySkill[skill].shift();
    if (nextItem && !chosenIds.has(nextItem.id)) {
      chosen.push(nextItem);
      chosenIds.add(nextItem.id);
    }
    round++;
  }
  for (const item of shuffledPool) {
    if (chosen.length >= count) break;
    if (!chosenIds.has(item.id)) {
      chosen.push(item);
      chosenIds.add(item.id);
    }
  }

  return {
    examId: `exam-${crypto.randomUUID().slice(0, 8)}`,
    languageCode: params.langCode,
    levelCode: params.level,
    timeLimitSeconds: Math.max(180, chosen.length * 45),
    questions: chosen.map((q) => ({
      id: q.id,
      skill: q.skill,
      cefrLevel: q.cefrLevel,
      promptTh: q.promptTh,
      promptEn: q.promptEn,
      contextPassage: q.contextPassage,
      options: q.options,
    })),
  };
}

export function gradeExamSubmission(
  db: DatabaseSync,
  params: {
    langCode: GrammarLanguageCode;
    questionIds: string[];
    answers: Record<string, string>;
  }
) {
  const fullPool = buildExamQuestionPool(db, params.langCode, "MIXED");
  const lookup = new Map<string, ExamQuestionInternal>();
  for (const q of fullPool) {
    lookup.set(q.id, q);
  }

  const categoryTotals: Record<ExamSkillCategory, { correct: number; total: number }> = {
    grammar: { correct: 0, total: 0 },
    vocabulary: { correct: 0, total: 0 },
    reading: { correct: 0, total: 0 },
    usage: { correct: 0, total: 0 },
  };

  const details: Array<{
    id: string;
    skill: ExamSkillCategory;
    promptTh: string;
    userAnswer: string;
    correctAnswer: string;
    isCorrect: boolean;
    explanationTh: string;
    explanationEn: string;
  }> = [];

  for (const qId of params.questionIds) {
    const q = lookup.get(qId);
    if (!q) continue;
    const userAnswer = String(params.answers[qId] || "");
    const isCorrect =
      normalizeAnswer(userAnswer) === normalizeAnswer(q.correctAnswer);
    categoryTotals[q.skill].total += 1;
    if (isCorrect) {
      categoryTotals[q.skill].correct += 1;
    }
    details.push({
      id: q.id,
      skill: q.skill,
      promptTh: q.promptTh,
      userAnswer,
      correctAnswer: q.correctAnswer,
      isCorrect,
      explanationTh: q.explanationTh,
      explanationEn: q.explanationEn,
    });
  }

  const totalQuestions = details.length;
  const correctCount = details.filter((d) => d.isCorrect).length;
  const scorePct =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  const categoryBreakdown: Record<
    string,
    { labelTh: string; correct: number; total: number; accuracyPct: number }
  > = {};
  const weaknessList: Array<{
    skill: string;
    labelTh: string;
    accuracyPct: number;
    recommendationTh: string;
  }> = [];

  for (const skill of Object.keys(categoryTotals) as ExamSkillCategory[]) {
    const stat = categoryTotals[skill];
    if (stat.total === 0) continue;
    const acc = Math.round((stat.correct / stat.total) * 100);
    categoryBreakdown[skill] = {
      labelTh: EXAM_SKILL_LABELS[skill].th,
      correct: stat.correct,
      total: stat.total,
      accuracyPct: acc,
    };
    if (acc < 80) {
      weaknessList.push({
        skill,
        labelTh: EXAM_SKILL_LABELS[skill].th,
        accuracyPct: acc,
        recommendationTh:
          skill === "grammar"
            ? "ทบทวนโครงสร้างประโยคและทำแบบฝึกหัดใน Grammar Library เพิ่มเติม"
            : skill === "vocabulary"
            ? "ฝึกจำคำศัพท์และฟังเสียงใน Vocabulary Listening Studio วันละ 15 คำ"
            : skill === "reading"
            ? "ฝึกอ่านบทความและจับใจความสำคัญในด่าน World Map"
            : "ฝึกเลือกใช้สำนวนให้เหมาะกับระดับความสุภาพและบริบทจริง",
      });
    }
  }

  weaknessList.sort((a, b) => a.accuracyPct - b.accuracyPct);

  return {
    totalQuestions,
    correctCount,
    scorePct,
    categoryBreakdown,
    weakestCategories: weaknessList,
    details,
  };
}
