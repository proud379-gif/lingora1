import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { mapSqliteProfile, requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";
import {
  buildExamQuestionPool,
  generateExamSession,
  gradeExamSubmission,
} from "@/lib/exam-prep/bank";
import { evaluateAndGrantAchievements } from "@/lib/gamification/srs";
import type { GrammarCefrLevel, GrammarLanguageCode } from "@/lib/grammar/types";
import { resolveUserSubscriptionState } from "@/lib/subscription/service";

export const dynamic = "force-dynamic";

const VALID_LANGS = new Set(["en", "ja", "ko", "zh", "fr", "es", "de", "th"]);
const VALID_LEVELS = new Set(["MIXED", "A1", "A2", "B1", "B2", "C1", "C2"]);

const submitExamSchema = z.object({
  languageCode: z.enum(["en", "ja", "ko", "zh", "fr", "es", "de", "th"]),
  levelCode: z.enum(["MIXED", "A1", "A2", "B1", "B2", "C1", "C2"]),
  durationSeconds: z.number().int().min(1).max(7200),
  questionIds: z.array(z.string().min(1)).min(1).max(30),
  answers: z.record(z.string(), z.string()),
});

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const db = getDb();
    const resolved = resolveUserSubscriptionState(db, user.id);

    // STRICT BACKEND ENTITLEMENT GATE (Exam Preparation 99 THB or AI Conversation 199 THB)
    if (!resolved.entitlements.hasExamPrep) {
      return NextResponse.json(
        {
          error:
            "ห้องจำลองข้อสอบ (Exam Preparation) สำหรับสมาชิกแพ็กเกจ Exam Preparation (99 บาท/เดือน) หรือ AI Conversation (199 บาท/เดือน) เท่านั้น",
          code: "SUBSCRIPTION_REQUIRED",
          requiredPlan: "exam_prep",
          currentPlan: resolved.entitlements.effectivePlanCode,
        },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }

    const { searchParams } = new URL(req.url);
    const mode = searchParams.get("mode") || "overview";

    const historyRows = db
      .prepare(
        `SELECT id, language_code, level_code, mode, total_questions, correct_count, score_pct,
                duration_seconds, category_breakdown_json, weakest_categories_json, created_at
         FROM exam_attempts
         WHERE user_id = ?
         ORDER BY datetime(created_at) DESC
         LIMIT 25`
      )
      .all(user.id) as Array<Record<string, unknown>>;

    const history = historyRows.map((r) => ({
      id: String(r.id),
      languageCode: String(r.language_code),
      levelCode: String(r.level_code),
      mode: String(r.mode),
      totalQuestions: Number(r.total_questions || 0),
      correctCount: Number(r.correct_count || 0),
      scorePct: Number(r.score_pct || 0),
      durationSeconds: Number(r.duration_seconds || 0),
      categoryBreakdown: (() => {
        try {
          return JSON.parse(String(r.category_breakdown_json || "{}"));
        } catch {
          return {};
        }
      })(),
      weakestCategories: (() => {
        try {
          return JSON.parse(String(r.weakest_categories_json || "[]"));
        } catch {
          return [];
        }
      })(),
      createdAt: String(r.created_at),
    }));

    if (mode === "start") {
      const rawLang = (searchParams.get("lang") || "en").toLowerCase();
      const langCode = (VALID_LANGS.has(rawLang) ? rawLang : "en") as GrammarLanguageCode;
      const rawLvl = (searchParams.get("level") || "MIXED").toUpperCase();
      const level = (VALID_LEVELS.has(rawLvl) ? rawLvl : "MIXED") as GrammarCefrLevel | "MIXED";
      const count = Number(searchParams.get("count") || 8);

      const exam = generateExamSession(db, {
        langCode,
        level,
        questionCount: Number.isFinite(count) ? count : 8,
      });

      return NextResponse.json(
        { ok: true, exam, history },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    // Also include pool size stats for the user's selected preview language
    const previewLang = (searchParams.get("lang") || "en").toLowerCase();
    const poolCount = buildExamQuestionPool(
      db,
      (VALID_LANGS.has(previewLang) ? previewLang : "en") as GrammarLanguageCode,
      "MIXED"
    ).length;

    return NextResponse.json(
      {
        ok: true,
        entitlements: resolved.entitlements,
        poolCount,
        history,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to load exam preparation room." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const db = getDb();
    const resolved = resolveUserSubscriptionState(db, user.id);

    // STRICT BACKEND ENTITLEMENT GATE
    if (!resolved.entitlements.hasExamPrep) {
      return NextResponse.json(
        {
          error:
            "ต้องมีแพ็กเกจ Exam Preparation (99 บาท/เดือน) หรือ AI Conversation (199 บาท/เดือน) เพื่อส่งและวิเคราะห์ผลสอบ",
          code: "SUBSCRIPTION_REQUIRED",
          requiredPlan: "exam_prep",
        },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }

    const body = await req.json();
    const parsed = submitExamSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "ข้อมูลคำตอบข้อสอบไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    const graded = gradeExamSubmission(db, {
      langCode: parsed.data.languageCode,
      questionIds: parsed.data.questionIds,
      answers: parsed.data.answers,
    });

    if (graded.totalQuestions === 0) {
      return NextResponse.json(
        { error: "ไม่พบชุดข้อสอบที่ส่งมา" },
        { status: 400 }
      );
    }

    const attemptId = crypto.randomUUID();
    const earnedXp = Math.max(15, Math.round(graded.correctCount * 8 + graded.scorePct * 0.3));
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    const nextStreak =
      user.last_activity_date === today
        ? Math.max(1, user.current_streak)
        : user.last_activity_date === yesterday
        ? user.current_streak + 1
        : 1;
    const longestStreak = Math.max(user.longest_streak, nextStreak);
    const mins = Math.max(1, Math.round(parsed.data.durationSeconds / 60));

    db.exec("BEGIN TRANSACTION");
    try {
      db.prepare(
        `INSERT INTO exam_attempts (
           id, user_id, language_code, level_code, mode, total_questions, correct_count,
           score_pct, duration_seconds, category_breakdown_json, weakest_categories_json, answers_detail_json
         ) VALUES (?, ?, ?, ?, 'simulation', ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        attemptId,
        user.id,
        parsed.data.languageCode,
        parsed.data.levelCode,
        graded.totalQuestions,
        graded.correctCount,
        graded.scorePct,
        parsed.data.durationSeconds,
        JSON.stringify(graded.categoryBreakdown),
        JSON.stringify(graded.weakestCategories),
        JSON.stringify(graded.details)
      );

      db.prepare(
        `UPDATE profiles
         SET total_xp = total_xp + ?,
             weekly_xp = weekly_xp + ?,
             current_streak = ?,
             longest_streak = ?,
             last_activity_date = ?,
             updated_at = datetime('now')
         WHERE id = ?`
      ).run(earnedXp, earnedXp, nextStreak, longestStreak, today, user.id);

      db.prepare(
        `INSERT INTO daily_activity (id, user_id, activity_date, xp_earned, lessons_completed, exercises_completed, minutes_spent, daily_goal_met)
         VALUES (?, ?, ?, ?, 1, ?, ?, ?)
         ON CONFLICT (user_id, activity_date) DO UPDATE SET
           xp_earned = daily_activity.xp_earned + excluded.xp_earned,
           lessons_completed = daily_activity.lessons_completed + 1,
           exercises_completed = daily_activity.exercises_completed + excluded.exercises_completed,
           minutes_spent = daily_activity.minutes_spent + excluded.minutes_spent`
      ).run(
        crypto.randomUUID(),
        user.id,
        today,
        earnedXp,
        graded.totalQuestions,
        mins,
        mins >= user.daily_goal_minutes ? 1 : 0
      );

      evaluateAndGrantAchievements(db, user.id, graded.scorePct);
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    const updatedRow = db
      .prepare(`SELECT * FROM profiles WHERE id = ?`)
      .get(user.id) as Record<string, unknown>;

    return NextResponse.json(
      {
        ok: true,
        attemptId,
        earnedXp,
        ...graded,
        durationSeconds: parsed.data.durationSeconds,
        user: mapSqliteProfile(updatedRow, resolved),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to grade exam attempt." }, { status: 500 });
  }
}
