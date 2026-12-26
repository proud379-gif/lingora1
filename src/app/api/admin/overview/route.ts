import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";

export async function GET() {
  try {
    await requireAdmin();
    const db = getDb();

    const usersCount = (db.prepare(`SELECT COUNT(*) as cnt FROM profiles`).get() as { cnt: number }).cnt;
    const activeProCount = (
      db.prepare(`SELECT COUNT(*) as cnt FROM profiles WHERE subscription_tier = 'pro'`).get() as { cnt: number }
    ).cnt;
    const lessonsCount = (db.prepare(`SELECT COUNT(*) as cnt FROM lessons`).get() as { cnt: number }).cnt;
    const vocabCount = (db.prepare(`SELECT COUNT(*) as cnt FROM vocabulary`).get() as { cnt: number }).cnt;
    const exercisesCount = (db.prepare(`SELECT COUNT(*) as cnt FROM exercises`).get() as { cnt: number }).cnt;
    const completionsCount = (
      db.prepare(`SELECT COUNT(*) as cnt FROM user_progress WHERE status = 'completed'`).get() as { cnt: number }
    ).cnt;
    const adventureStagesCompletedCount = (
      db.prepare(`SELECT COUNT(*) as cnt FROM user_adventure_progress`).get() as { cnt: number }
    ).cnt;
    const customizedTracksCount = (
      db.prepare(`SELECT COUNT(*) as cnt FROM adventure_curriculum`).get() as { cnt: number }
    ).cnt;
    const openReportsCount = (
      db.prepare(`SELECT COUNT(*) as cnt FROM moderation_reports WHERE status = 'open'`).get() as { cnt: number }
    ).cnt;

    const languageDistribution = db
      .prepare(
        `SELECT lg.name, lg.code, COUNT(p.id) as learners
         FROM languages lg
         LEFT JOIN profiles p ON p.active_language_id = lg.id
         GROUP BY lg.id
         ORDER BY learners DESC, lg.sort_order ASC`
      )
      .all();

    return NextResponse.json({
      stats: {
        usersCount,
        activeProCount,
        lessonsCount,
        vocabCount,
        exercisesCount,
        completionsCount,
        adventureStagesCompletedCount,
        customizedTracksCount,
        openReportsCount,
      },
      languageDistribution,
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to load admin overview." }, { status: 500 });
  }
}
