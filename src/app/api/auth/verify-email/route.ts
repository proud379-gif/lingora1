import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db/sqlite";
import { getCurrentUser, hashToken } from "@/lib/auth/session";

const verifySchema = z.object({
  token: z.string().min(10).optional(),
  action: z.enum(["verify", "resend"]).default("verify"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const db = getDb();

    if (parsed.data.action === "resend") {
      const user = await getCurrentUser();
      if (!user) {
        return NextResponse.json({ error: "Please sign in to resend verification." }, { status: 401 });
      }
      const rawToken = crypto.randomBytes(24).toString("hex");
      const expiresAt = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
      db.prepare(
        `INSERT INTO auth_tokens (id, user_id, token_hash, kind, expires_at)
         VALUES (?, ?, ?, 'verify_email', ?)`
      ).run(crypto.randomUUID(), user.id, hashToken(rawToken), expiresAt);

      return NextResponse.json({
        ok: true,
        message: "Verification link issued.",
        devVerificationUrl:
          process.env.NODE_ENV !== "production" ? `/verify-email?token=${rawToken}` : undefined,
      });
    }

    if (!parsed.data.token) {
      return NextResponse.json({ error: "Verification token is required." }, { status: 400 });
    }

    const tokenRow = db
      .prepare(
        `SELECT id, user_id, expires_at, used_at
         FROM auth_tokens
         WHERE token_hash = ? AND kind = 'verify_email'`
      )
      .get(hashToken(parsed.data.token)) as
      | { id: string; user_id: string; expires_at: string; used_at: string | null }
      | undefined;

    if (!tokenRow || tokenRow.used_at || new Date(tokenRow.expires_at).getTime() <= Date.now()) {
      return NextResponse.json({ error: "Verification link is invalid or expired." }, { status: 400 });
    }

    db.exec("BEGIN TRANSACTION");
    try {
      db.prepare(`UPDATE profiles SET email_verified_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`).run(
        tokenRow.user_id
      );
      db.prepare(`UPDATE auth_tokens SET used_at = datetime('now') WHERE id = ?`).run(tokenRow.id);
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    return NextResponse.json({ ok: true, message: "Your email address is verified." });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Verification failed." },
      { status: 500 }
    );
  }
}
