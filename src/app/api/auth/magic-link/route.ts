import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db/sqlite";
import { createSupabaseServerClient } from "@/lib/db/supabase";
import { hashToken } from "@/lib/auth/session";
import { getAppUrl, isSupabaseConfigured } from "@/lib/env";

const magicLinkSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").toLowerCase(),
  fullName: z.string().trim().min(2).max(80).optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = magicLinkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email address." },
        { status: 400 }
      );
    }

    const { email, fullName } = parsed.data;

    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (!supabase) {
        return NextResponse.json({ error: "Supabase client unavailable." }, { status: 500 });
      }
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: `${getAppUrl(req)}/api/auth/callback?next=/dashboard`,
          data: fullName ? { full_name: fullName } : undefined,
        },
      });
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json({
        ok: true,
        emailSent: true,
        message: "A sign-in link has been sent to your email inbox.",
      });
    }

    const db = getDb();
    const existingProfile = db
      .prepare(`SELECT id, is_suspended FROM profiles WHERE email = ?`)
      .get(email) as { id: string; is_suspended: number } | undefined;

    if (existingProfile && Boolean(existingProfile.is_suspended)) {
      return NextResponse.json(
        { error: "This account has been suspended. Contact support for assistance." },
        { status: 403 }
      );
    }

    const rawToken = crypto.randomBytes(24).toString("hex");
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    db.prepare(
      `INSERT INTO magic_login_tokens (id, email, full_name, token_hash, expires_at)
       VALUES (?, ?, ?, ?, ?)`
    ).run(crypto.randomUUID(), email, fullName ?? null, tokenHash, expiresAt);

    const magicPath = `/magic-login?token=${rawToken}`;
    const magicFullUrl = `${getAppUrl(req)}${magicPath}`;

    const resendKey = process.env.RESEND_API_KEY;
    const emailFrom = process.env.EMAIL_FROM || "LINGORA <no-reply@lingora.app>";

    if (resendKey) {
      const mailRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: emailFrom,
          to: [email],
          subject: "Your LINGORA sign-in link",
          html: `
            <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#182033;">
              <h2 style="margin:0 0 12px;">Sign in to LINGORA</h2>
              <p style="margin:0 0 20px;color:#7B8498;">Click the secure link below to sign in. This link expires in 15 minutes.</p>
              <a href="${magicFullUrl}" style="display:inline-block;background:#4263EB;color:#FFFFFF;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600;">
                Sign in to LINGORA
              </a>
              <p style="margin:20px 0 0;font-size:12px;color:#7B8498;">If you did not request this link, you can safely ignore this email.</p>
            </div>
          `,
        }),
      });

      if (!mailRes.ok) {
        const errText = await mailRes.text();
        return NextResponse.json(
          { error: `Email delivery failed: ${errText}` },
          { status: 502 }
        );
      }

      return NextResponse.json({
        ok: true,
        emailSent: true,
        message: "Sign-in link sent! Check your email inbox and click the link to continue.",
      });
    }

    const allowPreview =
      process.env.NODE_ENV !== "production" ||
      process.env.LINGORA_ALLOW_LOCAL_MAGIC_LINK_PREVIEW === "true";

    if (!allowPreview) {
      return NextResponse.json(
        {
          error:
            "Email delivery is not configured on this server. Set RESEND_API_KEY (or Supabase Auth) to send login links.",
        },
        { status: 503 }
      );
    }

    return NextResponse.json({
      ok: true,
      emailSent: false,
      message:
        "One-time sign-in link generated in local preview mode. Set RESEND_API_KEY in .env.local to send real emails to user inboxes.",
      devMagicLinkUrl: magicPath,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to issue login link." },
      { status: 500 }
    );
  }
}
