import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";
import { getWorldModule } from "@/lib/world-map/catalog";

const draftSchema = z.object({
  countryCode: z.string().min(2).max(10),
  moduleId: z.string().min(2).max(120),
  data: z.record(z.string(), z.unknown()),
});

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const parsed = draftSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid draft payload." }, { status: 400 });
    }

    const found = getWorldModule(parsed.data.countryCode, parsed.data.moduleId);
    if (!found) {
      return NextResponse.json({ error: "Module not found." }, { status: 404 });
    }

    const db = getDb();
    db.prepare(
      `INSERT INTO world_map_drafts (id, user_id, country_code, module_id, response_json, updated_at)
       VALUES (?, ?, ?, ?, ?, datetime('now'))
       ON CONFLICT (user_id, country_code, module_id) DO UPDATE SET
         response_json = excluded.response_json,
         updated_at = datetime('now')`
    ).run(
      crypto.randomUUID(),
      user.id,
      found.track.code,
      found.module.id,
      JSON.stringify(parsed.data.data)
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to save draft." }, { status: 500 });
  }
}
