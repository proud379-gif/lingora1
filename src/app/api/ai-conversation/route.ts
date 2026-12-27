import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";
import {
  AI_SCENARIOS,
  generateAiConversationTurn,
  getScenarioById,
  getScenarioOpener,
} from "@/lib/ai-conversation/engine";
import {
  getCurrentUsageMonth,
  resolveUserSubscriptionState,
} from "@/lib/subscription/service";

export const dynamic = "force-dynamic";

const postSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create_session"),
    languageCode: z.enum(["en", "ja", "ko", "zh", "fr", "es", "de", "th"]),
    cefrLevel: z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]).default("B1"),
    scenarioId: z.enum(["airport", "restaurant", "school", "interview", "hotel", "clinic"]),
  }),
  z.object({
    action: z.literal("send_message"),
    sessionId: z.string().min(1),
    message: z.string().trim().min(1, "กรุณาพิมพ์ข้อความสำหรับฝึกสนทนา").max(800),
  }),
]);

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const db = getDb();
    const resolved = resolveUserSubscriptionState(db, user.id);

    // STRICT BACKEND ENTITLEMENT GATE (AI Conversation 199 THB/month or legacy pro)
    if (!resolved.entitlements.hasAiConversation) {
      return NextResponse.json(
        {
          error:
            "ห้องสนทนากับ AI (AI Conversation) สำหรับสมาชิกแพ็กเกจ AI Conversation (199 บาท/เดือน) เท่านั้น",
          code: "SUBSCRIPTION_REQUIRED",
          requiredPlan: "ai_conversation",
          currentPlan: resolved.entitlements.effectivePlanCode,
        },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }

    const { searchParams } = new URL(req.url);
    const activeSessionId = searchParams.get("sessionId");

    const sessions = db
      .prepare(
        `SELECT * FROM ai_conversation_sessions
         WHERE user_id = ?
         ORDER BY datetime(updated_at) DESC
         LIMIT 20`
      )
      .all(user.id);

    const targetId =
      activeSessionId ||
      (sessions[0] ? String((sessions[0] as Record<string, unknown>).id) : null);

    const messagesRaw = targetId
      ? (db
          .prepare(
            `SELECT id, session_id, role, content, analysis_json, created_at
             FROM ai_conversation_messages
             WHERE session_id = ? AND user_id = ?
             ORDER BY datetime(created_at) ASC, rowid ASC`
          )
          .all(targetId, user.id) as Array<Record<string, unknown>>)
      : [];

    const messages = messagesRaw.map((m) => ({
      id: String(m.id),
      sessionId: String(m.session_id),
      role: String(m.role),
      content: String(m.content),
      analysis: m.analysis_json
        ? (() => {
            try {
              return JSON.parse(String(m.analysis_json));
            } catch {
              return null;
            }
          })()
        : null,
      createdAt: String(m.created_at),
    }));

    return NextResponse.json(
      {
        ok: true,
        scenarios: AI_SCENARIOS.map((s) => ({
          id: s.id,
          emoji: s.emoji,
          titleTh: s.titleTh,
          titleEn: s.titleEn,
          descTh: s.descTh,
          roleTitleTh: s.roleTitleTh,
        })),
        sessions,
        activeSessionId: targetId,
        messages,
        quota: {
          used: resolved.aiQuotaUsed,
          limit: resolved.aiQuotaLimit,
          remaining: resolved.aiQuotaRemaining,
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to load AI Conversation." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const db = getDb();
    const resolved = resolveUserSubscriptionState(db, user.id);

    // STRICT BACKEND ENTITLEMENT GATE
    if (!resolved.entitlements.hasAiConversation) {
      return NextResponse.json(
        {
          error:
            "ต้องมีแพ็กเกจ AI Conversation (199 บาท/เดือน) เพื่อเริ่มและสนทนากับ AI",
          code: "SUBSCRIPTION_REQUIRED",
          requiredPlan: "ai_conversation",
        },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }

    const body = await req.json();
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "ข้อมูลไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    const monthKey = getCurrentUsageMonth();

    if (parsed.data.action === "create_session") {
      const scenario = getScenarioById(parsed.data.scenarioId);
      const opener = getScenarioOpener(scenario, parsed.data.languageCode);
      const sessionId = crypto.randomUUID();
      const title = `${scenario.emoji} ${scenario.titleTh} (${parsed.data.languageCode.toUpperCase()} · ${parsed.data.cefrLevel})`;

      db.exec("BEGIN TRANSACTION");
      try {
        db.prepare(
          `INSERT INTO ai_conversation_sessions (id, user_id, language_code, cefr_level, scenario_id, title)
           VALUES (?, ?, ?, ?, ?, ?)`
        ).run(
          sessionId,
          user.id,
          parsed.data.languageCode,
          parsed.data.cefrLevel,
          scenario.id,
          title
        );

        db.prepare(
          `INSERT INTO ai_conversation_messages (id, session_id, user_id, role, content, analysis_json, usage_month)
           VALUES (?, ?, ?, 'assistant', ?, ?, ?)`
        ).run(
          crypto.randomUUID(),
          sessionId,
          user.id,
          opener.line,
          JSON.stringify({
            replyTarget: opener.line,
            replyReading: opener.reading,
            replyMeaningTh: opener.meaningTh,
            recommendedExpressions: (
              scenario.recommendedVocab[parsed.data.languageCode] ||
              scenario.recommendedVocab.en ||
              []
            ).map((v) => ({
              phrase: v.term,
              reading: v.reading,
              meaningTh: v.meaningTh,
            })),
          }),
          monthKey
        );

        db.exec("COMMIT");
      } catch (err) {
        db.exec("ROLLBACK");
        throw err;
      }

      const session = db
        .prepare(`SELECT * FROM ai_conversation_sessions WHERE id = ?`)
        .get(sessionId);

      return NextResponse.json(
        {
          ok: true,
          session,
          quota: {
            used: resolved.aiQuotaUsed,
            limit: resolved.aiQuotaLimit,
            remaining: resolved.aiQuotaRemaining,
          },
        },
        { status: 201, headers: { "Cache-Control": "no-store" } }
      );
    }

    // Send message -> Enforce monthly package quota strictly on backend
    if (resolved.aiQuotaRemaining <= 0) {
      return NextResponse.json(
        {
          error: `คุณใช้โควตาสนทนาครบ ${resolved.aiQuotaLimit} ข้อความในเดือนนี้แล้ว กรุณารอรอบถัดไปหรือติดต่อทีมงาน`,
          code: "QUOTA_EXCEEDED",
          quota: {
            used: resolved.aiQuotaUsed,
            limit: resolved.aiQuotaLimit,
            remaining: 0,
          },
        },
        { status: 429, headers: { "Cache-Control": "no-store" } }
      );
    }

    const sessionRow = db
      .prepare(`SELECT * FROM ai_conversation_sessions WHERE id = ? AND user_id = ?`)
      .get(parsed.data.sessionId, user.id) as
      | { id: string; language_code: string; cefr_level: string; scenario_id: string }
      | undefined;

    if (!sessionRow) {
      return NextResponse.json({ error: "ไม่พบห้องสนทนานี้" }, { status: 404 });
    }

    const priorMsgs = db
      .prepare(
        `SELECT role, content FROM ai_conversation_messages
         WHERE session_id = ? AND user_id = ?
         ORDER BY datetime(created_at) ASC, rowid ASC`
      )
      .all(sessionRow.id, user.id) as Array<{ role: string; content: string }>;

    const userTurnsCount = priorMsgs.filter((m) => m.role === "user").length;
    const analysis = await generateAiConversationTurn({
      scenarioId: sessionRow.scenario_id,
      langCode: sessionRow.language_code,
      cefrLevel: sessionRow.cefr_level,
      userText: parsed.data.message,
      history: priorMsgs,
      turnNumber: userTurnsCount,
    });

    const userMsgId = crypto.randomUUID();
    const assistantMsgId = crypto.randomUUID();

    db.exec("BEGIN TRANSACTION");
    try {
      db.prepare(
        `INSERT INTO ai_conversation_messages (id, session_id, user_id, role, content, analysis_json, usage_month)
         VALUES (?, ?, ?, 'user', ?, ?, ?)`
      ).run(
        userMsgId,
        sessionRow.id,
        user.id,
        parsed.data.message,
        JSON.stringify({
          naturalnessScore: analysis.naturalnessScore,
          grammarStatus: analysis.grammarStatus,
          mistakes: analysis.mistakes,
          improvedVersion: analysis.improvedVersion,
          coachingTipTh: analysis.coachingTipTh,
        }),
        monthKey
      );

      db.prepare(
        `INSERT INTO ai_conversation_messages (id, session_id, user_id, role, content, analysis_json, usage_month)
         VALUES (?, ?, ?, 'assistant', ?, ?, ?)`
      ).run(
        assistantMsgId,
        sessionRow.id,
        user.id,
        analysis.replyTarget,
        JSON.stringify({
          replyTarget: analysis.replyTarget,
          replyReading: analysis.replyReading,
          replyMeaningTh: analysis.replyMeaningTh,
          recommendedExpressions: analysis.recommendedExpressions,
          engineSource: analysis.engineSource,
        }),
        monthKey
      );

      db.prepare(
        `UPDATE ai_conversation_sessions SET updated_at = datetime('now') WHERE id = ?`
      ).run(sessionRow.id);

      db.prepare(
        `UPDATE profiles SET total_xp = total_xp + 5, weekly_xp = weekly_xp + 5, updated_at = datetime('now') WHERE id = ?`
      ).run(user.id);

      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    const updatedQuota = resolveUserSubscriptionState(db, user.id);

    return NextResponse.json(
      {
        ok: true,
        analysis,
        quota: {
          used: updatedQuota.aiQuotaUsed,
          limit: updatedQuota.aiQuotaLimit,
          remaining: updatedQuota.aiQuotaRemaining,
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "AI Conversation failed." }, { status: 500 });
  }
}
