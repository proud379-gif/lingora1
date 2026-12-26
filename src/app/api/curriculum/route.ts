import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    const { searchParams } = new URL(req.url);
    const languageCode = searchParams.get("language");
    const levelCode = searchParams.get("level");
    const category = searchParams.get("category");

    const db = getDb();
    const languages = db
      .prepare(`SELECT * FROM languages WHERE is_active = 1 ORDER BY sort_order ASC`)
      .all() as Array<{ id: string; code: string; name: string; native_name: string }>;

    const levels = db.prepare(`SELECT * FROM levels ORDER BY sort_order ASC`).all();

    let targetLangId = user?.active_language_id || languages[0]?.id;
    if (languageCode) {
      const matched = languages.find((l) => l.code === languageCode || l.id === languageCode);
      if (matched) targetLangId = matched.id;
    }

    const courses = db
      .prepare(
        `SELECT c.*, lv.code as level_code, lv.name as level_name
         FROM courses c
         JOIN levels lv ON lv.id = c.level_id
         WHERE c.language_id = ? AND c.is_published = 1
         ORDER BY c.sort_order ASC`
      )
      .all(targetLangId);

    const conditions = [`l.language_id = ?`, `l.is_published = 1`];
    const params: Array<string> = [targetLangId];
    if (levelCode && levelCode !== "ALL") {
      conditions.push(`l.level_code = ?`);
      params.push(levelCode);
    }
    if (category && category !== "ALL") {
      conditions.push(`l.category = ?`);
      params.push(category);
    }

    const lessons = db
      .prepare(
        `SELECT l.*, c.title as course_title
         FROM lessons l
         JOIN courses c ON c.id = l.course_id
         WHERE ${conditions.join(" AND ")}
         ORDER BY l.sort_order ASC`
      )
      .all(...params) as Array<Record<string, unknown>>;

    const progressMap = new Map<string, { status: string; score: number; accuracy_pct: number }>();
    if (user) {
      const progressRows = db
        .prepare(`SELECT lesson_id, status, score, accuracy_pct FROM user_progress WHERE user_id = ?`)
        .all(user.id) as Array<{ lesson_id: string; status: string; score: number; accuracy_pct: number }>;
      for (const p of progressRows) {
        progressMap.set(p.lesson_id, p);
      }
    }

    const enrichedLessons = lessons.map((l) => {
      const p = progressMap.get(String(l.id));
      const lockedByTier = Boolean(l.is_premium) && user?.subscription_tier !== "pro" && user?.role !== "admin";
      return {
        ...l,
        is_premium: Boolean(l.is_premium),
        is_published: Boolean(l.is_published),
        locked: lockedByTier,
        progress_status: p?.status ?? "not_started",
        last_score: p?.score ?? 0,
        accuracy_pct: p?.accuracy_pct ?? 0,
      };
    });

    return NextResponse.json({
      languages,
      levels,
      activeLanguageId: targetLangId,
      courses,
      lessons: enrichedLessons,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load curriculum." },
      { status: 500 }
    );
  }
}
