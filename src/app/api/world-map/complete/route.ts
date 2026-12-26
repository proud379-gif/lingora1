import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { mapSqliteProfile, requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";
import { computeDailyMissions, evaluateAndGrantAchievements } from "@/lib/gamification/srs";
import { getWorldModule } from "@/lib/world-map/catalog";
import { determineEarnedMedals, getDifficultyMeta } from "@/lib/world-map/evaluate";
import type { WorldMedalTier, WorldModuleProgressRow } from "@/lib/world-map/types";

const completeSchema = z.object({
  countryCode: z.string().min(2).max(10),
  moduleId: z.string().min(2).max(120),
  difficulty: z
    .enum(["intermediate", "upper_intermediate", "advanced", "expert"])
    .default("intermediate"),
  score: z.number().int().min(0).max(1000).default(100),
  maxScore: z.number().int().min(1).max(1000).default(100),
  accuracyPct: z.number().int().min(0).max(100),
  minutesSpent: z.number().int().min(1).max(90).default(8),
});

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const parsed = completeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid module completion payload." }, { status: 400 });
    }

    const found = getWorldModule(parsed.data.countryCode, parsed.data.moduleId);
    if (!found) {
      return NextResponse.json({ error: "World Map module not found." }, { status: 404 });
    }

    const { track, module: mod } = found;
    const diffMeta = getDifficultyMeta(parsed.data.difficulty);
    const db = getDb();

    const existing = db
      .prepare(
        `SELECT attempts, accuracy_pct FROM world_map_progress
         WHERE user_id = ? AND country_code = ? AND module_id = ?`
      )
      .get(user.id, track.code, mod.id) as
      | { attempts: number; accuracy_pct: number }
      | undefined;

    const isRepeat = Boolean(existing);
    const baseXp = Math.round(mod.xpReward * diffMeta.xpMultiplier);
    const moduleXpAward = isRepeat ? Math.max(15, Math.round(baseXp * 0.35)) : baseXp;
    let totalXpAdded = moduleXpAward;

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
    let newlyEarnedMedals: WorldMedalTier[] = [];
    const newlyCompletedMissions: Array<{ key: string; title: string; xp_reward: number }> = [];

    db.exec("BEGIN TRANSACTION");
    try {
      db.prepare(
        `INSERT INTO world_map_progress (
           id, user_id, country_code, module_id, module_type, difficulty, score, max_score, accuracy_pct, attempts, xp_earned, completed_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, datetime('now'), datetime('now'))
         ON CONFLICT (user_id, country_code, module_id) DO UPDATE SET
           difficulty = excluded.difficulty,
           score = MAX(world_map_progress.score, excluded.score),
           max_score = excluded.max_score,
           accuracy_pct = MAX(world_map_progress.accuracy_pct, excluded.accuracy_pct),
           attempts = world_map_progress.attempts + 1,
           xp_earned = world_map_progress.xp_earned + excluded.xp_earned,
           updated_at = datetime('now')`
      ).run(
        crypto.randomUUID(),
        user.id,
        track.code,
        mod.id,
        mod.type,
        parsed.data.difficulty,
        parsed.data.score,
        parsed.data.maxScore,
        parsed.data.accuracyPct,
        moduleXpAward
      );

      db.prepare(
        `DELETE FROM world_map_drafts WHERE user_id = ? AND country_code = ? AND module_id = ?`
      ).run(user.id, track.code, mod.id);

      const allCountryRows = db
        .prepare(
          `SELECT country_code, module_id, module_type, difficulty, score, max_score, accuracy_pct, attempts, completed_at, updated_at
           FROM world_map_progress
           WHERE user_id = ? AND country_code = ?`
        )
        .all(user.id, track.code) as unknown as WorldModuleProgressRow[];

      const examRow = allCountryRows.find((r) => r.module_type === "final_exam");
      const eligibleMedals = determineEarnedMedals(
        allCountryRows,
        examRow ? Number(examRow.accuracy_pct || 0) : null
      );

      const existingMedalRows = db
        .prepare(
          `SELECT medal_tier FROM world_map_medals WHERE user_id = ? AND country_code = ?`
        )
        .all(user.id, track.code) as Array<{ medal_tier: WorldMedalTier }>;
      const existingMedals = new Set(existingMedalRows.map((r) => r.medal_tier));

      newlyEarnedMedals = eligibleMedals.filter((m) => !existingMedals.has(m));
      const medalXpMap: Record<WorldMedalTier, number> = {
        bronze: 50,
        silver: 100,
        gold: 200,
        diamond: 300,
      };
      let medalXpBonus = 0;
      for (const tier of newlyEarnedMedals) {
        db.prepare(
          `INSERT INTO world_map_medals (id, user_id, country_code, medal_tier) VALUES (?, ?, ?, ?)`
        ).run(crypto.randomUUID(), user.id, track.code, tier);
        medalXpBonus += medalXpMap[tier];
      }
      totalXpAdded += medalXpBonus;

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
         VALUES (?, ?, ?, ?, 1, 3, ?, ?)
         ON CONFLICT (user_id, activity_date) DO UPDATE SET
           xp_earned = daily_activity.xp_earned + excluded.xp_earned,
           lessons_completed = daily_activity.lessons_completed + 1,
           exercises_completed = daily_activity.exercises_completed + 3,
           minutes_spent = daily_activity.minutes_spent + excluded.minutes_spent,
           daily_goal_met = CASE WHEN (daily_activity.minutes_spent + excluded.minutes_spent) >= ? THEN 1 ELSE daily_activity.daily_goal_met END`
      ).run(
        crypto.randomUUID(),
        user.id,
        today,
        totalXpAdded,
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

      if (newlyEarnedMedals.length > 0) {
        db.prepare(
          `INSERT INTO notifications (id, user_id, kind, title, body) VALUES (?, ?, 'achievement', ?, ?)`
        ).run(
          crypto.randomUUID(),
          user.id,
          `World Map Medal: ${track.countryNameEn}`,
          `Earned ${newlyEarnedMedals.map((m) => m.toUpperCase()).join(", ")} medal in ${track.cityHub}!`
        );
      }

      unlockedAchievements = evaluateAndGrantAchievements(
        db,
        user.id,
        parsed.data.accuracyPct
      );
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    const updatedProfile = db
      .prepare(`SELECT * FROM profiles WHERE id = ?`)
      .get(user.id) as Record<string, unknown>;
    const updatedProgress = db
      .prepare(
        `SELECT country_code, module_id, module_type, difficulty, score, max_score, accuracy_pct, attempts, completed_at, updated_at
         FROM world_map_progress
         WHERE user_id = ? AND country_code = ?`
      )
      .all(user.id, track.code) as unknown as WorldModuleProgressRow[];
    const updatedMedals = db
      .prepare(`SELECT medal_tier FROM world_map_medals WHERE user_id = ? AND country_code = ?`)
      .all(user.id, track.code) as Array<{ medal_tier: WorldMedalTier }>;

    return NextResponse.json({
      ok: true,
      earnedXp: totalXpAdded,
      moduleXpAward,
      isRepeat,
      newlyEarnedMedals,
      newlyCompletedMissions,
      unlockedAchievements,
      medals: updatedMedals.map((m) => m.medal_tier),
      progress: updatedProgress,
      user: mapSqliteProfile(updatedProfile),
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to save World Map progress." }, { status: 500 });
  }
}
