import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { evaluatePronunciation } from "./pronunciation";
import type { DailyMission, ExerciseType, PronunciationAnalysis } from "@/types/lingora";

export function normalizeText(value: string): string {
  return value
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/[.,!?;:'"¿¡。、！？]/g, "")
    .replace(/\s+/g, " ");
}

export function evaluateExerciseAnswer(params: {
  exerciseType: ExerciseType;
  targetText: string;
  correctValues: string[];
  matchPairs?: Array<{ left: string; right: string }>;
  userResponse: unknown;
}): { isCorrect: boolean; similarity: number; pronunciation?: PronunciationAnalysis } {
  const { exerciseType, targetText, correctValues, matchPairs, userResponse } = params;

  if (exerciseType === "word_matching") {
    const submitted = (userResponse ?? {}) as Record<string, string>;
    if (!matchPairs || matchPairs.length === 0) {
      return { isCorrect: false, similarity: 0 };
    }
    const allMatched = matchPairs.every(
      (p) => normalizeText(submitted[p.left] || "") === normalizeText(p.right)
    );
    return { isCorrect: allMatched, similarity: allMatched ? 1 : 0 };
  }

  if (exerciseType === "sentence_ordering") {
    const submittedText = Array.isArray(userResponse)
      ? userResponse.join(" ")
      : String(userResponse || "");
    const compactSubmitted = normalizeText(submittedText).replace(/\s+/g, "");
    const compactTarget = normalizeText(targetText).replace(/\s+/g, "");
    const match =
      normalizeText(submittedText) === normalizeText(targetText) ||
      (compactTarget.length > 0 && compactSubmitted === compactTarget);
    return { isCorrect: match, similarity: match ? 1 : 0 };
  }

  if (exerciseType === "pronunciation") {
    const analysis = evaluatePronunciation(targetText, String(userResponse || ""));
    return {
      isCorrect: analysis.passed,
      similarity: Number((analysis.score / 100).toFixed(2)),
      pronunciation: analysis,
    };
  }

  if (exerciseType === "translation") {
    const submitted = normalizeText(String(userResponse || ""));
    const accepted = [targetText, ...correctValues].map(normalizeText).filter(Boolean);
    const exact = accepted.some((a) => a === submitted);
    return { isCorrect: exact, similarity: exact ? 1 : 0 };
  }

  // multiple_choice, fill_blank, listening_comprehension, true_false, reading_comprehension, quick_quiz
  const submitted = normalizeText(String(userResponse || ""));
  const accepted = [targetText, ...correctValues].map(normalizeText).filter(Boolean);
  const isCorrect = accepted.some((a) => a === submitted);
  return { isCorrect, similarity: isCorrect ? 1 : 0 };
}

export function calculateNextSm2Review(params: {
  quality: number; // 0 (again) | 3 (hard) | 4 (good) | 5 (easy)
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
}) {
  const { quality, repetitions, intervalDays, easeFactor } = params;
  let nextReps = repetitions;
  let nextInterval = intervalDays;
  let nextEase = easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  if (nextEase < 1.3) nextEase = 1.3;

  if (quality < 3) {
    nextReps = 0;
    nextInterval = 1;
  } else {
    if (repetitions === 0) nextInterval = 1;
    else if (repetitions === 1) nextInterval = 6;
    else nextInterval = Math.round(intervalDays * nextEase);
    nextReps = repetitions + 1;
  }

  const nextReviewAt = new Date(Date.now() + nextInterval * 86400 * 1000).toISOString();
  const masteryLevel = Math.min(5, Math.max(0, nextReps));

  return {
    repetitions: nextReps,
    intervalDays: nextInterval,
    easeFactor: Number(nextEase.toFixed(2)),
    nextReviewAt,
    masteryLevel,
  };
}

export function computeDailyMissions(params: {
  todayXp: number;
  todayLessons: number;
  todayExercises: number;
  dailyGoalMinutes: number;
  todayMinutes: number;
}): DailyMission[] {
  const targetXp = Math.max(30, params.dailyGoalMinutes * 3);
  return [
    {
      key: "daily_xp",
      title: `Earn ${targetXp} XP today`,
      target: targetXp,
      current: Math.min(targetXp, params.todayXp),
      xp_reward: 20,
      completed: params.todayXp >= targetXp,
    },
    {
      key: "complete_lesson",
      title: "Complete 1 structured lesson",
      target: 1,
      current: Math.min(1, params.todayLessons),
      xp_reward: 15,
      completed: params.todayLessons >= 1,
    },
    {
      key: "exercise_precision",
      title: "Finish 3 interactive exercises",
      target: 3,
      current: Math.min(3, params.todayExercises),
      xp_reward: 15,
      completed: params.todayExercises >= 3,
    },
    {
      key: "active_minutes",
      title: `Reach ${params.dailyGoalMinutes} study minutes`,
      target: params.dailyGoalMinutes,
      current: Math.min(params.dailyGoalMinutes, params.todayMinutes),
      xp_reward: 15,
      completed: params.todayMinutes >= params.dailyGoalMinutes,
    },
  ];
}

export function evaluateAndGrantAchievements(
  db: DatabaseSync,
  userId: string,
  latestAccuracyPct: number
): string[] {
  const profile = db
    .prepare(`SELECT total_xp, current_streak FROM profiles WHERE id = ?`)
    .get(userId) as { total_xp: number; current_streak: number } | undefined;
  if (!profile) return [];

  const completedLessons = (
    db
      .prepare(`SELECT COUNT(*) as cnt FROM user_progress WHERE user_id = ? AND status = 'completed'`)
      .get(userId) as { cnt: number }
  ).cnt;

  const reviewedVocab = (
    db
      .prepare(`SELECT COUNT(*) as cnt FROM user_vocabulary WHERE user_id = ? AND (correct_count + incorrect_count) > 0`)
      .get(userId) as { cnt: number }
  ).cnt;

  const allAchievements = db.prepare(`SELECT * FROM achievements`).all() as Array<{
    id: string;
    slug: string;
    title: string;
    category: string;
    threshold: number;
    xp_bonus: number;
  }>;

  const unlockedRows = db
    .prepare(`SELECT achievement_id FROM user_achievements WHERE user_id = ?`)
    .all(userId) as Array<{ achievement_id: string }>;
  const unlockedSet = new Set(unlockedRows.map((r) => r.achievement_id));

  const newlyUnlocked: string[] = [];

  for (const ach of allAchievements) {
    if (unlockedSet.has(ach.id)) continue;
    let met = false;
    if (ach.category === "curriculum" && completedLessons >= ach.threshold) met = true;
    if (ach.category === "consistency" && profile.current_streak >= ach.threshold) met = true;
    if (ach.category === "xp" && profile.total_xp >= ach.threshold) met = true;
    if (ach.category === "vocabulary" && reviewedVocab >= ach.threshold) met = true;
    if (ach.category === "accuracy" && latestAccuracyPct >= ach.threshold) met = true;

    if (met) {
      db.prepare(`INSERT INTO user_achievements (id, user_id, achievement_id) VALUES (?, ?, ?)`).run(
        crypto.randomUUID(),
        userId,
        ach.id
      );
      db.prepare(`UPDATE profiles SET total_xp = total_xp + ?, weekly_xp = weekly_xp + ? WHERE id = ?`).run(
        ach.xp_bonus,
        ach.xp_bonus,
        userId
      );
      db.prepare(`INSERT INTO notifications (id, user_id, kind, title, body) VALUES (?, ?, 'achievement', ?, ?)`).run(
        crypto.randomUUID(),
        userId,
        `Milestone unlocked: ${ach.title}`,
        `You earned +${ach.xp_bonus} bonus XP.`
      );
      newlyUnlocked.push(ach.title);
    }
  }

  return newlyUnlocked;
}
