import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";

export const dynamic = "force-dynamic";

const createSchema = z.discriminatedUnion("entity", [
  z.object({
    entity: z.literal("category"),
    nameTh: z.string().trim().min(1).max(80),
    nameEn: z.string().trim().min(1).max(80),
    descriptionTh: z.string().trim().max(240).optional().default(""),
    emoji: z.string().trim().min(1).max(8).optional().default("🎧"),
    themeColor: z.enum(["blue", "violet", "mint", "amber", "pink"]).optional().default("blue"),
  }),
  z.object({
    entity: z.literal("word"),
    categoryId: z.string().trim().min(1),
    languageCode: z.enum(["en", "ja", "ko", "zh", "fr", "es", "de", "th"]),
    levelCode: z.enum(["A1", "A2", "B1", "B2", "C1"]).optional().default("A1"),
    term: z.string().trim().min(1).max(120),
    thaiReading: z.string().trim().min(1).max(160),
    meaningTh: z.string().trim().min(1).max(180),
    meaningEn: z.string().trim().max(180).optional().default(""),
    visualEmoji: z.string().trim().min(1).max(8).optional().default("✨"),
    imageUrl: z.string().trim().max(500).optional().nullable(),
    exampleSentence: z.string().trim().max(300).optional().default(""),
    exampleMeaningTh: z.string().trim().max(300).optional().default(""),
  }),
]);

const patchSchema = z.discriminatedUnion("entity", [
  z.object({
    entity: z.literal("category"),
    id: z.string().min(1),
    nameTh: z.string().trim().min(1).max(80).optional(),
    nameEn: z.string().trim().min(1).max(80).optional(),
    descriptionTh: z.string().trim().max(240).optional(),
    emoji: z.string().trim().min(1).max(8).optional(),
    themeColor: z.enum(["blue", "violet", "mint", "amber", "pink"]).optional(),
  }),
  z.object({
    entity: z.literal("word"),
    id: z.string().min(1),
    categoryId: z.string().trim().min(1).optional(),
    levelCode: z.enum(["A1", "A2", "B1", "B2", "C1"]).optional(),
    term: z.string().trim().min(1).max(120).optional(),
    thaiReading: z.string().trim().min(1).max(160).optional(),
    meaningTh: z.string().trim().min(1).max(180).optional(),
    meaningEn: z.string().trim().max(180).optional(),
    visualEmoji: z.string().trim().min(1).max(8).optional(),
    imageUrl: z.string().trim().max(500).optional().nullable(),
    exampleSentence: z.string().trim().max(300).optional(),
    exampleMeaningTh: z.string().trim().max(300).optional(),
  }),
]);

function makeSlug(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return base || `cat-${crypto.randomBytes(3).toString("hex")}`;
}

