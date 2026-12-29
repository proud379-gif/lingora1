import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db/sqlite";
import { createLocalSession, mapSqliteProfile } from "@/lib/auth/session";
import { isSuperAdminEmail } from "@/lib/auth/super-admin";
import {
  fetchUserCloudBackupFromFirestore,
  restoreCloudBackupIntoSqlite,
} from "@/lib/db/cloud-backup";
import { verifyFirebaseIdToken } from "@/lib/firebase/verify-id-token";
import { resolveUserSubscriptionState } from "@/lib/subscription/service";

const firebaseLoginSchema = z.object({
  idToken: z.string().min(20, "Missing or invalid Firebase ID token."),
  restoreFromCloud: z.boolean().optional().default(true),
  forceCloudRestore: z.boolean().optional().default(false),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = firebaseLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid authentication request." },
        { status: 400 }
      );
    }

    const claims = await verifyFirebaseIdToken(parsed.data.idToken);
    const db = getDb();

    // Prevent duplicate user profiles by checking firebase_uid first, then email
    let existing = db
      .prepare(`SELECT * FROM profiles WHERE firebase_uid = ?`)
      .get(claims.uid) as Record<string, unknown> | undefined;

    if (!existing) {
      existing = db
        .prepare(`SELECT * FROM profiles WHERE LOWER(email) = LOWER(?)`)
        .get(claims.email) as Record<string, unknown> | undefined;
    }

    const hadPriorLocalProfile = Boolean(existing);
    const localLooksEmpty =
      !existing ||
      Number(existing.total_xp || 0) === 0 ||
      !Boolean(existing.onboarding_completed);

    let userId: string;

    if (existing) {
      if (Boolean(existing.is_suspended)) {
        return NextResponse.json(
          { error: "This account has been suspended. Contact support for assistance." },
          { status: 403 }
        );
      }

      userId = String(existing.id);
      const shouldBeAdmin =
        existing.role === "admin" || isSuperAdminEmail(claims.email);

      // Preserve existing learning progress, XP, streaks, role, and custom name/avatar
      db.prepare(
        `UPDATE profiles
         SET firebase_uid = COALESCE(firebase_uid, ?),
             full_name = CASE WHEN full_name IS NULL OR TRIM(full_name) = '' THEN ? ELSE full_name END,
             avatar_url = CASE WHEN avatar_url IS NULL OR TRIM(avatar_url) = '' THEN ? ELSE avatar_url END,
             auth_provider = CASE WHEN auth_provider = 'email' THEN 'google' ELSE auth_provider END,
             role = CASE WHEN ? = 1 THEN 'admin' ELSE role END,
             email_verified_at = COALESCE(email_verified_at, datetime('now')),
             updated_at = datetime('now')
         WHERE id = ?`
      ).run(
        claims.uid,
        claims.name,
        claims.picture,
        shouldBeAdmin ? 1 : 0,
        userId
      );
    } else {
      userId = crypto.randomUUID();
      const initialRole = isSuperAdminEmail(claims.email) ? "admin" : "learner";
      db.exec("BEGIN TRANSACTION");
      try {
        db.prepare(
          `INSERT INTO profiles (
             id, email, full_name, avatar_url, firebase_uid, auth_provider,
             role, email_verified_at, active_language_id, active_cefr_level, onboarding_completed
           ) VALUES (?, ?, ?, ?, ?, 'google', ?, datetime('now'), 'lang-en', 'A1', 0)`
        ).run(userId, claims.email.toLowerCase(), claims.name, claims.picture, claims.uid, initialRole);

        db.prepare(
          `INSERT INTO subscriptions (id, user_id, plan_code, status, provider)
           VALUES (?, ?, 'free', 'active', 'stripe')`
        ).run(crypto.randomUUID(), userId);

        db.prepare(
          `INSERT INTO notifications (id, user_id, kind, title, body)
           VALUES (?, ?, 'welcome', 'Welcome to Lingora', 'Complete your CEFR profile setup to start learning.')`
        ).run(crypto.randomUUID(), userId);

        db.exec("COMMIT");
      } catch (err) {
        db.exec("ROLLBACK");
        throw err;
      }
    }

    let restoredFromCloud = false;
    if (
      parsed.data.restoreFromCloud !== false &&
      (parsed.data.forceCloudRestore || !hadPriorLocalProfile || localLooksEmpty)
    ) {
      const cloudBackup = await fetchUserCloudBackupFromFirestore(claims.uid, parsed.data.idToken);
      if (cloudBackup) {
        restoreCloudBackupIntoSqlite(db, userId, cloudBackup);
        restoredFromCloud = true;
      }
    }

    await createLocalSession(userId, true, req);
    const profileRow = db
      .prepare(`SELECT * FROM profiles WHERE id = ?`)
      .get(userId) as Record<string, unknown>;
    const subState = resolveUserSubscriptionState(db, userId);

    return NextResponse.json(
      {
        ok: true,
        restoredFromCloud,
        user: mapSqliteProfile(profileRow, subState),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Firebase authentication failed.";
    if (message === "FIREBASE_PROJECT_NOT_CONFIGURED") {
      return NextResponse.json(
        {
          error:
            "Firebase Project ID is not configured on the server. Set NEXT_PUBLIC_FIREBASE_PROJECT_ID in .env.local.",
        },
        { status: 503 }
      );
    }
    return NextResponse.json({ error: message }, { status: 401 });
  }
}
