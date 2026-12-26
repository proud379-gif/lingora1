import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser, mapSqliteProfile } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";
import { computeDailyMissions, evaluateAndGrantAchievements } from "@/lib/gamification/srs";

const completeSchema = z.object({
  score: z.number().int().min(0),
  maxScore: z.number().int().min(1),
  exercisesCompleted: z.number().int().min(1).max(50),
  minutesSpent: z.number().int().min(1).max(120).default(8),
  comboBonusXp: z.number().int().min(0).max(50).optional().default(0),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ lessonId: string }> }
) {
  try {
    const user = await requireUser();
    const { lessonId } = await context.params;
    const body = await req.json();
    const parsed = completeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid completion summary." }, { status: 400 });
    }

    const db = getDb();
    const lesson = db
      .prepare(`SELECT id, title, xp_reward, is_premium FROM lessons WHERE id = ?`)
      .get(lessonId) as { id: string; title: string; xp_reward: number; is_premium: number } | undefined;

    if (!lesson) {
      return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
    }

    if (Boolean(lesson.is_premium) && user.subscription_tier !== "pro" && user.role !== "admin") {
      return NextResponse.json({ error: "Pro subscription required." }, { status: 403 });
    }

    const accuracyPct = Math.min(100, Math.round((parsed.data.score / parsed.data.maxScore) * 100));
    const existingProgress = db
      .prepare(`SELECT status FROM user_progress WHERE user_id = ? AND lesson_id = ?`)
      .get(user.id, lessonId) as { status: string } | undefined;

    const isFirstCompletion = existingProgress?.status !== "completed";
    const baseXp = isFirstCompletion
      ? lesson.xp_reward + Math.round(parsed.data.score * 0.5)
      : Math.max(10, Math.round(lesson.xp_reward * 0.25));
    let earnedXp = baseXp + parsed.data.comboBonusXp;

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
    const newlyCompletedMissions: Array<{ key: string; title: string; xp_reward: number }> = [];

    db.exec("BEGIN TRANSACTION");
    try {
      db.prepare(
        `INSERT INTO user_progress (id, user_id, lesson_id, status, score, max_score, accuracy_pct, attempts, completed_at, updated_at)
         VALUES (?, ?, ?, 'completed', ?, ?, ?, 1, datetime('now'), datetime('now'))
         ON CONFLICT (user_id, lesson_id) DO UPDATE SET
           status = 'completed',
           score = MAX(user_progress.score, excluded.score),
           max_score = excluded.max_score,
           accuracy_pct = MAX(user_progress.accuracy_pct, excluded.accuracy_pct),
           attempts = user_progress.attempts + 1,
           completed_at = COALESCE(user_progress.completed_at, datetime('now')),
           updated_at = datetime('now')`
      ).run(crypto.randomUUID(), user.id, lessonId, parsed.data.score, parsed.data.maxScore, accuracyPct);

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
         VALUES (?, ?, ?, ?, 1, ?, ?, ?)
         ON CONFLICT (user_id, activity_date) DO UPDATE SET
           xp_earned = daily_activity.xp_earned + excluded.xp_earned,
           lessons_completed = daily_activity.lessons_completed + 1,
           exercises_completed = MAX(daily_activity.exercises_completed, excluded.exercises_completed),
           minutes_spent = daily_activity.minutes_spent + excluded.minutes_spent,
           daily_goal_met = CASE WHEN (daily_activity.minutes_spent + excluded.minutes_spent) >= ? THEN 1 ELSE daily_activity.daily_goal_met END`
      ).run(
        crypto.randomUUID(),
        user.id,
        today,
        earnedXp,
        parsed.data.exercisesCompleted,
        parsed.data.minutesSpent,
        parsed.data.minutesSpent >= user.daily_goal_minutes ? 1 : 0,
        user.daily_goal_minutes
      );

      // Evaluate and reward newly completed Daily Missions (once per mission per day)
      const activityAfter = db
        .prepare(`SELECT * FROM daily_activity WHERE user_id = ? AND activity_date = ?`)
        .get(user.id, today) as
        | {
            xp_earned: number;
            lessons_completed: number;
            exercises_completed: number;
            minutes_spent: number;
            claimed_missions?: string;
          }
        | undefined;

      if (activityAfter) {
        let claimedSet = new Set<string>();
        try {
          const parsedClaimed = JSON.parse(activityAfter.claimed_missions || "[]");
          if (Array.isArray(parsedClaimed)) {
            claimedSet = new Set(parsedClaimed.map(String));
          }
        } catch {
          claimedSet = new Set();
        }

        const missionsNow = computeDailyMissions({
          todayXp: activityAfter.xp_earned,
          todayLessons: activityAfter.lessons_completed,
          todayExercises: activityAfter.exercises_completed,
          dailyGoalMinutes: user.daily_goal_minutes,
          todayMinutes: activityAfter.minutes_spent,
        });

        let missionBonusTotal = 0;
        for (const m of missionsNow) {
          if (m.completed && !claimedSet.has(m.key)) {
            claimedSet.add(m.key);
            missionBonusTotal += m.xp_reward;
            newlyCompletedMissions.push({ key: m.key, title: m.title, xp_reward: m.xp_reward });
          }
        }

        if (missionBonusTotal > 0) {
          earnedXp += missionBonusTotal;
          db.prepare(
            `UPDATE profiles SET total_xp = total_xp + ?, weekly_xp = weekly_xp + ? WHERE id = ?`
          ).run(missionBonusTotal, missionBonusTotal, user.id);
          db.prepare(
            `UPDATE daily_activity SET xp_earned = xp_earned + ?, claimed_missions = ? WHERE user_id = ? AND activity_date = ?`
          ).run(missionBonusTotal, JSON.stringify(Array.from(claimedSet)), user.id, today);
        }
      }

      // Register lesson vocabulary into spaced repetition queue
      const vocabRows = db
        .prepare(`SELECT id FROM vocabulary WHERE lesson_id = ?`)
        .all(lessonId) as Array<{ id: string }>;
      for (const v of vocabRows) {
        db.prepare(
          `INSERT OR IGNORE INTO user_vocabulary (id, user_id, vocabulary_id, mastery_level, next_review_at)
           VALUES (?, ?, ?, 1, datetime('now'))`
        ).run(crypto.randomUUID(), user.id, v.id);
      }

      unlockedAchievements = evaluateAndGrantAchievements(db, user.id, accuracyPct);
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    const updatedProfile = db.prepare(`SELECT * FROM profiles WHERE id = ?`).get(user.id) as Record<string, unknown>;
    const completedRows = db
      .prepare(`SELECT lesson_id FROM user_progress WHERE user_id = ? AND status = 'completed'`)
      .all(user.id) as Array<{ lesson_id: string }>;

    return NextResponse.json({
      ok: true,
      earnedXp,
      comboBonusXp: parsed.data.comboBonusXp,
      accuracyPct,
      streak: newStreak,
      unlockedAchievements,
      newlyCompletedMissions,
      completedLessonIds: completedRows.map((r) => r.lesson_id),
      user: mapSqliteProfile(updatedProfile),
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to save lesson progress." }, { status: 500 });
  }
}