export async function GET(req: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const langCode = (searchParams.get("lang") || "").trim().toLowerCase();
    const categoryId = (searchParams.get("categoryId") || "").trim();
    const q = (searchParams.get("q") || "").trim().toLowerCase();
    const pageRaw = Number.parseInt(searchParams.get("page") || "1", 10);
    const limitRaw = Number.parseInt(searchParams.get("limit") || "100", 10);
    const page = Number.isFinite(pageRaw) && pageRaw > 0 ? pageRaw : 1;
    const limit = Number.isFinite(limitRaw) && limitRaw > 0 ? Math.min(limitRaw, 200) : 100;
    const db = getDb();

    const categories = db
      .prepare(
        `SELECT c.*,
                (SELECT COUNT(*) FROM listening_studio_words w WHERE w.category_id = c.id) as word_count
         FROM listening_studio_categories c
         ORDER BY c.sort_order ASC, c.created_at ASC`
      )
      .all();

    const clauses: string[] = [];
    const params: Array<string | number> = [];
    if (langCode && langCode !== "all") {
      clauses.push(`w.language_code = ?`);
      params.push(langCode);
    }
    if (categoryId && categoryId !== "all") {
      clauses.push(`w.category_id = ?`);
      params.push(categoryId);
    }
    if (q) {
      const pattern = `%${q}%`;
      clauses.push(
        `(LOWER(w.term) LIKE ? OR LOWER(w.thai_reading) LIKE ? OR LOWER(w.meaning_th) LIKE ? OR LOWER(w.meaning_en) LIKE ?)`
      );
      params.push(pattern, pattern, pattern, pattern);
    }
    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";

    const totalWords = (
      db
        .prepare(`SELECT COUNT(*) as c FROM listening_studio_words w ${whereSql}`)
        .get(...params) as { c: number }
    ).c;

    const totalPages = Math.max(1, Math.ceil(totalWords / limit));
    const safePage = Math.min(page, totalPages);
    const offset = (safePage - 1) * limit;

    const words = db
      .prepare(
        `SELECT w.*, c.name_th as category_name_th, c.name_en as category_name_en, c.emoji as category_emoji
         FROM listening_studio_words w
         JOIN listening_studio_categories c ON c.id = w.category_id
         ${whereSql}
         ORDER BY c.sort_order ASC, w.created_at DESC
         LIMIT ? OFFSET ?`
      )
      .all(...params, limit, offset);

    return NextResponse.json({ categories, words, totalWords, page: safePage, totalPages });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to load Studio admin data." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const body = await req.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid payload." },
        { status: 400 }
      );
    }

    const db = getDb();
    const d = parsed.data;

    if (d.entity === "category") {
      const slugBase = makeSlug(d.nameEn);
      const exists = db
        .prepare(`SELECT id FROM listening_studio_categories WHERE slug = ?`)
        .get(slugBase);
      const slug = exists ? `${slugBase}-${crypto.randomBytes(2).toString("hex")}` : slugBase;
      const id = `ls-cat-${slug}`;
      const maxOrder = (
        db.prepare(`SELECT COALESCE(MAX(sort_order), 0) as m FROM listening_studio_categories`).get() as {
          m: number;
        }
      ).m;

      db.prepare(
        `INSERT INTO listening_studio_categories (id, slug, name_th, name_en, description_th, emoji, theme_color, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(id, slug, d.nameTh, d.nameEn, d.descriptionTh, d.emoji, d.themeColor, maxOrder + 1);

      return NextResponse.json({ ok: true, id, slug }, { status: 201 });
    }

    // Validate category exists
    const cat = db
      .prepare(`SELECT id FROM listening_studio_categories WHERE id = ?`)
      .get(d.categoryId);
    if (!cat) {
      return NextResponse.json({ error: "Selected category does not exist." }, { status: 400 });
    }

    const id = `ls-w-${crypto.randomUUID().slice(0, 12)}`;
    const cleanImage =
      d.imageUrl && /^https?:\/\//i.test(d.imageUrl) ? d.imageUrl : null;

    db.prepare(
      `INSERT INTO listening_studio_words (id, category_id, language_code, level_code, term, thai_reading, meaning_th, meaning_en, visual_emoji, image_url, example_sentence, example_meaning_th)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      d.categoryId,
      d.languageCode,
      d.levelCode,
      d.term,
      d.thaiReading,
      d.meaningTh,
      d.meaningEn,
      d.visualEmoji,
      cleanImage,
      d.exampleSentence,
      d.exampleMeaningTh
    );

    return NextResponse.json({ ok: true, id }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to create Studio item." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    await requireAdmin();
    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload." },
        { status: 400 }
      );
    }

    const db = getDb();
    const d = parsed.data;

    if (d.entity === "category") {
      db.prepare(
        `UPDATE listening_studio_categories
         SET name_th = COALESCE(?, name_th),
             name_en = COALESCE(?, name_en),
             description_th = COALESCE(?, description_th),
             emoji = COALESCE(?, emoji),
             theme_color = COALESCE(?, theme_color)
         WHERE id = ?`
      ).run(
        d.nameTh ?? null,
        d.nameEn ?? null,
        d.descriptionTh ?? null,
        d.emoji ?? null,
        d.themeColor ?? null,
        d.id
      );
    } else {
      const cleanImage =
        d.imageUrl === undefined
          ? undefined
          : d.imageUrl && /^https?:\/\//i.test(d.imageUrl)
          ? d.imageUrl
          : null;

      db.prepare(
        `UPDATE listening_studio_words
         SET category_id = COALESCE(?, category_id),
             level_code = COALESCE(?, level_code),
             term = COALESCE(?, term),
             thai_reading = COALESCE(?, thai_reading),
             meaning_th = COALESCE(?, meaning_th),
             meaning_en = COALESCE(?, meaning_en),
             visual_emoji = COALESCE(?, visual_emoji),
             image_url = CASE WHEN ? = 1 THEN ? ELSE image_url END,
             example_sentence = COALESCE(?, example_sentence),
             example_meaning_th = COALESCE(?, example_meaning_th)
         WHERE id = ?`
      ).run(
        d.categoryId ?? null,
        d.levelCode ?? null,
        d.term ?? null,
        d.thaiReading ?? null,
        d.meaningTh ?? null,
        d.meaningEn ?? null,
        d.visualEmoji ?? null,
        cleanImage === undefined ? 0 : 1,
        cleanImage ?? null,
        d.exampleSentence ?? null,
        d.exampleMeaningTh ?? null,
        d.id
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to update Studio item." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const entity = (searchParams.get("entity") || "").trim();
    const id = (searchParams.get("id") || "").trim();

    if (!id || !["category", "word"].includes(entity)) {
      return NextResponse.json({ error: "Invalid delete entity or id." }, { status: 400 });
    }

    const db = getDb();
    if (entity === "category") {
      db.prepare(`DELETE FROM listening_studio_categories WHERE id = ?`).run(id);
    } else {
      db.prepare(`DELETE FROM listening_studio_words WHERE id = ?`).run(id);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to delete Studio item." }, { status: 500 });
  }
}
