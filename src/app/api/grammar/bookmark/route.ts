import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";
import { getGrammarTopicById } from "@/lib/grammar/catalog";

export const dynamic = "force-dynamic";

const bookmarkSchema = z.object({
  topicId: z.string().trim().min(2).max(120),
});

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const parsed = bookmarkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid topicId." }, { status: 400 });
    }

    const topic = getGrammarTopicById(parsed.data.topicId);
    if (!topic) {
      return NextResponse.json({ error: "Grammar topic not found." }, { status: 404 });
    }

    const db = getDb();
    const existing = db
      .prepare(`SELECT topic_id FROM grammar_bookmarks WHERE user_id = ? AND topic_id = ?`)
      .get(user.id, topic.id);

    let bookmarked = false;
    if (existing) {
      db.prepare(`DELETE FROM grammar_bookmarks WHERE user_id = ? AND topic_id = ?`).run(
        user.id,
        topic.id
      );
      bookmarked = false;
    } else {
      db.prepare(
        `INSERT INTO grammar_bookmarks (user_id, topic_id, language_code) VALUES (?, ?, ?)`
      ).run(user.id, topic.id, topic.languageCode);
      bookmarked = true;
    }

    return NextResponse.json({ ok: true, topicId: topic.id, bookmarked });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to update bookmark." }, { status: 500 });
  }
}
