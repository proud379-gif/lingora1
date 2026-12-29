import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";
import { resolveUserSubscriptionState } from "@/lib/subscription/service";

export const dynamic = "force-dynamic";

// Built-in demo/seed accounts excluded from public rankings so only real learners appear
const SEEDED_DEMO_IDS = [
  "usr-admin-01",
  "usr-learner-01",
  "usr-peer-02",
  "usr-peer-03",
  "usr-peer-04",
];

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(req.url);
    const scope = searchParams.get("scope") || "weekly"; // weekly | global | friends

    const db = getDb();
    const settings = db.prepare(`SELECT * FROM leaderboard_settings WHERE id = 1`).get() as {
      weekly_reset_day: string;
      global_board_enabled: number;
    };

    const orderColumn = scope === "global" ? "p.total_xp" : "p.weekly_xp";
    const demoPlaceholders = SEEDED_DEMO_IDS.map(() => "?").join(", ");

    let rows: Array<Record<string, unknown>> = [];

    if (scope === "friends") {
      rows = db
        .prepare(
          `SELECT p.id, p.full_name, p.avatar_url, p.active_frame, p.active_frame_image, p.active_medal, p.subscription_tier,
                  p.active_cefr_level, p.total_xp, p.weekly_xp, p.current_streak,
                  lg.name as language_name, lg.code as language_code
           FROM profiles p
           LEFT JOIN languages lg ON lg.id = p.active_language_id
           WHERE p.is_suspended = 0
             AND (
               p.id = ?
               OR (
                 p.id NOT IN (${demoPlaceholders})
                 AND p.id IN (
                   SELECT CASE WHEN requester_id = ? THEN addressee_id ELSE requester_id END
                   FROM friendships
                   WHERE (requester_id = ? OR addressee_id = ?) AND status = 'accepted'
                 )
               )
             )
           ORDER BY p.weekly_xp DESC, p.total_xp DESC, p.created_at ASC`
        )
        .all(user.id, ...SEEDED_DEMO_IDS, user.id, user.id, user.id) as Array<
        Record<string, unknown>
      >;
    } else {
      if (!settings?.global_board_enabled && user.role !== "admin") {
        return NextResponse.json({
          scope,
          entries: [],
          settings,
          notice: "Global leaderboard is currently paused by an administrator.",
        });
      }
      rows = db
        .prepare(
          `SELECT p.id, p.full_name, p.avatar_url, p.active_frame, p.active_frame_image, p.active_medal, p.subscription_tier,
                  p.active_cefr_level, p.total_xp, p.weekly_xp, p.current_streak,
                  lg.name as language_name, lg.code as language_code
           FROM profiles p
           LEFT JOIN languages lg ON lg.id = p.active_language_id
           WHERE p.is_suspended = 0
             AND (p.id NOT IN (${demoPlaceholders}) OR p.id = ?)
             AND (p.privacy_show_on_leaderboard = 1 OR p.id = ?)
           ORDER BY ${orderColumn} DESC, p.current_streak DESC, p.created_at ASC
           LIMIT 50`
        )
        .all(...SEEDED_DEMO_IDS, user.id, user.id) as Array<Record<string, unknown>>;
    }

    const entries = rows.map((r, index) => {
      const uid = String(r.id);
      const sub = resolveUserSubscriptionState(db, uid);
      return {
        rank: index + 1,
        id: r.id,
        full_name: r.full_name,
        avatar_url: r.avatar_url ? String(r.avatar_url) : null,
        active_frame: sub.entitlements.hasPremiumRewards && r.active_frame ? String(r.active_frame) : "none",
        active_frame_image:
          sub.entitlements.hasPremiumRewards &&
          r.active_frame &&
          String(r.active_frame).startsWith("ai:") &&
          r.active_frame_image
            ? String(r.active_frame_image)
            : null,
        active_medal: sub.entitlements.hasPremiumRewards && r.active_medal ? String(r.active_medal) : "none",
        active_plan_code: sub.entitlements.effectivePlanCode,
        has_premium_rewards: sub.entitlements.hasPremiumRewards,
        active_cefr_level: r.active_cefr_level,
        total_xp: Number(r.total_xp || 0),
        weekly_xp: Number(r.weekly_xp || 0),
        current_streak: Number(r.current_streak || 0),
        language_name: r.language_name || "English",
        isCurrentUser: r.id === user.id,
      };
    });

    return NextResponse.json(
      {
        scope,
        entries,
        settings,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to load leaderboard." }, { status: 500 });
  }
}
