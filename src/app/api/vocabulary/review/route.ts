import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { mapSqliteProfile, requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";
import { calculateNextSm2Review, evaluateAndGrantAchievements } from "@/lib/gamification/srs";

const reviewSchema = z.object({
  vocabularyId: z.string().min(1),
  quality: z.number().int().min(0).max(5),
});

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid review submission." }, { status: 400 });
    }

    const db = getDb();
    const vocab = db.prepare(`SELECT id FROM vocabulary WHERE id = ?`).get(parsed.data.vocabularyId);
    if (!vocab) {
      return NextResponse.json({ error: "Vocabulary item not found." }, { status: 404 });
    }

    const existing = db
      .prepare(`SELECT * FROM user_vocabulary WHERE user_id = ? AND vocabulary_id = ?`)
      .get(user.id, parsed.data.vocabularyId) as
      | {
          repetitions: number;
          interval_days: number;
          ease_factor: number;
          correct_count: number;
          incorrect_count: number;
        }
      | undefined;

    const sm2 = calculateNextSm2Review({
      quality: parsed.data.quality,
      repetitions: existing?.repetitions ?? 0,
      intervalDays: existing?.interval_days ?? 0,
      easeFactor: existing?.ease_factor ?? 2.5,
    });

    const isSuccess = parsed.data.quality >= 3;
    const xpGain = isSuccess ? 8 : 3;
    const today = new Date().toISOString().slice(0, 10);

    db.exec("BEGIN TRANSACTION");
    try {
      db.prepare(
        `INSERT INTO user_vocabulary (id, user_id, vocabulary_id, mastery_level, ease_factor, interval_days, repetitions, next_review_at, last_reviewed_at, correct_count, incorrect_count)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), ?, ?)
         ON CONFLICT (user_id, vocabulary_id) DO UPDATE SET
           mastery_level = excluded.mastery_level,
           ease_factor = excluded.ease_factor,
           interval_days = excluded.interval_days,
           repetitions = excluded.repetitions,
           next_review_at = excluded.next_review_at,
           last_reviewed_at = datetime('now'),
           correct_count = user_vocabulary.correct_count + excluded.correct_count,
           incorrect_count = user_vocabulary.incorrect_count + excluded.incorrect_count`
      ).run(
        crypto.randomUUID(),
        user.id,
        parsed.data.vocabularyId,
        sm2.masteryLevel,
        sm2.easeFactor,
        sm2.intervalDays,
        sm2.repetitions,
        sm2.nextReviewAt,
        isSuccess ? 1 : 0,
        isSuccess ? 0 : 1
      );

      db.prepare(
        `UPDATE profiles SET total_xp = total_xp + ?, weekly_xp = weekly_xp + ?, last_activity_date = ? WHERE id = ?`
      ).run(xpGain, xpGain, today, user.id);

      db.prepare(
        `INSERT INTO daily_activity (id, user_id, activity_date, xp_earned, exercises_completed, minutes_spent)
         VALUES (?, ?, ?, ?, 1, 2)
         ON CONFLICT (user_id, activity_date) DO UPDATE SET
           xp_earned = daily_activity.xp_earned + excluded.xp_earned,
           exercises_completed = daily_activity.exercises_completed + 1,
           minutes_spent = daily_activity.minutes_spent + 2`
      ).run(crypto.randomUUID(), user.id, today, xpGain);

      evaluateAndGrantAchievements(db, user.id, isSuccess ? 100 : 50);
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    const updatedProfile = db.prepare(`SELECT * FROM profiles WHERE id = ?`).get(user.id) as Record<string, unknown>;

    return NextResponse.json({
      ok: true,
      xpGain,
      user: mapSqliteProfile(updatedProfile),
      ...sm2,
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to record review." }, { status: 500 });
  }
}
