import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";

const createSchema = z.discriminatedUnion("entity", [
  z.object({
    entity: z.literal("language"),
    code: z.string().trim().min(2).max(8).toLowerCase(),
    name: z.string().trim().min(2).max(50),
    nativeName: z.string().trim().min(1).max(50),
    scriptName: z.string().trim().min(2).max(40),
    speechLocale: z.string().trim().min(2).max(15),
  }),
  z.object({
    entity: z.literal("lesson"),
    languageId: z.string().min(1),
    levelCode: z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]),
    category: z.enum(["vocabulary", "grammar", "listening", "speaking", "reading", "writing"]),
    title: z.string().trim().min(3).max(120),
    summary: z.string().trim().min(5).max(500),
    grammarNotes: z.string().trim().max(2000).optional().default(""),
    xpReward: z.number().int().min(10).max(250).default(50),
    estimatedMinutes: z.number().int().min(3).max(60).default(10),
    isPremium: z.boolean().default(false),
  }),
  z.object({
    entity: z.literal("vocabulary"),
    languageId: z.string().min(1),
    lessonId: z.string().optional().nullable(),
    levelCode: z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]),
    term: z.string().trim().min(1).max(120),
    phonetic: z.string().trim().max(120).optional().default(""),
    translation: z.string().trim().min(1).max(200),
    partOfSpeech: z.string().trim().min(1).max(40).default("phrase"),
    exampleSentence: z.string().trim().min(2).max(300),
    exampleTranslation: z.string().trim().min(2).max(300),
  }),
  z.object({
    entity: z.literal("quiz"),
    lessonId: z.string().min(1),
    title: z.string().trim().min(3).max(120),
    exerciseType: z.enum([
      "multiple_choice",
      "fill_blank",
      "true_false",
      "translation",
      "reading_comprehension",
      "quick_quiz",
    ]),
    prompt: z.string().trim().min(3).max(400),
    correctAnswer: z.string().trim().min(1).max(200),
    distractor1: z.string().trim().max(200).optional().default(""),
    distractor2: z.string().trim().max(200).optional().default(""),
    explanation: z.string().trim().min(3).max(500),
  }),
]);

const patchSchema = z.discriminatedUnion("entity", [
  z.object({
    entity: z.literal("language"),
    id: z.string().min(1),
    isActive: z.boolean(),
  }),
  z.object({
    entity: z.literal("lesson"),
    id: z.string().min(1),
    title: z.string().trim().min(2).max(120).optional(),
    summary: z.string().trim().min(3).max(500).optional(),
    levelCode: z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]).optional(),
    category: z.enum(["vocabulary", "grammar", "listening", "speaking", "reading", "writing"]).optional(),
    xpReward: z.number().int().min(10).max(250).optional(),
    isPublished: z.boolean().optional(),
    isPremium: z.boolean().optional(),
  }),
  z.object({
    entity: z.literal("vocabulary"),
    id: z.string().min(1),
    levelCode: z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]).optional(),
    term: z.string().trim().min(1).max(120).optional(),
    phonetic: z.string().trim().max(120).optional(),
    translation: z.string().trim().min(1).max(200).optional(),
    exampleSentence: z.string().trim().min(1).max(300).optional(),
    exampleTranslation: z.string().trim().min(1).max(300).optional(),
  }),
  z.object({
    entity: z.literal("level"),
    id: z.string().min(1),
    name: z.string().trim().min(2).max(60),
    description: z.string().trim().min(5).max(300),
  }),
]);

