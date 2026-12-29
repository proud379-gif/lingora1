import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db/sqlite";
import { createSupabaseServerClient } from "@/lib/db/supabase";
import { getSessionSecret, isSecureRequest, isSupabaseConfigured } from "@/lib/env";
import { isSuperAdminEmail } from "@/lib/auth/super-admin";
import { computeHeartsState, MAX_HEARTS } from "@/lib/gamification/hearts";
import { getFrameOption } from "@/lib/subscription/plans";
import { resolveUserSubscriptionState } from "@/lib/subscription/service";
import type { UserProfile } from "@/types/lingora";

const SESSION_COOKIE_NAME = "lingora_session";

function signPayload(payload: string): string {
  const hmac = crypto.createHmac("sha256", getSessionSecret());
  hmac.update(payload);
  return hmac.digest("base64url");
}

export function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function mapSqliteProfile(
  row: Record<string, unknown>,
  subState?: ReturnType<typeof resolveUserSubscriptionState>
): UserProfile {
  let goals: string[] = ["conversation"];
  try {
    goals = JSON.parse(String(row.learning_goals || '["conversation"]'));
  } catch {
    goals = ["conversation"];
  }
  let learningLangs: string[] = row.active_language_id ? [String(row.active_language_id)] : ["lang-en"];
  try {
    if (row.learning_languages) {
      const parsedLangs = JSON.parse(String(row.learning_languages));
      if (Array.isArray(parsedLangs) && parsedLangs.length > 0) {
        learningLangs = parsedLangs.map(String);
      }
    }
  } catch {
    // Keep active_language_id fallback
  }
  const resolvedEmail = String(row.email);
  const resolvedRole =
    row.role === "admin" || isSuperAdminEmail(resolvedEmail) ? "admin" : "learner";
  const heartsState = computeHeartsState(
    row.hearts === undefined ? MAX_HEARTS : (row.hearts as number | null),
    row.hearts_updated_at ? String(row.hearts_updated_at) : null
  );
  const hasPremiumRewards = subState
    ? subState.entitlements.hasPremiumRewards
    : row.subscription_tier === "pro";
  const hasExamPrep = subState
    ? subState.entitlements.hasExamPrep
    : row.subscription_tier === "pro";
  const hasAiConversation = subState
    ? subState.entitlements.hasAiConversation
    : row.subscription_tier === "pro";
  const activePlanCode = subState
    ? subState.entitlements.effectivePlanCode
    : row.subscription_tier === "pro"
    ? "ai_conversation"
    : "free";

  return {
    id: String(row.id),
    email: resolvedEmail,
    full_name: String(row.full_name),
    avatar_url: row.avatar_url ? String(row.avatar_url) : null,
    firebase_uid: row.firebase_uid ? String(row.firebase_uid) : null,
    auth_provider: row.auth_provider ? String(row.auth_provider) : "email",
    role: resolvedRole,
    isAdmin: resolvedRole === "admin",
    email_verified_at: row.email_verified_at ? String(row.email_verified_at) : null,
    preferred_interface_language: String(row.preferred_interface_language || "en"),
    active_language_id: row.active_language_id ? String(row.active_language_id) : null,
    learning_languages: learningLangs,
    active_cefr_level: (row.active_cefr_level as UserProfile["active_cefr_level"]) || "A1",
    daily_goal_minutes: Number(row.daily_goal_minutes || 15),
    learning_goals: Array.isArray(goals) ? goals : ["conversation"],
    onboarding_completed: Boolean(row.onboarding_completed),
    total_xp: Number(row.total_xp || 0),
    weekly_xp: Number(row.weekly_xp || 0),
    current_streak: Number(row.current_streak || 0),
    longest_streak: Number(row.longest_streak || 0),
    last_activity_date: row.last_activity_date ? String(row.last_activity_date) : null,
    hearts: heartsState.hearts,
    max_hearts: heartsState.maxHearts,
    hearts_updated_at: heartsState.heartsUpdatedAt,
    privacy_public_profile: Boolean(row.privacy_public_profile),
    privacy_show_on_leaderboard: Boolean(row.privacy_show_on_leaderboard),
    privacy_allow_friend_requests: Boolean(row.privacy_allow_friend_requests),
    subscription_tier: subState
      ? subState.entitlements.isPaid
        ? "pro"
        : "free"
      : row.subscription_tier === "pro"
      ? "pro"
      : "free",
    active_plan_code: activePlanCode,
    active_frame: (() => {
      const rawFrame = row.active_frame ? String(row.active_frame) : "none";
      if (hasPremiumRewards) return rawFrame;
      if (rawFrame.startsWith("ai:")) return "none";
      return getFrameOption(rawFrame).requiresPremium ? "none" : rawFrame;
    })(),
    active_frame_image:
      hasPremiumRewards && row.active_frame && String(row.active_frame).startsWith("ai:") && row.active_frame_image
        ? String(row.active_frame_image)
        : null,
    active_theme: hasPremiumRewards && row.active_theme ? String(row.active_theme) : "default",
    active_medal: hasPremiumRewards && row.active_medal ? String(row.active_medal) : "none",
    has_premium_rewards: hasPremiumRewards,
    has_exam_prep: hasExamPrep,
    has_ai_conversation: hasAiConversation,
    is_suspended: Boolean(row.is_suspended),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

export async function createLocalSession(
  userId: string,
  rememberMe: boolean,
  req?: Request
): Promise<void> {
  const db = getDb();
  const sessionId = crypto.randomUUID();
  const maxAgeDays = rememberMe ? 30 : 7;
  const expiresMs = Date.now() + maxAgeDays * 86400 * 1000;
  const expiresAt = new Date(expiresMs).toISOString();

  db.prepare(
    `INSERT INTO sessions (id, user_id, expires_at, remember_me) VALUES (?, ?, ?, ?)`
  ).run(sessionId, userId, expiresAt, rememberMe ? 1 : 0);

  const payload = Buffer.from(
    JSON.stringify({ sid: sessionId, uid: userId, exp: expiresMs, rem: rememberMe ? 1 : 0 })
  ).toString("base64url");
  const signature = signPayload(payload);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, `${payload}.${signature}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureRequest(req),
    path: "/",
    maxAge: maxAgeDays * 86400,
  });
}

export async function destroyLocalSession(req?: Request): Promise<void> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (raw) {
    const [payload] = raw.split(".");
    try {
      const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { sid?: string };
      if (parsed.sid) {
        const db = getDb();
        db.prepare(`DELETE FROM sessions WHERE id = ?`).run(parsed.sid);
      }
    } catch {
      // Ignore malformed cookie during logout
    }
  }
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureRequest(req),
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentUser(): Promise<UserProfile | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data: authData } = await supabase.auth.getUser();
      if (!authData.user) return null;
      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", authData.user.id)
        .single();
      if (profile && !profile.is_suspended) {
        return profile as UserProfile;
      }
      return null;
    }
  }

  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!raw || !raw.includes(".")) return null;

  const [payload, signature] = raw.split(".");
  const expected = signPayload(payload);
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      sid?: string;
      uid?: string;
      exp?: number;
      rem?: number;
    };
    if (!parsed.sid || !parsed.uid) return null;

    const db = getDb();
    const sessionRow = db
      .prepare(
        `SELECT id, user_id, expires_at, remember_me FROM sessions WHERE id = ? AND user_id = ?`
      )
      .get(parsed.sid, parsed.uid) as
      | { id: string; user_id: string; expires_at: string; remember_me: number }
      | undefined;

    if (!sessionRow) return null;
    const expiresAtMs = new Date(sessionRow.expires_at).getTime();
    const nowMs = Date.now();
    if (expiresAtMs <= nowMs) {
      db.prepare(`DELETE FROM sessions WHERE id = ?`).run(sessionRow.id);
      return null;
    }

    // Sliding session renewal: extend persistent sessions smoothly on active visits
    const isRemembered = Number(sessionRow.remember_me ?? parsed.rem ?? 1) === 1;
    const renewThresholdMs = isRemembered ? 20 * 86400 * 1000 : 5 * 86400 * 1000;
    if (expiresAtMs - nowMs < renewThresholdMs) {
      const targetDays = isRemembered ? 30 : 7;
      const nextExpiresMs = nowMs + targetDays * 86400 * 1000;
      const nextExpiresAt = new Date(nextExpiresMs).toISOString();
      db.prepare(`UPDATE sessions SET expires_at = ? WHERE id = ?`).run(
        nextExpiresAt,
        sessionRow.id
      );

      // Refresh browser cookie maxAge when called inside a mutable Route Handler context
      try {
        const nextPayload = Buffer.from(
          JSON.stringify({
            sid: sessionRow.id,
            uid: sessionRow.user_id,
            exp: nextExpiresMs,
            rem: isRemembered ? 1 : 0,
          })
        ).toString("base64url");
        const nextSignature = signPayload(nextPayload);
        const cookieStore = await cookies();
        cookieStore.set(SESSION_COOKIE_NAME, `${nextPayload}.${nextSignature}`, {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: targetDays * 86400,
        });
      } catch {
        // Ignore inside read-only Server Component render contexts
      }
    }

    const profileRow = db
      .prepare(`SELECT * FROM profiles WHERE id = ?`)
      .get(sessionRow.user_id) as Record<string, unknown> | undefined;

    if (!profileRow || Boolean(profileRow.is_suspended)) return null;
    if (isSuperAdminEmail(String(profileRow.email)) && profileRow.role !== "admin") {
      db.prepare(`UPDATE profiles SET role = 'admin', updated_at = datetime('now') WHERE id = ?`).run(
        sessionRow.user_id
      );
      profileRow.role = "admin";
    }
    const subState = resolveUserSubscriptionState(db, sessionRow.user_id);
    const refreshedRow = db
      .prepare(`SELECT * FROM profiles WHERE id = ?`)
      .get(sessionRow.user_id) as Record<string, unknown>;
    return mapSqliteProfile(refreshedRow, subState);
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<UserProfile> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}

export async function requireAdmin(): Promise<UserProfile> {
  const user = await requireUser();
  if (user.role !== "admin") {
    throw new Error("FORBIDDEN");
  }
  return user;
}
