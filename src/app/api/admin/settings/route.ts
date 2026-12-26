import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";

const settingsSchema = z.object({
  weeklyResetDay: z.enum(["Monday", "Sunday", "Friday"]),
  xpPerLessonBonus: z.number().int().min(5).max(200),
  xpPerExercise: z.number().int().min(5).max(100),
  streakMultiplierEnabled: z.boolean(),
  globalBoardEnabled: z.boolean(),
});

export async function GET() {
  try {
    await requireAdmin();
    const db = getDb();
    const settings = db.prepare(`SELECT * FROM leaderboard_settings WHERE id = 1`).get();
    return NextResponse.json({ settings });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to load settings." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    await requireAdmin();
    const body = await req.json();
    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }

    const db = getDb();
    const d = parsed.data;
    db.prepare(
      `UPDATE leaderboard_settings
       SET weekly_reset_day = ?,
           xp_per_lesson_bonus = ?,
           xp_per_exercise = ?,
           streak_multiplier_enabled = ?,
           global_board_enabled = ?,
           updated_at = datetime('now')
       WHERE id = 1`
    ).run(
      d.weeklyResetDay,
      d.xpPerLessonBonus,
      d.xpPerExercise,
      d.streakMultiplierEnabled ? 1 : 0,
      d.globalBoardEnabled ? 1 : 0
    );

    const updated = db.prepare(`SELECT * FROM leaderboard_settings WHERE id = 1`).get();
    return NextResponse.json({ ok: true, settings: updated });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to update settings." }, { status: 500 });
  }
}
