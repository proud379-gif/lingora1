import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { mapSqliteProfile, requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";
import { getGrammarTopicById, normalizeAnswer } from "@/lib/grammar/catalog";
import { evaluateAndGrantAchievements } from "@/lib/gamification/srs";
import { consumeUserHearts, syncAndGetUserHearts } from "@/lib/gamification/hearts-db";

export const dynamic = "force-dynamic";

const completeSchema = z.object({
  topicId: z.string().trim().min(2).max(120),
  answers: z.record(z.string(), z.string()),
});

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const parsed = completeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid exercise submission." }, { status: 400 });
    }

    const topic = getGrammarTopicById(parsed.data.topicId);
    if (!topic) {
      return NextResponse.json({ error: "Grammar topic not found." }, { status: 404 });
    }

    // Always grade server-side so XP and scores cannot be forged by the client
    const feedback = topic.exercises.map((ex) => {
      const userAnswer = String(parsed.data.answers[ex.id] || "");
      const isCorrect =
        normalizeAnswer(userAnswer) === normalizeAnswer(ex.correctAnswer);
      return {
        id: ex.id,
        userAnswer,
        correctAnswer: ex.correctAnswer,
        isCorrect,
        explanationTh: ex.explanationTh,
        explanationEn: ex.explanationEn,
      };
    });

    const maxScore = topic.exercises.length;
    const score = feedback.filter((f) => f.isCorrect).length;
    const accuracyPct = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;

    const db = getDb();
    const currentHearts = syncAndGetUserHearts(db, user.id);
    if (currentHearts.hearts <= 0) {
      return NextResponse.json(
        {
          error: "หัวใจหมดแล้ว กรุณารอรับหัวใจคืนอัตโนมัติก่อนส่งแบบฝึกหัด",
          code: "OUT_OF_HEARTS",
          heartsState: currentHearts,
        },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }

    const existing = db
      .prepare(
        `SELECT attempts, accuracy_pct FROM grammar_progress WHERE user_id = ? AND topic_id = ?`
      )
      .get(user.id, topic.id) as { attempts: number; accuracy_pct: number } | undefined;

    const isRepeat = Boolean(existing);
    const earnedXp = isRepeat
      ? Math.max(5, Math.round(topic.xpReward * 0.3 * (accuracyPct / 100)))
      : Math.max(10, Math.round(topic.xpReward * Math.max(0.4, accuracyPct / 100)));

    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    let newStreak = user.current_streak;
    if (user.last_activity_date === today) {
      newStreak = Math.max(1, user.current_streak);
    } else if (user.last_activity_date === yesterday) {
      newStreak = user.current_streak + 1;
    } else {
      newStreak = 1;
    }
    const longestStreak = Math.max(user.longest_streak, newStreak);

    let unlockedAchievements: string[] = [];

    db.exec("BEGIN TRANSACTION");
    try {
      db.prepare(
        `INSERT INTO grammar_progress (
           id, user_id, topic_id, language_code, level_code, score, max_score, accuracy_pct, attempts, xp_earned, completed_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, datetime('now'), datetime('now'))
         ON CONFLICT (user_id, topic_id) DO UPDATE SET
           score = MAX(grammar_progress.score, excluded.score),
           max_score = excluded.max_score,
           accuracy_pct = MAX(grammar_progress.accuracy_pct, excluded.accuracy_pct),
           attempts = grammar_progress.attempts + 1,
           xp_earned = grammar_progress.xp_earned + excluded.xp_earned,
           updated_at = datetime('now')`
      ).run(
        crypto.randomUUID(),
        user.id,
        topic.id,
        topic.languageCode,
        topic.level,
        score,
        maxScore,
        accuracyPct,
        earnedXp
      );

      db.prepare(
        `UPDATE profiles
         SET total_xp = total_xp + ?,
             weekly_xp = weekly_xp + ?,
             current_streak = ?,
             longest_streak = ?,
             last_activity_date = ?,
             updated_at = datetime('now')
         WHERE id = ?`
      ).run(earnedXp, earnedXp, newStreak, longestStreak, today, user.id);

      db.prepare(
        `INSERT INTO daily_activity (id, user_id, activity_date, xp_earned, lessons_completed, exercises_completed, minutes_spent, daily_goal_met)
         VALUES (?, ?, ?, ?, 1, ?, 5, ?)
         ON CONFLICT (user_id, activity_date) DO UPDATE SET
           xp_earned = daily_activity.xp_earned + excluded.xp_earned,
           lessons_completed = daily_activity.lessons_completed + 1,
           exercises_completed = daily_activity.exercises_completed + excluded.exercises_completed,
           minutes_spent = daily_activity.minutes_spent + 5,
           daily_goal_met = CASE WHEN (daily_activity.minutes_spent + 5) >= ? THEN 1 ELSE daily_activity.daily_goal_met END`
      ).run(
        crypto.randomUUID(),
        user.id,
        today,
        earnedXp,
        maxScore,
        5 >= user.daily_goal_minutes ? 1 : 0,
        user.daily_goal_minutes
      );

      unlockedAchievements = evaluateAndGrantAchievements(db, user.id, accuracyPct);
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    const wrongCount = Math.max(0, maxScore - score);
    const heartOutcome =
      wrongCount > 0
        ? consumeUserHearts(db, user.id, wrongCount)
        : { state: currentHearts, heartsLost: 0 };

    const updatedRow = db
      .prepare(`SELECT * FROM profiles WHERE id = ?`)
      .get(user.id) as Record<string, unknown>;
    const progressRow = db
      .prepare(
        `SELECT topic_id, language_code, level_code, score, max_score, accuracy_pct, attempts, xp_earned, completed_at, updated_at
         FROM grammar_progress
         WHERE user_id = ? AND topic_id = ?`
      )
      .get(user.id, topic.id);

    return NextResponse.json(
      {
        ok: true,
        score,
        maxScore,
        accuracyPct,
        earnedXp,
        isRepeat,
        feedback,
        unlockedAchievements,
        progress: progressRow,
        heartsLost: heartOutcome.heartsLost,
        heartsState: heartOutcome.state,
        user: mapSqliteProfile(updatedRow),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to submit grammar exercises." }, { status: 500 });
  }
}
