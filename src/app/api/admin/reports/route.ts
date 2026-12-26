import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";

const updateReportSchema = z.object({
  reportId: z.string().min(1),
  status: z.enum(["open", "reviewing", "resolved", "dismissed"]),
});

export async function GET() {
  try {
    await requireAdmin();
    const db = getDb();
    const reports = db
      .prepare(
        `SELECT r.*, p.full_name as reporter_name, p.email as reporter_email
         FROM moderation_reports r
         JOIN profiles p ON p.id = r.reporter_id
         ORDER BY CASE r.status WHEN 'open' THEN 0 WHEN 'reviewing' THEN 1 ELSE 2 END, r.created_at DESC`
      )
      .all();

    return NextResponse.json({ reports });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to load reports." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const admin = await requireAdmin();
    const body = await req.json();
    const parsed = updateReportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid report status update." }, { status: 400 });
    }

    const db = getDb();
    db.prepare(
      `UPDATE moderation_reports
       SET status = ?, reviewed_by = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(parsed.data.status, admin.id, parsed.data.reportId);

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to update report." }, { status: 500 });
  }
}
