import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { mapSqliteProfile, requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";
import {
  AI_FRAME_STYLE_CATALOG,
  AI_FRAME_STYLES,
  isValidPngDataUrl,
} from "@/lib/ai-frames/generator";
import { getCurrentUsageMonth, resolveUserSubscriptionState } from "@/lib/subscription/service";

export const dynamic = "force-dynamic";

const saveFrameSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("save"),
    prompt: z.string().trim().min(2).max(300),
    style: z.enum(AI_FRAME_STYLES),
    title: z.string().trim().min(1).max(120),
    imageDataUrl: z.string().min(40),
    provider: z.string().max(40).optional().default("lingora-studio-png"),
    equip: z.boolean().optional().default(false),
  }),
  z.object({
    action: z.literal("equip"),
    frameId: z.string().min(1),
  }),
  z.object({
    action: z.literal("unequip"),
  }),
]);

export function getAiFrameQuotaStatus(
  db: ReturnType<typeof getDb>,
  userId: string,
  quotaLimit: number
) {
  const usageMonth = getCurrentUsageMonth();
  const usedRow = db
    .prepare(
      `SELECT COUNT(*) as cnt FROM ai_frame_usage_logs WHERE user_id = ? AND usage_month = ?`
    )
    .get(userId, usageMonth) as { cnt: number };
  const quotaUsed = Number(usedRow?.cnt || 0);
  const quotaRemaining = Math.max(0, quotaLimit - quotaUsed);
  return { usageMonth, quotaUsed, quotaLimit, quotaRemaining };
}

export async function GET() {
  try {
    const user = await requireUser();
    const db = getDb();
    const resolved = resolveUserSubscriptionState(db, user.id);
    const quota = getAiFrameQuotaStatus(
      db,
      user.id,
      resolved.entitlements.aiFrameMonthlyQuota
    );

    const frames = db
      .prepare(
        `SELECT id, prompt, style, title, image_data_url, provider, usage_month, created_at
         FROM ai_profile_frames
         WHERE user_id = ?
         ORDER BY datetime(created_at) DESC, rowid DESC
         LIMIT 50`
      )
      .all(user.id);

    return NextResponse.json(
      {
        unlocked: resolved.entitlements.hasPremiumRewards,
        effectivePlanCode: resolved.entitlements.effectivePlanCode,
        effectivePlanNameTh: resolved.entitlements.effectivePlanNameTh,
        quota,
        styles: AI_FRAME_STYLE_CATALOG,
        frames,
        activeFrame: user.active_frame || "none",
        activeFrameImage: user.active_frame_image || null,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to load AI Frame Studio." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const db = getDb();
    const resolved = resolveUserSubscriptionState(db, user.id);

    const body = await req.json();
    const parsed = saveFrameSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid AI frame action." },
        { status: 400 }
      );
    }

    const payload = parsed.data;

    if (payload.action === "unequip") {
      db.prepare(
        `UPDATE profiles
         SET active_frame = 'none',
             active_frame_image = NULL,
             updated_at = datetime('now')
         WHERE id = ?`
      ).run(user.id);
      const updatedRow = db
        .prepare(`SELECT * FROM profiles WHERE id = ?`)
        .get(user.id) as Record<string, unknown>;
      return NextResponse.json(
        { ok: true, user: mapSqliteProfile(updatedRow, resolved) },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    if (!resolved.entitlements.hasPremiumRewards) {
      return NextResponse.json(
        {
          error:
            "AI Profile Frame Studio สำหรับสมาชิกแพ็กเกจ Premium Rewards (39 บาท/เดือน) หรือ AI Conversation (199 บาท/เดือน) เท่านั้น",
          code: "SUBSCRIPTION_REQUIRED",
          requiredPlan: "premium_rewards",
        },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }

    if (payload.action === "equip") {
      const frame = db
        .prepare(
          `SELECT id, image_data_url FROM ai_profile_frames WHERE id = ? AND user_id = ?`
        )
        .get(payload.frameId, user.id) as { id: string; image_data_url: string } | undefined;

      if (!frame) {
        return NextResponse.json(
          { error: "ไม่พบกรอบรูป AI นี้ในบัญชีของคุณ" },
          { status: 404 }
        );
      }

      db.prepare(
        `UPDATE profiles
         SET active_frame = ?,
             active_frame_image = ?,
             updated_at = datetime('now')
         WHERE id = ?`
      ).run(`ai:${frame.id}`, frame.image_data_url, user.id);

      const updatedRow = db
        .prepare(`SELECT * FROM profiles WHERE id = ?`)
        .get(user.id) as Record<string, unknown>;
      return NextResponse.json(
        { ok: true, user: mapSqliteProfile(updatedRow, resolved) },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    // action === "save"
    if (!isValidPngDataUrl(payload.imageDataUrl)) {
      return NextResponse.json(
        { error: "ไฟล์กรอบรูปต้องเป็น PNG พื้นหลังโปร่งใสที่ถูกต้องเท่านั้น" },
        { status: 400 }
      );
    }

    const frameId = crypto.randomUUID();
    const usageMonth = getCurrentUsageMonth();

    db.exec("BEGIN TRANSACTION");
    try {
      db.prepare(
        `INSERT INTO ai_profile_frames (
           id, user_id, prompt, style, title, image_data_url, provider, usage_month
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        frameId,
        user.id,
        payload.prompt,
        payload.style,
        payload.title,
        payload.imageDataUrl,
        payload.provider,
        usageMonth
      );

      if (payload.equip) {
        db.prepare(
          `UPDATE profiles
           SET active_frame = ?,
               active_frame_image = ?,
               updated_at = datetime('now')
           WHERE id = ?`
        ).run(`ai:${frameId}`, payload.imageDataUrl, user.id);
      }

      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    const savedFrame = db
      .prepare(`SELECT * FROM ai_profile_frames WHERE id = ?`)
      .get(frameId);
    const updatedRow = db
      .prepare(`SELECT * FROM profiles WHERE id = ?`)
      .get(user.id) as Record<string, unknown>;

    return NextResponse.json(
      {
        ok: true,
        frame: savedFrame,
        user: mapSqliteProfile(updatedRow, resolved),
      },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to save AI frame." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(req.url);
    const frameId = searchParams.get("id")?.trim() || "";
    if (!frameId) {
      return NextResponse.json({ error: "Missing frame id." }, { status: 400 });
    }

    const db = getDb();
    const existing = db
      .prepare(`SELECT id FROM ai_profile_frames WHERE id = ? AND user_id = ?`)
      .get(frameId, user.id) as { id: string } | undefined;
    if (!existing) {
      return NextResponse.json({ error: "Frame not found." }, { status: 404 });
    }

    db.exec("BEGIN TRANSACTION");
    try {
      db.prepare(`DELETE FROM ai_profile_frames WHERE id = ? AND user_id = ?`).run(
        frameId,
        user.id
      );
      if (user.active_frame === `ai:${frameId}`) {
        db.prepare(
          `UPDATE profiles
           SET active_frame = 'none',
               active_frame_image = NULL,
               updated_at = datetime('now')
           WHERE id = ?`
        ).run(user.id);
      }
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    const resolved = resolveUserSubscriptionState(db, user.id);
    const updatedRow = db
      .prepare(`SELECT * FROM profiles WHERE id = ?`)
      .get(user.id) as Record<string, unknown>;

    return NextResponse.json(
      { ok: true, user: mapSqliteProfile(updatedRow, resolved) },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to delete AI frame." }, { status: 500 });
  }
}
