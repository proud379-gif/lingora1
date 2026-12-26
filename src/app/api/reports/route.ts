import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";

const reportSchema = z.object({
  targetType: z.enum(["lesson", "vocabulary", "user", "other"]),
  targetId: z.string().min(1).max(100),
  reason: z.string().trim().min(3).max(120),
  details: z.string().trim().max(1000).optional().default(""),
});

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const parsed = reportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }

    const db = getDb();
    const reportId = crypto.randomUUID();
    db.prepare(
      `INSERT INTO moderation_reports (id, reporter_id, target_type, target_id, reason, details, status)
       VALUES (?, ?, ?, ?, ?, ?, 'open')`
    ).run(
      reportId,
      user.id,
      parsed.data.targetType,
      parsed.data.targetId,
      parsed.data.reason,
      parsed.data.details
    );

    return NextResponse.json({ ok: true, reportId }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to submit report." }, { status: 500 });
  }
}
