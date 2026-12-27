import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";
import { consumeUserHearts, syncAndGetUserHearts } from "@/lib/gamification/hearts-db";

export const dynamic = "force-dynamic";

const heartsActionSchema = z.object({
  action: z.enum(["sync", "consume"]).default("sync"),
});

export async function GET() {
  try {
    const user = await requireUser();
    const db = getDb();
    const state = syncAndGetUserHearts(db, user.id);
    return NextResponse.json(
      { ok: true, ...state },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to load hearts." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => ({}));
    const parsed = heartsActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid hearts action." }, { status: 400 });
    }

    const db = getDb();

    if (parsed.data.action === "consume") {
      const { state, heartsLost } = consumeUserHearts(db, user.id, 1);
      return NextResponse.json(
        { ok: true, heartLost: heartsLost > 0, heartsLost, ...state },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const state = syncAndGetUserHearts(db, user.id);
    return NextResponse.json(
      { ok: true, ...state },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to update hearts." }, { status: 500 });
  }
}
