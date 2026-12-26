import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { mapSqliteProfile, requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";
import { computeDailyMissions, evaluateAndGrantAchievements } from "@/lib/gamification/srs";

const adventureCompleteSchema = z.object({
  langCode: z.string().min(2).max(10),
  stageId: z.string().min(2).max(120),
  xpEarned: z.number().int().min(5).max(500),
  accuracyPct: z.number().int().min(0).max(100).default(100),
  exercisesCompleted: z.number().int().min(1).max(20).default(4),
  minutesSpent: z.number().int().min(1).max(60).default(5),
});

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const parsed = adventureCompleteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid stage completion payload." }, { status: 400 });
    }

    const db = getDb();
    let totalXpAdded = parsed.data.xpEarned;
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
        `UPDATE profiles
         SET total_xp = total_xp + ?,
             weekly_xp = weekly_xp + ?,
             current_streak = ?,
             longest_streak = ?,
             last_activity_date = ?,
             updated_at = datetime('now')
         WHERE id = ?`
      ).run(totalXpAdded, totalXpAdded, newStreak, longestStreak, today, user.id);

      db.prepare(
        `INSERT INTO daily_activity (id, user_id, activity_date, xp_earned, lessons_completed, exercises_completed, minutes_spent, daily_goal_met)
         VALUES (?, ?, ?, ?, 1, ?, ?, ?)
         ON CONFLICT (user_id, activity_date) DO UPDATE SET
           xp_earned = daily_activity.xp_earned + excluded.xp_earned,
           lessons_completed = daily_activity.lessons_completed + 1,
           exercises_completed = daily_activity.exercises_completed + excluded.exercises_completed,
           minutes_spent = daily_activity.minutes_spent + excluded.minutes_spent,
           daily_goal_met = CASE WHEN (daily_activity.minutes_spent + excluded.minutes_spent) >= ? THEN 1 ELSE daily_activity.daily_goal_met END`
      ).run(
        crypto.randomUUID(),
        user.id,
        today,
        totalXpAdded,
        parsed.data.exercisesCompleted,
        parsed.data.minutesSpent,
        parsed.data.minutesSpent >= user.daily_goal_minutes ? 1 : 0,
        user.daily_goal_minutes
      );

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
          totalXpAdded += missionBonusTotal;
          db.prepare(
            `UPDATE profiles SET total_xp = total_xp + ?, weekly_xp = weekly_xp + ? WHERE id = ?`
          ).run(missionBonusTotal, missionBonusTotal, user.id);
          db.prepare(
            `UPDATE daily_activity SET xp_earned = xp_earned + ?, claimed_missions = ? WHERE user_id = ? AND activity_date = ?`
          ).run(missionBonusTotal, JSON.stringify(Array.from(claimedSet)), user.id, today);
        }
      }

      db.prepare(
        `INSERT INTO user_adventure_progress (id, user_id, language_code, stage_id, xp_earned, accuracy_pct)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT (user_id, stage_id) DO UPDATE SET
           xp_earned = user_adventure_progress.xp_earned + excluded.xp_earned,
           accuracy_pct = MAX(user_adventure_progress.accuracy_pct, excluded.accuracy_pct),
           completed_at = datetime('now')`
      ).run(
        crypto.randomUUID(),
        user.id,
        parsed.data.langCode.toLowerCase(),
        parsed.data.stageId,
        parsed.data.xpEarned,
        parsed.data.accuracyPct
      );

      unlockedAchievements = evaluateAndGrantAchievements(db, user.id, parsed.data.accuracyPct);
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    const updatedProfile = db.prepare(`SELECT * FROM profiles WHERE id = ?`).get(user.id) as Record<string, unknown>;
    const stageRows = db
      .prepare(`SELECT stage_id FROM user_adventure_progress WHERE user_id = ? AND language_code = ?`)
      .all(user.id, parsed.data.langCode.toLowerCase()) as Array<{ stage_id: string }>;

    return NextResponse.json({
      ok: true,
      earnedXp: totalXpAdded,
      streak: newStreak,
      unlockedAchievements,
      newlyCompletedMissions,
      completedStageIdsForLang: stageRows.map((r) => r.stage_id),
      user: mapSqliteProfile(updatedProfile),
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to record adventure completion." }, { status: 500 });
  }
}
