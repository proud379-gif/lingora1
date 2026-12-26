import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();
    const db = getDb();
    const notifications = db
      .prepare(
        `SELECT id, kind, title, body, is_read, created_at
         FROM notifications
         WHERE user_id = ?
         ORDER BY created_at DESC
         LIMIT 12`
      )
      .all(user.id) as Array<{
      id: string;
      kind: string;
      title: string;
      body: string;
      is_read: number;
      created_at: string;
    }>;

    const unreadCount = notifications.filter((n) => !n.is_read).length;

    return NextResponse.json({
      notifications: notifications.map((n) => ({
        ...n,
        is_read: Boolean(n.is_read),
      })),
      unreadCount,
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to load notifications." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => ({}));
    const db = getDb();

    if (typeof body?.notificationId === "string" && body.notificationId) {
      db.prepare(`UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?`).run(
        body.notificationId,
        user.id
      );
    } else {
      db.prepare(`UPDATE notifications SET is_read = 1 WHERE user_id = ?`).run(user.id);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to update notifications." }, { status: 500 });
  }
}
