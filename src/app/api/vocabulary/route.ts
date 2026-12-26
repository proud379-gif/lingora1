import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(req.url);
    const languageCode = searchParams.get("language");

    const db = getDb();
    let targetLangId = user.active_language_id || "lang-en";
    if (languageCode) {
      const lang = db
        .prepare(`SELECT id FROM languages WHERE code = ? OR id = ?`)
        .get(languageCode, languageCode) as { id: string } | undefined;
      if (lang) targetLangId = lang.id;
    }

    const items = db
      .prepare(
        `SELECT v.*, lg.speech_locale, lg.name as language_name,
                COALESCE(uv.mastery_level, 0) as mastery_level,
                COALESCE(uv.ease_factor, 2.5) as ease_factor,
                COALESCE(uv.interval_days, 0) as interval_days,
                COALESCE(uv.repetitions, 0) as repetitions,
                uv.next_review_at,
                uv.last_reviewed_at,
                COALESCE(uv.correct_count, 0) as correct_count,
                COALESCE(uv.incorrect_count, 0) as incorrect_count
         FROM vocabulary v
         JOIN languages lg ON lg.id = v.language_id
         LEFT JOIN user_vocabulary uv ON uv.vocabulary_id = v.id AND uv.user_id = ?
         WHERE v.language_id = ?
         ORDER BY v.level_code ASC, v.id ASC`
      )
      .all(user.id, targetLangId) as Array<{ next_review_at: string | null } & Record<string, unknown>>;

    const dueItems = items.filter((row) => {
      if (!row.next_review_at) return true;
      return new Date(row.next_review_at).getTime() <= Date.now();
    });

    return NextResponse.json({
      items,
      dueCount: dueItems.length,
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to load vocabulary." }, { status: 500 });
  }
}
