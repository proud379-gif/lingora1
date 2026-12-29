import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { getDb } from "@/lib/db/sqlite";
import { createSupabaseServerClient } from "@/lib/db/supabase";
import { createLocalSession, mapSqliteProfile } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/env";
import { resolveUserSubscriptionState } from "@/lib/subscription/service";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").toLowerCase(),
  password: z.string().min(1, "Password is required."),
  rememberMe: z.boolean().optional().default(true),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid login credentials." },
        { status: 400 }
      );
    }

    const { email, password, rememberMe } = parsed.data;

    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (!supabase) {
        return NextResponse.json({ error: "Supabase client unavailable." }, { status: 500 });
      }
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error || !data.user) {
        return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
      }
      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", data.user.id)
        .single();
      return NextResponse.json({ user: profile });
    }

    const db = getDb();
    const row = db
      .prepare(
        `SELECT p.*, c.password_hash
         FROM profiles p
         JOIN auth_credentials c ON c.user_id = p.id
         WHERE LOWER(p.email) = LOWER(?)`
      )
      .get(email) as (Record<string, unknown> & { password_hash: string }) | undefined;

    if (!row) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    if (Boolean(row.is_suspended)) {
      return NextResponse.json(
        { error: "This account has been suspended. Contact support for assistance." },
        { status: 403 }
      );
    }

    const passwordMatches = await bcrypt.compare(password, row.password_hash);
    if (!passwordMatches) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    await createLocalSession(String(row.id), rememberMe, req);
    const subState = resolveUserSubscriptionState(db, String(row.id));
    return NextResponse.json(
      { user: mapSqliteProfile(row, subState) },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Authentication error." },
      { status: 500 }
    );
  }
}
