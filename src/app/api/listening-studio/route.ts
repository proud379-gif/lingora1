import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";
import { getStudioLanguage, STUDIO_LANGUAGES, STUDIO_LEVELS } from "@/lib/listening-studio/types";

export const dynamic = "force-dynamic";

const VALID_LEVELS = new Set(["A1", "A2", "B1", "B2", "C1"]);

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    const { searchParams } = new URL(req.url);
    const langCode = getStudioLanguage(searchParams.get("lang") || "en").code;
    const categoryFilter = (searchParams.get("category") || "all").trim();
    const levelParam = (searchParams.get("level") || "all").trim().toUpperCase();
    const levelFilter = VALID_LEVELS.has(levelParam) ? levelParam : "all";
    const query = (searchParams.get("q") || "").trim().toLowerCase();
    const pageRaw = Number.parseInt(searchParams.get("page") || "1", 10);
    const limitRaw = Number.parseInt(searchParams.get("limit") || "36", 10);
    const page = Number.isFinite(pageRaw) && pageRaw > 0 ? pageRaw : 1;
    const limit = Number.isFinite(limitRaw) && limitRaw > 0 ? Math.min(limitRaw, 120) : 36;
    const offset = (page - 1) * limit;

    const db = getDb();

    const categories = db
      .prepare(
        `SELECT c.id, c.slug, c.name_th, c.name_en, c.description_th, c.emoji, c.theme_color, c.sort_order,
                COUNT(CASE WHEN w.language_code = ? THEN 1 END) as word_count,
                COUNT(w.id) as total_all_langs
         FROM listening_studio_categories c
         LEFT JOIN listening_studio_words w
           ON w.category_id = c.id
         GROUP BY c.id
         ORDER BY c.sort_order ASC, c.created_at ASC`
      )
      .all(langCode);

    const allLangsTotalWords = (
      db.prepare(`SELECT COUNT(*) as c FROM listening_studio_words`).get() as { c: number }
    ).c;

    const langTotalWords = (
      db.prepare(`SELECT COUNT(*) as c FROM listening_studio_words WHERE language_code = ?`).get(langCode) as { c: number }
    ).c;

    // Level breakdown for current language + category + search (ignoring levelFilter itself)
    const baseWhere: string[] = [`w.language_code = ?`];
    const baseParams: Array<string> = [langCode];
    if (categoryFilter && categoryFilter !== "all") {
      baseWhere.push(`(w.category_id = ? OR c.slug = ?)`);
      baseParams.push(categoryFilter, categoryFilter);
    }
    if (query) {
      const pattern = `%${query}%`;
      baseWhere.push(
        `(LOWER(w.term) LIKE ? OR LOWER(w.thai_reading) LIKE ? OR LOWER(w.meaning_th) LIKE ? OR LOWER(w.meaning_en) LIKE ? OR LOWER(c.name_th) LIKE ? OR LOWER(c.name_en) LIKE ?)`
      );
      baseParams.push(pattern, pattern, pattern, pattern, pattern, pattern);
    }

    const levelRows = db
      .prepare(
        `SELECT w.level_code, COUNT(*) as cnt
         FROM listening_studio_words w
         JOIN listening_studio_categories c ON c.id = w.category_id
         WHERE ${baseWhere.join(" AND ")}
         GROUP BY w.level_code`
      )
      .all(...baseParams) as Array<{ level_code: string; cnt: number }>;

    const levelCounts: Record<string, number> = { A1: 0, A2: 0, B1: 0, B2: 0, C1: 0 };
    for (const r of levelRows) {
      if (r.level_code) levelCounts[r.level_code] = Number(r.cnt || 0);
    }

    const whereParts = [...baseWhere];
    const params: Array<string | number> = [...baseParams];
    if (levelFilter !== "all") {
      whereParts.push(`w.level_code = ?`);
      params.push(levelFilter);
    }
    const whereSql = whereParts.join(" AND ");

    const total = (
      db
        .prepare(
          `SELECT COUNT(*) as c
           FROM listening_studio_words w
           JOIN listening_studio_categories c ON c.id = w.category_id
           WHERE ${whereSql}`
        )
        .get(...params) as { c: number }
    ).c;

    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const safeOffset = (safePage - 1) * limit;

    const words = db
      .prepare(
        `SELECT w.id, w.category_id, w.language_code, w.level_code, w.term, w.thai_reading,
                w.meaning_th, w.meaning_en, w.visual_emoji, w.image_url,
                w.example_sentence, w.example_meaning_th,
                c.name_th as category_name_th, c.name_en as category_name_en,
                c.emoji as category_emoji, c.theme_color as category_theme_color
         FROM listening_studio_words w
         JOIN listening_studio_categories c ON c.id = w.category_id
         WHERE ${whereSql}
         ORDER BY c.sort_order ASC,
           CASE w.level_code
             WHEN 'A1' THEN 1
             WHEN 'A2' THEN 2
             WHEN 'B1' THEN 3
             WHEN 'B2' THEN 4
             WHEN 'C1' THEN 5
             ELSE 6
           END ASC,
           w.created_at ASC,
           w.id ASC
         LIMIT ? OFFSET ?`
      )
      .all(...params, limit, safeOffset);

    // unused variable guard removed cleanly via safeOffset
    void offset;

    return NextResponse.json({
      user,
      language: langCode,
      languages: STUDIO_LANGUAGES,
      levels: STUDIO_LEVELS,
      categories,
      words,
      total,
      page: safePage,
      limit,
      totalPages,
      langTotalWords,
      allLangsTotalWords,
      levelCounts,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load Vocabulary Listening Studio." },
      { status: 500 }
    );
  }
}
