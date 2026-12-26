import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";
import { getWorldCountryTrack } from "@/lib/world-map/catalog";
import { computeRecommendedDifficulty } from "@/lib/world-map/evaluate";
import type { WorldMedalRow, WorldModuleProgressRow } from "@/lib/world-map/types";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: { countryCode: string } }
) {
  try {
    const user = await requireUser();
    const track = getWorldCountryTrack(context.params.countryCode);
    if (!track) {
      return NextResponse.json({ error: "Country track not found." }, { status: 404 });
    }

    const db = getDb();
    const progressRows = db
      .prepare(
        `SELECT country_code, module_id, module_type, difficulty, score, max_score, accuracy_pct, attempts, completed_at, updated_at
         FROM world_map_progress
         WHERE user_id = ? AND country_code = ?`
      )
      .all(user.id, track.code) as unknown as WorldModuleProgressRow[];

    const medalRows = db
      .prepare(
        `SELECT country_code, medal_tier, earned_at
         FROM world_map_medals
         WHERE user_id = ? AND country_code = ?`
      )
      .all(user.id, track.code) as unknown as WorldMedalRow[];

    const draftRows = db
      .prepare(
        `SELECT module_id, response_json, updated_at
         FROM world_map_drafts
         WHERE user_id = ? AND country_code = ?`
      )
      .all(user.id, track.code) as Array<{
      module_id: string;
      response_json: string;
      updated_at: string;
    }>;

    const drafts: Record<string, Record<string, unknown>> = {};
    for (const row of draftRows) {
      try {
        drafts[row.module_id] = JSON.parse(row.response_json || "{}");
      } catch {
        drafts[row.module_id] = {};
      }
    }

    return NextResponse.json({
      user,
      track,
      progress: progressRows,
      medals: medalRows.map((m) => m.medal_tier),
      recommendedDifficulty: computeRecommendedDifficulty(progressRows),
      drafts,
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to load country curriculum." }, { status: 500 });
  }
}
