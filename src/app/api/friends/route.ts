import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";

export const dynamic = "force-dynamic";

const SEEDED_DEMO_IDS = [
  "usr-admin-01",
  "usr-learner-01",
  "usr-peer-02",
  "usr-peer-03",
  "usr-peer-04",
];

const inviteSchema = z.object({
  email: z.string().trim().email("Enter a valid learner email address.").toLowerCase(),
});

const respondSchema = z.object({
  friendshipId: z.string().min(1),
  action: z.enum(["accept", "decline", "remove"]),
});

export async function GET() {
  try {
    const user = await requireUser();
    const db = getDb();

    const demoPlaceholders = SEEDED_DEMO_IDS.map(() => "?").join(", ");

    const rows = db
      .prepare(
        `SELECT f.*,
                CASE WHEN f.requester_id = ? THEN f.addressee_id ELSE f.requester_id END as peer_id
         FROM friendships f
         WHERE (f.requester_id = ? OR f.addressee_id = ?)
         ORDER BY f.updated_at DESC`
      )
      .all(user.id, user.id, user.id) as Array<Record<string, unknown>>;

    const demoSet = new Set(SEEDED_DEMO_IDS);
    const enriched = rows
      .filter((row) => !demoSet.has(String(row.peer_id)))
      .map((row) => {
        const peer = db
          .prepare(
            `SELECT id, full_name, avatar_url, email, total_xp, weekly_xp, current_streak, active_cefr_level, privacy_public_profile
             FROM profiles WHERE id = ?`
          )
          .get(String(row.peer_id)) as Record<string, unknown> | undefined;

        return {
          id: row.id,
          requester_id: row.requester_id,
          addressee_id: row.addressee_id,
          status: row.status,
          direction: row.requester_id === user.id ? "outgoing" : "incoming",
          created_at: row.created_at,
          peer: peer
            ? {
                id: peer.id,
                full_name: peer.full_name,
                avatar_url: peer.avatar_url ? String(peer.avatar_url) : null,
                email: peer.privacy_public_profile ? peer.email : "Private email",
                total_xp: Number(peer.total_xp || 0),
                weekly_xp: Number(peer.weekly_xp || 0),
                current_streak: Number(peer.current_streak || 0),
                active_cefr_level: peer.active_cefr_level,
              }
            : null,
        };
      });

    const suggestedLearners = db
      .prepare(
        `SELECT id, full_name, avatar_url, email, total_xp, weekly_xp, active_cefr_level
         FROM profiles
         WHERE id <> ?
           AND id NOT IN (${demoPlaceholders})
           AND is_suspended = 0
           AND privacy_allow_friend_requests = 1
           AND id NOT IN (
             SELECT CASE WHEN requester_id = ? THEN addressee_id ELSE requester_id END
             FROM friendships WHERE requester_id = ? OR addressee_id = ?
           )
         ORDER BY weekly_xp DESC, created_at DESC
         LIMIT 6`
      )
      .all(user.id, ...SEEDED_DEMO_IDS, user.id, user.id, user.id);

    return NextResponse.json({
      friendships: enriched,
      suggestedLearners,
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to load friends." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const parsed = inviteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }

    const db = getDb();
    const target = db
      .prepare(`SELECT id, full_name, privacy_allow_friend_requests, is_suspended FROM profiles WHERE email = ?`)
      .get(parsed.data.email) as
      | { id: string; full_name: string; privacy_allow_friend_requests: number; is_suspended: number }
      | undefined;

    if (!target || target.is_suspended) {
      return NextResponse.json({ error: "No active learner found with that email." }, { status: 404 });
    }
    if (target.id === user.id) {
      return NextResponse.json({ error: "You cannot send a friend invitation to yourself." }, { status: 400 });
    }
    if (!target.privacy_allow_friend_requests) {
      return NextResponse.json({ error: "This learner has disabled incoming friend requests." }, { status: 403 });
    }

    const existing = db
      .prepare(
        `SELECT id, status FROM friendships
         WHERE (requester_id = ? AND addressee_id = ?) OR (requester_id = ? AND addressee_id = ?)`
      )
      .get(user.id, target.id, target.id, user.id) as { id: string; status: string } | undefined;

    if (existing) {
      return NextResponse.json(
        { error: `A connection already exists (${existing.status}).` },
        { status: 409 }
      );
    }

    const friendshipId = crypto.randomUUID();
    db.prepare(
      `INSERT INTO friendships (id, requester_id, addressee_id, status) VALUES (?, ?, ?, 'pending')`
    ).run(friendshipId, user.id, target.id);

    db.prepare(
      `INSERT INTO notifications (id, user_id, kind, title, body)
       VALUES (?, ?, 'social', 'New study connection request', ?)`
    ).run(crypto.randomUUID(), target.id, `${user.full_name} invited you to connect on Lingora.`);

    return NextResponse.json({ ok: true, friendshipId, targetName: target.full_name }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to send friend invitation." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const parsed = respondSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid friendship action." }, { status: 400 });
    }

    const db = getDb();
    const row = db
      .prepare(`SELECT * FROM friendships WHERE id = ?`)
      .get(parsed.data.friendshipId) as
      | { id: string; requester_id: string; addressee_id: string }
      | undefined;

    if (!row || (row.requester_id !== user.id && row.addressee_id !== user.id)) {
      return NextResponse.json({ error: "Friendship record not found." }, { status: 404 });
    }

    if (parsed.data.action === "remove") {
      db.prepare(`DELETE FROM friendships WHERE id = ?`).run(row.id);
      return NextResponse.json({ ok: true });
    }

    if (row.addressee_id !== user.id) {
      return NextResponse.json({ error: "Only the recipient can accept or decline this request." }, { status: 403 });
    }

    const nextStatus = parsed.data.action === "accept" ? "accepted" : "declined";
    db.prepare(`UPDATE friendships SET status = ?, updated_at = datetime('now') WHERE id = ?`).run(
      nextStatus,
      row.id
    );

    return NextResponse.json({ ok: true, status: nextStatus });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to update friendship." }, { status: 500 });
  }
}
