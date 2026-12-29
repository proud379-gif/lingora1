import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db/sqlite";
import { createLocalSession, hashToken, mapSqliteProfile } from "@/lib/auth/session";
import { isSuperAdminEmail } from "@/lib/auth/super-admin";
import { resolveUserSubscriptionState } from "@/lib/subscription/service";

const verifyMagicSchema = z.object({
  token: z.string().min(10, "Missing or invalid sign-in token."),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = verifyMagicSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }

    const db = getDb();
    const tokenHash = hashToken(parsed.data.token);
    const tokenRow = db
      .prepare(
        `SELECT id, email, full_name, expires_at, used_at
         FROM magic_login_tokens
         WHERE token_hash = ?`
      )
      .get(tokenHash) as
      | {
          id: string;
          email: string;
          full_name: string | null;
          expires_at: string;
          used_at: string | null;
        }
      | undefined;

    if (!tokenRow || tokenRow.used_at || new Date(tokenRow.expires_at).getTime() <= Date.now()) {
      return NextResponse.json(
        { error: "This sign-in link is invalid or has expired. Request a new link." },
        { status: 400 }
      );
    }

    let userId: string;

    db.exec("BEGIN TRANSACTION");
    try {
      db.prepare(`UPDATE magic_login_tokens SET used_at = datetime('now') WHERE id = ?`).run(
        tokenRow.id
      );

      const existing = db
        .prepare(`SELECT id, is_suspended FROM profiles WHERE LOWER(email) = LOWER(?)`)
        .get(tokenRow.email) as { id: string; is_suspended: number } | undefined;

      if (existing) {
        if (Boolean(existing.is_suspended)) {
          db.exec("ROLLBACK");
          return NextResponse.json(
            { error: "This account has been suspended." },
            { status: 403 }
          );
        }
        userId = existing.id;
        db.prepare(
          `UPDATE profiles
           SET email_verified_at = COALESCE(email_verified_at, datetime('now')),
               role = CASE WHEN ? = 1 THEN 'admin' ELSE role END,
               updated_at = datetime('now')
           WHERE id = ?`
        ).run(isSuperAdminEmail(tokenRow.email) ? 1 : 0, userId);
      } else {
        userId = crypto.randomUUID();
        const initialRole = isSuperAdminEmail(tokenRow.email) ? "admin" : "learner";
        const fallbackName =
          tokenRow.full_name ||
          tokenRow.email
            .split("@")[0]
            .replace(/[._-]+/g, " ")
            .replace(/\b\w/g, (c) => c.toUpperCase());

        db.prepare(
          `INSERT INTO profiles (id, email, full_name, role, email_verified_at, active_language_id, active_cefr_level, onboarding_completed)
           VALUES (?, ?, ?, ?, datetime('now'), 'lang-en', 'A1', 0)`
        ).run(userId, tokenRow.email, fallbackName, initialRole);

        db.prepare(
          `INSERT INTO subscriptions (id, user_id, plan_code, status, provider)
           VALUES (?, ?, 'free', 'active', 'stripe')`
        ).run(crypto.randomUUID(), userId);

        db.prepare(
          `INSERT INTO notifications (id, user_id, kind, title, body)
           VALUES (?, ?, 'welcome', 'Welcome to Lingora', 'Complete your learning setup to begin your CEFR track.')`
        ).run(crypto.randomUUID(), userId);
      }

      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    await createLocalSession(userId, true, req);
    const profileRow = db.prepare(`SELECT * FROM profiles WHERE id = ?`).get(userId) as Record<
      string,
      unknown
    >;
    const subState = resolveUserSubscriptionState(db, userId);

    return NextResponse.json(
      {
        ok: true,
        user: mapSqliteProfile(profileRow, subState),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Magic link verification failed." },
      { status: 500 }
    );
  }
}
