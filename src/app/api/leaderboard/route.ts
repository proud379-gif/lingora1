import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";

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

    let rows: Array<Record<string, unknown>> = [];

    if (scope === "friends") {
      rows = db
        .prepare(
          `SELECT p.id, p.full_name, p.active_cefr_level, p.total_xp, p.weekly_xp, p.current_streak,
                  lg.name as language_name, lg.code as language_code
           FROM profiles p
           LEFT JOIN languages lg ON lg.id = p.active_language_id
           WHERE p.is_suspended = 0
             AND (
               p.id = ?
               OR p.id IN (
                 SELECT CASE WHEN requester_id = ? THEN addressee_id ELSE requester_id END
                 FROM friendships
                 WHERE (requester_id = ? OR addressee_id = ?) AND status = 'accepted'
               )
             )
           ORDER BY p.weekly_xp DESC, p.total_xp DESC`
        )
        .all(user.id, user.id, user.id, user.id) as Array<Record<string, unknown>>;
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
          `SELECT p.id, p.full_name, p.active_cefr_level, p.total_xp, p.weekly_xp, p.current_streak,
                  lg.name as language_name, lg.code as language_code
           FROM profiles p
           LEFT JOIN languages lg ON lg.id = p.active_language_id
           WHERE p.is_suspended = 0 AND (p.privacy_show_on_leaderboard = 1 OR p.id = ?)
           ORDER BY ${orderColumn} DESC, p.current_streak DESC
           LIMIT 50`
        )
        .all(user.id) as Array<Record<string, unknown>>;
    }

    const entries = rows.map((r, index) => ({
      rank: index + 1,
      id: r.id,
      full_name: r.full_name,
      active_cefr_level: r.active_cefr_level,
      total_xp: Number(r.total_xp || 0),
      weekly_xp: Number(r.weekly_xp || 0),
      current_streak: Number(r.current_streak || 0),
      language_name: r.language_name || "English",
      isCurrentUser: r.id === user.id,
    }));

    return NextResponse.json({
      scope,
      entries,
      settings,
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to load leaderboard." }, { status: 500 });
  }
}
