import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";
import { buildUserProgressSnapshot } from "@/lib/db/cloud-backup";

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const db = getDb();
    const snapshot = buildUserProgressSnapshot(db, user.id);
    if (!snapshot) {
      return NextResponse.json({ error: "Profile not found." }, { status: 404 });
    }

    const url = new URL(req.url);
    const compact = url.searchParams.get("compact") === "1";
    const safeSnapshot =
      compact &&
      snapshot.avatarUrl &&
      snapshot.avatarUrl.startsWith("data:") &&
      snapshot.avatarUrl.length > 120_000
        ? { ...snapshot, avatarUrl: null }
        : snapshot;

    return NextResponse.json(
      { ok: true, snapshot: safeSnapshot },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to build progress snapshot." },
      { status: 500 }
    );
  }
}
