import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";
import { getCountrySummaries } from "@/lib/world-map/catalog";
import { computeRecommendedDifficulty } from "@/lib/world-map/evaluate";
import type { WorldMedalRow, WorldModuleProgressRow } from "@/lib/world-map/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();
    const db = getDb();

    const progressRows = db
      .prepare(
        `SELECT country_code, module_id, module_type, difficulty, score, max_score, accuracy_pct, attempts, completed_at, updated_at
         FROM world_map_progress
         WHERE user_id = ?
         ORDER BY updated_at DESC`
      )
      .all(user.id) as unknown as WorldModuleProgressRow[];

    const medalRows = db
      .prepare(
        `SELECT country_code, medal_tier, earned_at
         FROM world_map_medals
         WHERE user_id = ?
         ORDER BY earned_at ASC`
      )
      .all(user.id) as unknown as WorldMedalRow[];

    const summaries = getCountrySummaries();
    const byCountry = new Map<string, WorldModuleProgressRow[]>();
    for (const row of progressRows) {
      const list = byCountry.get(row.country_code) || [];
      list.push(row);
      byCountry.set(row.country_code, list);
    }

    const medalsByCountry = new Map<string, WorldMedalRow[]>();
    for (const m of medalRows) {
      const list = medalsByCountry.get(m.country_code) || [];
      list.push(m);
      medalsByCountry.set(m.country_code, list);
    }

    const countries = summaries.map((c) => {
      const prog = byCountry.get(c.code) || [];
      const medals = medalsByCountry.get(c.code) || [];
      const avgAccuracy =
        prog.length > 0
          ? Math.round(
              prog.reduce((s, r) => s + Number(r.accuracy_pct || 0), 0) / prog.length
            )
          : 0;
      const completedCount = prog.length;
      const examRow = prog.find((r) => r.module_type === "final_exam");
      return {
        ...c,
        completedCount,
        progressPct: Math.min(
          100,
          Math.round((completedCount / Math.max(1, c.totalModules)) * 100)
        ),
        avgAccuracy,
        recommendedDifficulty: computeRecommendedDifficulty(prog),
        examAccuracyPct: examRow ? Number(examRow.accuracy_pct || 0) : null,
        medals: medals.map((m) => m.medal_tier),
        completedModuleIds: prog.map((p) => p.module_id),
      };
    });

    const totalCompletedModules = progressRows.length;
    const totalMedals = medalRows.length;
    const globalRecommendedDifficulty = computeRecommendedDifficulty(progressRows);

    return NextResponse.json({
      user,
      countries,
      stats: {
        totalCountries: summaries.length,
        totalModules: summaries.reduce((s, c) => s + c.totalModules, 0),
        totalCompletedModules,
        totalMedals,
        globalRecommendedDifficulty,
      },
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to load World Map catalog." }, { status: 500 });
  }
}