export async function GET() {
  try {
    await requireAdmin();
    const db = getDb();

    const languages = db.prepare(`SELECT * FROM languages ORDER BY sort_order ASC`).all();
    const levels = db.prepare(`SELECT * FROM levels ORDER BY sort_order ASC`).all();
    const lessons = db
      .prepare(
        `SELECT l.*, lg.name as language_name
         FROM lessons l
         JOIN languages lg ON lg.id = l.language_id
         ORDER BY lg.sort_order ASC, l.sort_order ASC`
      )
      .all();
    const vocabulary = db
      .prepare(
        `SELECT v.*, lg.name as language_name
         FROM vocabulary v
         JOIN languages lg ON lg.id = v.language_id
         ORDER BY v.created_at DESC
         LIMIT 120`
      )
      .all();
    const exercises = db
      .prepare(
        `SELECT e.id, e.lesson_id, e.title, e.exercise_type, l.title as lesson_title, lg.name as language_name
         FROM exercises e
         JOIN lessons l ON l.id = e.lesson_id
         JOIN languages lg ON lg.id = l.language_id
         ORDER BY e.created_at DESC
         LIMIT 120`
      )
      .all();

    return NextResponse.json({ languages, levels, lessons, vocabulary, exercises });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to load curriculum data." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const body = await req.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }

    const db = getDb();
    const data = parsed.data;

    if (data.entity === "language") {
      const id = `lang-${data.code}`;
      const maxOrder = (db.prepare(`SELECT COALESCE(MAX(sort_order), 0) as m FROM languages`).get() as { m: number }).m;
      db.prepare(
        `INSERT INTO languages (id, code, name, native_name, script_name, speech_locale, is_active, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, 1, ?)`
      ).run(id, data.code, data.name, data.nativeName, data.scriptName, data.speechLocale, maxOrder + 1);
      return NextResponse.json({ ok: true, id }, { status: 201 });
    }

    if (data.entity === "lesson") {
      const level = db.prepare(`SELECT id FROM levels WHERE code = ?`).get(data.levelCode) as { id: string } | undefined;
      if (!level) return NextResponse.json({ error: "Invalid CEFR level." }, { status: 400 });

      let course = db
        .prepare(`SELECT id FROM courses WHERE language_id = ? AND level_id = ?`)
        .get(data.languageId, level.id) as { id: string } | undefined;

      if (!course) {
        const courseId = crypto.randomUUID();
        db.prepare(
          `INSERT INTO courses (id, language_id, level_id, title, subtitle, description, is_premium, is_published, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?, 1, 1)`
        ).run(
          courseId,
          data.languageId,
          level.id,
          `Course ${data.levelCode}`,
          `CEFR ${data.levelCode} Track`,
          `Structured curriculum track.`,
          data.isPremium ? 1 : 0
        );
        course = { id: courseId };
      }

      const lessonId = crypto.randomUUID();
      const maxSort = (
        db.prepare(`SELECT COALESCE(MAX(sort_order), 0) as m FROM lessons WHERE language_id = ?`).get(data.languageId) as { m: number }
      ).m;

      db.prepare(
        `INSERT INTO lessons (id, course_id, language_id, level_code, category, title, summary, grammar_notes, xp_reward, estimated_minutes, is_premium, is_published, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
      ).run(
        lessonId,
        course.id,
        data.languageId,
        data.levelCode,
        data.category,
        data.title,
        data.summary,
        data.grammarNotes,
        data.xpReward,
        data.estimatedMinutes,
        data.isPremium ? 1 : 0,
        maxSort + 1
      );
      return NextResponse.json({ ok: true, id: lessonId }, { status: 201 });
    }

    if (data.entity === "vocabulary") {
      const vocabId = crypto.randomUUID();
      db.prepare(
        `INSERT INTO vocabulary (id, language_id, lesson_id, level_code, term, phonetic, translation, part_of_speech, example_sentence, example_translation)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        vocabId,
        data.languageId,
        data.lessonId ?? null,
        data.levelCode,
        data.term,
        data.phonetic,
        data.translation,
        data.partOfSpeech,
        data.exampleSentence,
        data.exampleTranslation
      );
      return NextResponse.json({ ok: true, id: vocabId }, { status: 201 });
    }

    // quiz
    const exId = crypto.randomUUID();
    const qId = crypto.randomUUID();
    db.exec("BEGIN TRANSACTION");
    try {
      db.prepare(
        `INSERT INTO exercises (id, lesson_id, title, exercise_type, instructions, sort_order)
         VALUES (?, ?, ?, ?, 'Select or write the accurate answer.', 99)`
      ).run(exId, data.lessonId, data.title, data.exerciseType);

      db.prepare(
        `INSERT INTO questions (id, exercise_id, prompt, target_text, explanation, points, sort_order)
         VALUES (?, ?, ?, ?, ?, 20, 1)`
      ).run(qId, exId, data.prompt, data.correctAnswer, data.explanation);

      db.prepare(
        `INSERT INTO answers (id, question_id, label, value, is_correct, sort_order)
         VALUES (?, ?, ?, ?, 1, 1)`
      ).run(crypto.randomUUID(), qId, data.correctAnswer, data.correctAnswer);

      if (data.distractor1) {
        db.prepare(
          `INSERT INTO answers (id, question_id, label, value, is_correct, sort_order)
           VALUES (?, ?, ?, ?, 0, 2)`
        ).run(crypto.randomUUID(), qId, data.distractor1, data.distractor1);
      }
      if (data.distractor2) {
        db.prepare(
          `INSERT INTO answers (id, question_id, label, value, is_correct, sort_order)
           VALUES (?, ?, ?, ?, 0, 3)`
        ).run(crypto.randomUUID(), qId, data.distractor2, data.distractor2);
      }
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    return NextResponse.json({ ok: true, id: exId }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to create curriculum item." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    await requireAdmin();
    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }

    const db = getDb();
    const d = parsed.data;

    if (d.entity === "language") {
      db.prepare(`UPDATE languages SET is_active = ? WHERE id = ?`).run(d.isActive ? 1 : 0, d.id);
    } else if (d.entity === "lesson") {
      db.prepare(
        `UPDATE lessons
         SET title = COALESCE(?, title),
             summary = COALESCE(?, summary),
             level_code = COALESCE(?, level_code),
             category = COALESCE(?, category),
             xp_reward = COALESCE(?, xp_reward),
             is_published = COALESCE(?, is_published),
             is_premium = COALESCE(?, is_premium),
             updated_at = datetime('now')
         WHERE id = ?`
      ).run(
        d.title ?? null,
        d.summary ?? null,
        d.levelCode ?? null,
        d.category ?? null,
        d.xpReward ?? null,
        d.isPublished === undefined ? null : d.isPublished ? 1 : 0,
        d.isPremium === undefined ? null : d.isPremium ? 1 : 0,
        d.id
      );
    } else if (d.entity === "vocabulary") {
      db.prepare(
        `UPDATE vocabulary
         SET level_code = COALESCE(?, level_code),
             term = COALESCE(?, term),
             phonetic = COALESCE(?, phonetic),
             translation = COALESCE(?, translation),
             example_sentence = COALESCE(?, example_sentence),
             example_translation = COALESCE(?, example_translation)
         WHERE id = ?`
      ).run(
        d.levelCode ?? null,
        d.term ?? null,
        d.phonetic ?? null,
        d.translation ?? null,
        d.exampleSentence ?? null,
        d.exampleTranslation ?? null,
        d.id
      );
    } else if (d.entity === "level") {
      db.prepare(`UPDATE levels SET name = ?, description = ? WHERE id = ?`).run(d.name, d.description, d.id);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to update curriculum item." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const entity = (searchParams.get("entity") || "").trim();
    const id = (searchParams.get("id") || "").trim();

    if (!id || !["lesson", "vocabulary", "quiz"].includes(entity)) {
      return NextResponse.json({ error: "Invalid delete entity or id." }, { status: 400 });
    }

    const db = getDb();
    if (entity === "lesson") {
      db.prepare(`DELETE FROM lessons WHERE id = ?`).run(id);
    } else if (entity === "vocabulary") {
      db.prepare(`DELETE FROM vocabulary WHERE id = ?`).run(id);
    } else if (entity === "quiz") {
      db.prepare(`DELETE FROM exercises WHERE id = ?`).run(id);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to delete curriculum item." }, { status: 500 });
  }
}
