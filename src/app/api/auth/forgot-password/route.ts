import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db/sqlite";
import { createSupabaseServerClient } from "@/lib/db/supabase";
import { hashToken } from "@/lib/auth/session";
import { getAppUrl, isSupabaseConfigured } from "@/lib/env";

const forgotSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").toLowerCase(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = forgotSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }

    const { email } = parsed.data;

    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${getAppUrl(req)}/reset-password`,
        });
      }
      return NextResponse.json({
        ok: true,
        message: "If an account exists for that email, a password reset link has been sent.",
      });
    }

    const db = getDb();
    const profile = db.prepare(`SELECT id FROM profiles WHERE email = ?`).get(email) as
      | { id: string }
      | undefined;

    let devResetUrl: string | undefined;

    if (profile) {
      const rawToken = crypto.randomBytes(24).toString("hex");
      const tokenHash = hashToken(rawToken);
      const expiresAt = new Date(Date.now() + 3600 * 1000).toISOString();

      db.prepare(
        `INSERT INTO auth_tokens (id, user_id, token_hash, kind, expires_at)
         VALUES (?, ?, ?, 'reset_password', ?)`
      ).run(crypto.randomUUID(), profile.id, tokenHash, expiresAt);

      if (process.env.NODE_ENV !== "production" && !process.env.RESEND_API_KEY) {
        devResetUrl = `/reset-password?token=${rawToken}`;
      }
    }

    return NextResponse.json({
      ok: true,
      message: "If an account exists for that email, a password reset link has been issued.",
      devResetUrl,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Request failed." },
      { status: 500 }
    );
  }
}
