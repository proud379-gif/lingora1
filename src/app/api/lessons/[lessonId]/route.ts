import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";

export async function GET(
  _req: Request,
  context: { params: Promise<{ lessonId: string }> }
) {
  try {
    const user = await requireUser();
    const { lessonId } = await context.params;
    const db = getDb();

    const lesson = db
      .prepare(
        `SELECT l.*, lg.name as language_name, lg.native_name as language_native_name, lg.speech_locale
         FROM lessons l
         JOIN languages lg ON lg.id = l.language_id
         WHERE l.id = ? AND l.is_published = 1`
      )
      .get(lessonId) as Record<string, unknown> | undefined;

    if (!lesson) {
      return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
    }

    const isPremiumLocked =
      Boolean(lesson.is_premium) && user.subscription_tier !== "pro" && user.role !== "admin";
    if (isPremiumLocked) {
      return NextResponse.json(
        {
          error: "This advanced lesson requires a Lingora Pro subscription.",
          code: "PREMIUM_REQUIRED",
          lesson: {
            id: lesson.id,
            title: lesson.title,
            level_code: lesson.level_code,
            category: lesson.category,
            summary: lesson.summary,
          },
        },
        { status: 403 }
      );
    }

    const vocabulary = db
      .prepare(`SELECT * FROM vocabulary WHERE lesson_id = ? ORDER BY id ASC`)
      .all(lessonId);

    const exercises = db
      .prepare(`SELECT * FROM exercises WHERE lesson_id = ? ORDER BY sort_order ASC`)
      .all(lessonId) as Array<Record<string, unknown>>;

    const fullExercises = exercises.map((ex) => {
      const questions = db
        .prepare(`SELECT * FROM questions WHERE exercise_id = ? ORDER BY sort_order ASC`)
        .all(String(ex.id)) as Array<Record<string, unknown>>;

      const enrichedQuestions = questions.map((q) => {
        const answers = db
          .prepare(`SELECT id, question_id, label, value, match_pair, sort_order FROM answers WHERE question_id = ? ORDER BY sort_order ASC`)
          .all(String(q.id));
        return {
          ...q,
          answers,
        };
      });

      return {
        ...ex,
        questions: enrichedQuestions,
      };
    });

    const progress = db
      .prepare(`SELECT * FROM user_progress WHERE user_id = ? AND lesson_id = ?`)
      .get(user.id, lessonId);

    // Mark in_progress if not already completed
    if (!progress) {
      db.prepare(
        `INSERT INTO user_progress (id, user_id, lesson_id, status, attempts)
         VALUES (lower(hex(randomblob(16))), ?, ?, 'in_progress', 0)`
      ).run(user.id, lessonId);
    }

    return NextResponse.json({
      lesson: {
        ...lesson,
        is_premium: Boolean(lesson.is_premium),
      },
      vocabulary,
      exercises: fullExercises,
      progress: progress ?? { status: "in_progress", score: 0, accuracy_pct: 0 },
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to load lesson." }, { status: 500 });
  }
}
