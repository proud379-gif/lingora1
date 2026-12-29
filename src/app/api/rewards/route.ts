import { NextResponse } from "next/server";
import { z } from "zod";
import { mapSqliteProfile, requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";
import {
  getFrameOption,
  PROFILE_FRAMES,
  PROFILE_THEMES,
  SUBSCRIBER_MEDALS,
} from "@/lib/subscription/plans";
import { resolveUserSubscriptionState } from "@/lib/subscription/service";

export const dynamic = "force-dynamic";

const frameIds = new Set(PROFILE_FRAMES.map((f) => f.id));
const themeIds = new Set(PROFILE_THEMES.map((t) => t.id));
const medalIds = new Set(SUBSCRIBER_MEDALS.map((m) => m.id));

const updateRewardsSchema = z.object({
  activeFrame: z.string().optional(),
  activeTheme: z.string().optional(),
  activeMedal: z.string().optional(),
});

export async function GET() {
  try {
    const user = await requireUser();
    const db = getDb();
    const resolved = resolveUserSubscriptionState(db, user.id);

    return NextResponse.json(
      {
        unlocked: resolved.entitlements.hasPremiumRewards,
        effectivePlanCode: resolved.entitlements.effectivePlanCode,
        equipped: {
          activeFrame: user.active_frame || "none",
          activeFrameImage: user.active_frame_image || null,
          activeTheme: resolved.entitlements.hasPremiumRewards
            ? user.active_theme || "default"
            : "default",
          activeMedal: resolved.entitlements.hasPremiumRewards
            ? user.active_medal || "none"
            : "none",
        },
        catalog: {
          frames: PROFILE_FRAMES,
          themes: PROFILE_THEMES,
          medals: SUBSCRIBER_MEDALS,
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to load Premium Rewards." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireUser();
    const db = getDb();
    const resolved = resolveUserSubscriptionState(db, user.id);

    const body = await req.json();
    const parsed = updateRewardsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid reward selection." }, { status: 400 });
    }

    const { activeFrame, activeTheme, activeMedal } = parsed.data;
    if (activeFrame !== undefined && !frameIds.has(activeFrame)) {
      return NextResponse.json({ error: "Unknown profile frame." }, { status: 400 });
    }
    if (activeTheme !== undefined && !themeIds.has(activeTheme)) {
      return NextResponse.json({ error: "Unknown profile theme." }, { status: 400 });
    }
    if (activeMedal !== undefined && !medalIds.has(activeMedal)) {
      return NextResponse.json({ error: "Unknown subscriber medal." }, { status: 400 });
    }

    const requiresPremiumForRequest =
      (activeFrame !== undefined && getFrameOption(activeFrame).requiresPremium) ||
      (activeTheme !== undefined && activeTheme !== "default") ||
      (activeMedal !== undefined && activeMedal !== "none");

    if (requiresPremiumForRequest && !resolved.entitlements.hasPremiumRewards) {
      return NextResponse.json(
        {
          error:
            "ฟีเจอร์นี้สำหรับสมาชิกแพ็กเกจ Premium Rewards (39 บาท/เดือน) หรือ AI Conversation (199 บาท/เดือน) เท่านั้น",
          code: "SUBSCRIPTION_REQUIRED",
          requiredPlan: "premium_rewards",
        },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }

    db.prepare(
      `UPDATE profiles
       SET active_frame = COALESCE(?, active_frame),
           active_frame_image = CASE WHEN ? = 1 THEN NULL ELSE active_frame_image END,
           active_theme = COALESCE(?, active_theme),
           active_medal = COALESCE(?, active_medal),
           updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      activeFrame ?? null,
      activeFrame !== undefined ? 1 : 0,
      activeTheme ?? null,
      activeMedal ?? null,
      user.id
    );

    const updatedRow = db
      .prepare(`SELECT * FROM profiles WHERE id = ?`)
      .get(user.id) as Record<string, unknown>;
    const updatedUser = mapSqliteProfile(updatedRow, resolved);

    return NextResponse.json(
      { ok: true, user: updatedUser },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to update rewards." }, { status: 500 });
  }
}
