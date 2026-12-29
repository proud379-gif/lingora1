import crypto from "node:crypto";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { getDb } from "@/lib/db/sqlite";
import { createSupabaseServerClient } from "@/lib/db/supabase";
import { createLocalSession, hashToken, mapSqliteProfile } from "@/lib/auth/session";
import { isSuperAdminEmail } from "@/lib/auth/super-admin";
import { getAppUrl, isSupabaseConfigured } from "@/lib/env";
import { resolveUserSubscriptionState } from "@/lib/subscription/service";

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name must be at least 2 characters.").max(80),
    email: z.string().trim().email("Enter a valid email address.").toLowerCase(),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .regex(/[A-Z]/, "Password must contain at least one uppercase letter.")
      .regex(/[0-9]/, "Password must contain at least one number."),
    confirmPassword: z.string(),
    acceptTerms: z.literal(true, {
      errorMap: () => ({ message: "You must accept the Terms of Service and Privacy Policy." }),
    }),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration details." },
        { status: 400 }
      );
    }

    const { fullName, email, password } = parsed.data;

    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (!supabase) {
        return NextResponse.json({ error: "Supabase client unavailable." }, { status: 500 });
      }
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: `${getAppUrl(req)}/verify-email`,
        },
      });
      if (error || !data.user) {
        return NextResponse.json({ error: error?.message || "Registration failed." }, { status: 400 });
      }
      await supabase.from("profiles").upsert({
        id: data.user.id,
        email,
        full_name: fullName,
        role: "learner",
        subscription_tier: "free",
      });
      return NextResponse.json({
        user: { id: data.user.id, email, full_name: fullName, onboarding_completed: false },
        requiresEmailVerification: !data.session,
      });
    }

    const db = getDb();
    const existing = db.prepare(`SELECT id FROM profiles WHERE LOWER(email) = LOWER(?)`).get(email);
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }

    const userId = crypto.randomUUID();
    const passwordHash = await bcrypt.hash(password, 10);
    const rawVerifyToken = crypto.randomBytes(24).toString("hex");
    const tokenHash = hashToken(rawVerifyToken);
    const expiresAt = new Date(Date.now() + 24 * 3600 * 1000).toISOString();

    db.exec("BEGIN TRANSACTION");
    try {
      const initialRole = isSuperAdminEmail(email) ? "admin" : "learner";
      db.prepare(
        `INSERT INTO profiles (id, email, full_name, role, active_language_id, active_cefr_level, onboarding_completed)
         VALUES (?, ?, ?, ?, 'lang-en', 'A1', 0)`
      ).run(userId, email, fullName, initialRole);

      db.prepare(`INSERT INTO auth_credentials (user_id, password_hash) VALUES (?, ?)`).run(
        userId,
        passwordHash
      );

      db.prepare(
        `INSERT INTO subscriptions (id, user_id, plan_code, status, provider) VALUES (?, ?, 'free', 'active', 'stripe')`
      ).run(crypto.randomUUID(), userId);

      db.prepare(
        `INSERT INTO auth_tokens (id, user_id, token_hash, kind, expires_at) VALUES (?, ?, ?, 'verify_email', ?)`
      ).run(crypto.randomUUID(), userId, tokenHash, expiresAt);

      db.prepare(
        `INSERT INTO notifications (id, user_id, kind, title, body)
         VALUES (?, ?, 'welcome', 'Welcome to Lingora', 'Complete your learning profile to start your first CEFR lesson.')`
      ).run(crypto.randomUUID(), userId);

      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    await createLocalSession(userId, true, req);

    const profileRow = db.prepare(`SELECT * FROM profiles WHERE id = ?`).get(userId) as Record<string, unknown>;
    const subState = resolveUserSubscriptionState(db, userId);
    const verificationPath = `/verify-email?token=${rawVerifyToken}`;

    return NextResponse.json(
      {
        user: mapSqliteProfile(profileRow, subState),
        verificationUrl: process.env.NODE_ENV !== "production" ? verificationPath : undefined,
      },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to register." },
      { status: 500 }
    );
  }
}
