import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";
import { evaluateExerciseAnswer } from "@/lib/gamification/srs";
import { consumeUserHearts, syncAndGetUserHearts } from "@/lib/gamification/hearts-db";
import type { ExerciseType } from "@/types/lingora";

export const dynamic = "force-dynamic";

const checkSchema = z.object({
  questionId: z.string().min(1),
  response: z.unknown(),
});

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const parsed = checkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid answer payload." }, { status: 400 });
    }

    const db = getDb();
    const currentHearts = syncAndGetUserHearts(db, user.id);
    if (currentHearts.hearts <= 0) {
      return NextResponse.json(
        {
          error: "หัวใจหมดแล้ว กรุณารอรับหัวใจคืนอัตโนมัติก่อนทำแบบฝึกหัดต่อ",
          code: "OUT_OF_HEARTS",
          heartsState: currentHearts,
        },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }

    const question = db
      .prepare(
        `SELECT q.*, e.exercise_type
         FROM questions q
         JOIN exercises e ON e.id = q.exercise_id
         WHERE q.id = ?`
      )
      .get(parsed.data.questionId) as
      | {
          id: string;
          target_text: string;
          hint: string;
          explanation: string;
          points: number;
          exercise_type: ExerciseType;
        }
      | undefined;

    if (!question) {
      return NextResponse.json({ error: "Question not found." }, { status: 404 });
    }

    const answers = db
      .prepare(`SELECT label, value, is_correct, match_pair FROM answers WHERE question_id = ?`)
      .all(question.id) as Array<{
      label: string;
      value: string;
      is_correct: number;
      match_pair: string | null;
    }>;

    const correctValues = answers.filter((a) => a.is_correct === 1).map((a) => a.value);
    const matchPairs = answers
      .filter((a) => a.match_pair)
      .map((a) => ({ left: a.label, right: String(a.match_pair) }));

    const result = evaluateExerciseAnswer({
      exerciseType: question.exercise_type,
      targetText: question.target_text,
      correctValues,
      matchPairs,
      userResponse: parsed.data.response,
    });

    const pointsEarned = result.isCorrect
      ? question.exercise_type === "pronunciation"
        ? Math.max(10, Math.round(question.points * Math.max(0.6, result.similarity)))
        : question.points
      : 0;

    let heartsState = currentHearts;
    let heartLost = false;

    if (result.isCorrect) {
      const today = new Date().toISOString().slice(0, 10);
      db.prepare(
        `INSERT INTO daily_activity (id, user_id, activity_date, xp_earned, lessons_completed, exercises_completed, minutes_spent, daily_goal_met)
         VALUES (?, ?, ?, 0, 0, 1, 0, 0)
         ON CONFLICT (user_id, activity_date) DO UPDATE SET
           exercises_completed = daily_activity.exercises_completed + 1`
      ).run(crypto.randomUUID(), user.id, today);
    } else {
      const updated = consumeUserHearts(db, user.id, 1);
      heartsState = updated.state;
      heartLost = updated.heartsLost > 0;
    }

    return NextResponse.json(
      {
        isCorrect: result.isCorrect,
        similarity: result.similarity,
        pointsEarned,
        maxPoints: question.points,
        correctAnswer: question.target_text || correctValues[0] || "",
        hint: question.hint || "",
        explanation: question.explanation,
        pronunciation: result.pronunciation ?? null,
        heartLost,
        heartsState,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to validate answer." }, { status: 500 });
  }
}
