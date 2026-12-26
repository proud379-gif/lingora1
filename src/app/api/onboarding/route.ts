import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser, mapSqliteProfile } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";

const onboardingSchema = z.object({
  preferredInterfaceLanguage: z.string().min(2).max(10),
  activeLanguageId: z.string().min(1).optional(),
  learningLanguageIds: z.array(z.string().min(1)).min(1, "Select at least one language to learn.").optional(),
  activeCefrLevel: z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]),
  learningGoals: z.array(z.string().min(1)).min(1, "Select at least one learning goal."),
  dailyGoalMinutes: z.number().int().min(5).max(120),
});

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const parsed = onboardingSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }

    const db = getDb();
    const selectedIds = parsed.data.learningLanguageIds?.length
      ? Array.from(new Set(parsed.data.learningLanguageIds))
      : parsed.data.activeLanguageId
      ? [parsed.data.activeLanguageId]
      : [];

    if (selectedIds.length === 0) {
      return NextResponse.json({ error: "Select at least one language to learn." }, { status: 400 });
    }

    const activeLangId =
      parsed.data.activeLanguageId && selectedIds.includes(parsed.data.activeLanguageId)
        ? parsed.data.activeLanguageId
        : selectedIds[0];

    const placeholders = selectedIds.map(() => "?").join(",");
    const validRows = db
      .prepare(`SELECT id FROM languages WHERE id IN (${placeholders}) AND is_active = 1`)
      .all(...selectedIds) as Array<{ id: string }>;

    if (validRows.length === 0) {
      return NextResponse.json({ error: "Selected languages are not available." }, { status: 400 });
    }

    const validIds = validRows.map((r) => r.id);
    const resolvedActiveId = validIds.includes(activeLangId) ? activeLangId : validIds[0];

    db.prepare(
      `UPDATE profiles
       SET preferred_interface_language = ?,
           active_language_id = ?,
           learning_languages = ?,
           active_cefr_level = ?,
           learning_goals = ?,
           daily_goal_minutes = ?,
           onboarding_completed = 1,
           updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      parsed.data.preferredInterfaceLanguage,
      resolvedActiveId,
      JSON.stringify(validIds),
      parsed.data.activeCefrLevel,
      JSON.stringify(parsed.data.learningGoals),
      parsed.data.dailyGoalMinutes,
      user.id
    );

    const updated = db.prepare(`SELECT * FROM profiles WHERE id = ?`).get(user.id) as Record<string, unknown>;
    return NextResponse.json({ user: mapSqliteProfile(updated) });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save onboarding." },
      { status: 500 }
    );
  }
}
