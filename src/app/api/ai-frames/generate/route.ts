import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";
import { AI_FRAME_STYLES, generateAiFrameImage } from "@/lib/ai-frames/generator";
import { getCurrentUsageMonth, resolveUserSubscriptionState } from "@/lib/subscription/service";
import { getAiFrameQuotaStatus } from "../route";

export const dynamic = "force-dynamic";

const generateSchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(2, "กรุณาพิมพ์คำอธิบายกรอบรูปอย่างน้อย 2 ตัวอักษร")
    .max(260, "คำอธิบายต้องไม่เกิน 260 ตัวอักษร"),
  style: z.enum(AI_FRAME_STYLES),
  seed: z.string().max(64).optional(),
});

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const db = getDb();
    const resolved = resolveUserSubscriptionState(db, user.id);

    // Strictly verify subscription entitlement on backend
    if (!resolved.entitlements.hasPremiumRewards || resolved.entitlements.aiFrameMonthlyQuota <= 0) {
      return NextResponse.json(
        {
          error:
            "ฟีเจอร์ AI Generate Frame สำหรับสมาชิกแพ็กเกจ Premium Rewards (39 บาท/เดือน) หรือ AI Conversation (199 บาท/เดือน) เท่านั้น",
          code: "SUBSCRIPTION_REQUIRED",
          requiredPlan: "premium_rewards",
          currentPlan: resolved.entitlements.effectivePlanCode,
        },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }

    const body = await req.json();
    const parsed = generateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid generation request." },
        { status: 400 }
      );
    }

    // Prevent accidental rapid double-clicks / duplicate AI cost
    const recentRow = db
      .prepare(
        `SELECT created_at FROM ai_frame_usage_logs
         WHERE user_id = ?
           AND datetime(created_at) >= datetime('now', '-2 seconds')
         LIMIT 1`
      )
      .get(user.id) as { created_at: string } | undefined;

    if (recentRow) {
      return NextResponse.json(
        {
          error: "กรุณารอสักครู่ระหว่างการสร้างกรอบรูป (ป้องกันการกดซ้ำ)",
          code: "RATE_LIMITED",
        },
        { status: 429, headers: { "Cache-Control": "no-store" } }
      );
    }

    const quotaBefore = getAiFrameQuotaStatus(
      db,
      user.id,
      resolved.entitlements.aiFrameMonthlyQuota
    );

    if (quotaBefore.quotaRemaining <= 0) {
      return NextResponse.json(
        {
          error: `คุณใช้สิทธิ์สร้างกรอบรูปด้วย AI ประจำเดือนนี้ครบ ${quotaBefore.quotaLimit} ครั้งแล้ว (อัปเกรดเป็น AI Conversation เพื่อรับสิทธิ์ 30 ครั้ง/เดือน)`,
          code: "QUOTA_EXCEEDED",
          quota: quotaBefore,
        },
        { status: 429, headers: { "Cache-Control": "no-store" } }
      );
    }

    const generated = await generateAiFrameImage({
      prompt: parsed.data.prompt,
      style: parsed.data.style,
      seed: parsed.data.seed,
    });

    const usageMonth = getCurrentUsageMonth();
    db.prepare(
      `INSERT INTO ai_frame_usage_logs (id, user_id, style, provider, usage_month)
       VALUES (?, ?, ?, ?, ?)`
    ).run(crypto.randomUUID(), user.id, parsed.data.style, generated.provider, usageMonth);

    const quotaAfter = getAiFrameQuotaStatus(
      db,
      user.id,
      resolved.entitlements.aiFrameMonthlyQuota
    );

    return NextResponse.json(
      {
        ok: true,
        preview: {
          prompt: parsed.data.prompt,
          style: parsed.data.style,
          title: generated.title,
          imageDataUrl: generated.imageDataUrl,
          provider: generated.provider,
        },
        quota: quotaAfter,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to generate AI profile frame." },
      { status: 500 }
    );
  }
}
