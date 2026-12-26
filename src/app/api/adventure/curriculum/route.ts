import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getMergedAdventureTracks } from "@/lib/adventure/server";
import { getDb } from "@/lib/db/sqlite";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = getDb();
    const { tracks, customCodes } = getMergedAdventureTracks(db);
    const user = await getCurrentUser();

    const userProgressByLang: Record<
      string,
      { xp: number; completedStageIds: string[]; lastPlayedAt: string | null }
    > = {};

    if (user) {
      const rows = db
        .prepare(
          `SELECT language_code, stage_id, xp_earned, completed_at
           FROM user_adventure_progress
           WHERE user_id = ?
           ORDER BY completed_at ASC`
        )
        .all(user.id) as Array<{
        language_code: string;
        stage_id: string;
        xp_earned: number;
        completed_at: string;
      }>;

      for (const r of rows) {
        const code = r.language_code.toLowerCase();
        if (!userProgressByLang[code]) {
          userProgressByLang[code] = {
            xp: 0,
            completedStageIds: [],
            lastPlayedAt: null,
          };
        }
        userProgressByLang[code].xp += Number(r.xp_earned || 0);
        if (!userProgressByLang[code].completedStageIds.includes(r.stage_id)) {
          userProgressByLang[code].completedStageIds.push(r.stage_id);
        }
        userProgressByLang[code].lastPlayedAt = r.completed_at;
      }
    }

    return NextResponse.json({
      tracks,
      customCodes,
      userProgressByLang,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load adventure curriculum." },
      { status: 500 }
    );
  }
}
