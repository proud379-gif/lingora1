import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { getDb } from "@/lib/db/sqlite";
import { hashToken } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/db/supabase";
import { isSupabaseConfigured } from "@/lib/env";

const resetSchema = z
  .object({
    token: z.string().min(10, "Invalid or missing reset token.").optional(),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .regex(/[A-Z]/, "Password must contain at least one uppercase letter.")
      .regex(/[0-9]/, "Password must contain at least one number."),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = resetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }

    const { token, password } = parsed.data;

    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (!supabase) {
        return NextResponse.json({ error: "Supabase client unavailable." }, { status: 500 });
      }
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json({ ok: true, message: "Password updated successfully." });
    }

    if (!token) {
      return NextResponse.json({ error: "Reset token is required." }, { status: 400 });
    }

    const db = getDb();
    const tokenHash = hashToken(token);
    const tokenRow = db
      .prepare(
        `SELECT id, user_id, expires_at, used_at
         FROM auth_tokens
         WHERE token_hash = ? AND kind = 'reset_password'`
      )
      .get(tokenHash) as
      | { id: string; user_id: string; expires_at: string; used_at: string | null }
      | undefined;

    if (!tokenRow || tokenRow.used_at || new Date(tokenRow.expires_at).getTime() <= Date.now()) {
      return NextResponse.json({ error: "This reset link is invalid or has expired." }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    db.exec("BEGIN TRANSACTION");
    try {
      db.prepare(`UPDATE auth_credentials SET password_hash = ?, updated_at = datetime('now') WHERE user_id = ?`).run(
        passwordHash,
        tokenRow.user_id
      );
      db.prepare(`UPDATE auth_tokens SET used_at = datetime('now') WHERE id = ?`).run(tokenRow.id);
      db.prepare(`DELETE FROM sessions WHERE user_id = ?`).run(tokenRow.user_id);
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    return NextResponse.json({ ok: true, message: "Password has been reset. You can now sign in." });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Password reset failed." },
      { status: 500 }
    );
  }
}
