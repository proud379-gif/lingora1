import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";
import { computeDailyMissions } from "@/lib/gamification/srs";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();
    const db = getDb();

    const activeLanguage =
      (user.active_language_id
        ? db.prepare(`SELECT * FROM languages WHERE id = ?`).get(user.active_language_id)
        : null) || db.prepare(`SELECT * FROM languages WHERE is_active = 1 ORDER BY sort_order LIMIT 1`).get();

    const activeLangId = (activeLanguage as { id?: string } | undefined)?.id ?? "lang-en";

    const lessons = db
      .prepare(
        `SELECT l.*, COALESCE(p.status, 'not_started') as progress_status, p.accuracy_pct, p.completed_at
         FROM lessons l
         LEFT JOIN user_progress p ON p.lesson_id = l.id AND p.user_id = ?
         WHERE l.language_id = ? AND l.is_published = 1
         ORDER BY l.sort_order ASC`
      )
      .all(user.id, activeLangId) as Array<Record<string, unknown>>;

    const continueLesson =
      lessons.find((l) => l.progress_status === "in_progress") ||
      lessons.find((l) => l.progress_status === "not_started") ||
      lessons[0] ||
      null;

    const recommendedLessons = lessons
      .filter((l) => l.progress_status !== "completed")
      .slice(0, 3);

    const today = new Date().toISOString().slice(0, 10);
    const todayActivity = db
      .prepare(`SELECT * FROM daily_activity WHERE user_id = ? AND activity_date = ?`)
      .get(user.id, today) as
      | { xp_earned: number; lessons_completed: number; exercises_completed: number; minutes_spent: number }
      | undefined;

    // 7-day rolling statistics
    const weeklyStats: Array<{ date: string; label: string; xp: number; minutes: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const iso = d.toISOString().slice(0, 10);
      const row = db
        .prepare(`SELECT xp_earned, minutes_spent FROM daily_activity WHERE user_id = ? AND activity_date = ?`)
        .get(user.id, iso) as { xp_earned: number; minutes_spent: number } | undefined;
      weeklyStats.push({
        date: iso,
        label: d.toLocaleDateString("en-US", { weekday: "short" }),
        xp: row?.xp_earned ?? 0,
        minutes: row?.minutes_spent ?? 0,
      });
    }

    const recentActivities = db
      .prepare(
        `SELECT p.lesson_id, l.title, l.category, l.level_code, p.score, p.accuracy_pct, p.updated_at, p.status, lg.name as language_name
         FROM user_progress p
         JOIN lessons l ON l.id = p.lesson_id
         JOIN languages lg ON lg.id = l.language_id
         WHERE p.user_id = ?
         ORDER BY p.updated_at DESC
         LIMIT 5`
      )
      .all(user.id);

    const dueVocabularyCount = (
      db
        .prepare(
          `SELECT COUNT(*) as cnt
           FROM vocabulary v
           LEFT JOIN user_vocabulary uv ON uv.vocabulary_id = v.id AND uv.user_id = ?
           WHERE v.language_id = ? AND (uv.id IS NULL OR uv.next_review_at <= datetime('now'))`
        )
        .get(user.id, activeLangId) as { cnt: number }
    ).cnt;

    const notifications = db
      .prepare(`SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 6`)
      .all(user.id);

    const missions = computeDailyMissions({
      todayXp: todayActivity?.xp_earned ?? 0,
      todayLessons: todayActivity?.lessons_completed ?? 0,
      todayExercises: todayActivity?.exercises_completed ?? 0,
      dailyGoalMinutes: user.daily_goal_minutes,
      todayMinutes: todayActivity?.minutes_spent ?? 0,
    });

    const completedCount = lessons.filter((l) => l.progress_status === "completed").length;

    return NextResponse.json(
      {
        user,
        activeLanguage,
        continueLesson,
        recommendedLessons,
        curriculumSummary: {
          totalLessons: lessons.length,
          completedLessons: completedCount,
        },
        todayStats: {
          xp: todayActivity?.xp_earned ?? 0,
          minutes: todayActivity?.minutes_spent ?? 0,
          lessonsCompleted: todayActivity?.lessons_completed ?? 0,
          goalMinutes: user.daily_goal_minutes,
        },
        weeklyStats,
        recentActivities,
        dueVocabularyCount,
        missions,
        notifications,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to load dashboard." }, { status: 500 });
  }
}
