import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { isSuperAdminEmail } from "@/lib/auth/super-admin";
import { recordAdminActivityLog } from "@/lib/admin/activity-log";
import { getDb } from "@/lib/db/sqlite";

const updateUserSchema = z.object({
  userId: z.string().min(1),
  role: z.enum(["learner", "admin"]).optional(),
  subscriptionTier: z.enum(["free", "pro"]).optional(),
  isSuspended: z.boolean().optional(),
});

export async function GET() {
  try {
    await requireAdmin();
    const db = getDb();

    const rawUsers = db
      .prepare(
        `SELECT p.id, p.email, p.full_name, p.avatar_url, p.auth_provider, p.firebase_uid,
                p.role, p.active_cefr_level, p.total_xp, p.weekly_xp, p.current_streak,
                p.onboarding_completed, p.last_activity_date, p.subscription_tier, p.is_suspended,
                p.created_at, lg.name as language_name, lg.code as language_code,
                (SELECT COUNT(*) FROM user_progress up WHERE up.user_id = p.id AND up.status = 'completed') as cefr_lessons_completed,
                (SELECT COUNT(*) FROM user_adventure_progress uap WHERE uap.user_id = p.id) as adventure_stages_completed,
                (SELECT COALESCE(SUM(uap.xp_earned), 0) FROM user_adventure_progress uap WHERE uap.user_id = p.id) as adventure_xp
         FROM profiles p
         LEFT JOIN languages lg ON lg.id = p.active_language_id
         ORDER BY p.total_xp DESC, p.created_at DESC`
      )
      .all() as Array<Record<string, unknown>>;

    const advBreakdownRows = db
      .prepare(
        `SELECT user_id, language_code, COUNT(*) as stages_count, SUM(xp_earned) as xp_sum
         FROM user_adventure_progress
         GROUP BY user_id, language_code`
      )
      .all() as Array<{
      user_id: string;
      language_code: string;
      stages_count: number;
      xp_sum: number;
    }>;

    const breakdownByUser = new Map<
      string,
      Array<{ languageCode: string; stagesCount: number; xpEarned: number }>
    >();

    for (const row of advBreakdownRows) {
      const list = breakdownByUser.get(row.user_id) || [];
      list.push({
        languageCode: row.language_code,
        stagesCount: Number(row.stages_count || 0),
        xpEarned: Number(row.xp_sum || 0),
      });
      breakdownByUser.set(row.user_id, list);
    }

    const users = rawUsers.map((u) => ({
      ...u,
      adventure_breakdown: breakdownByUser.get(String(u.id)) || [],
    }));

    return NextResponse.json({ users });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to load users." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const admin = await requireAdmin();
    const body = await req.json();
    const parsed = updateUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }

    const { userId, role, subscriptionTier, isSuspended } = parsed.data;
    const db = getDb();
    const targetRow = db
      .prepare(`SELECT id, email, role FROM profiles WHERE id = ?`)
      .get(userId) as { id: string; email: string; role: string } | undefined;

    if (!targetRow) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }
    if (userId === admin.id && isSuspended) {
      return NextResponse.json({ error: "You cannot suspend your own administrator account." }, { status: 400 });
    }
    if (role === "learner" && isSuperAdminEmail(targetRow.email)) {
      return NextResponse.json(
        { error: "Super Admin bootstrap accounts cannot be demoted to learner." },
        { status: 400 }
      );
    }

    db.exec("BEGIN TRANSACTION");
    try {
      db.prepare(
        `UPDATE profiles
         SET role = COALESCE(?, role),
             subscription_tier = COALESCE(?, subscription_tier),
             is_suspended = COALESCE(?, is_suspended),
             updated_at = datetime('now')
         WHERE id = ?`
      ).run(
        role ?? null,
        subscriptionTier ?? null,
        isSuspended === undefined ? null : isSuspended ? 1 : 0,
        userId
      );

      if (subscriptionTier) {
        db.prepare(
          `UPDATE subscriptions
           SET plan_code = ?, status = 'active', provider = 'manual', updated_at = datetime('now')
           WHERE user_id = ?`
        ).run(subscriptionTier === "pro" ? "pro_monthly" : "free", userId);
      }

      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    const changeParts: string[] = [];
    if (role) changeParts.push(`role -> ${role}`);
    if (subscriptionTier) changeParts.push(`tier -> ${subscriptionTier}`);
    if (isSuspended !== undefined) changeParts.push(`suspended -> ${isSuspended}`);
    if (changeParts.length > 0) {
      recordAdminActivityLog(db, {
        adminUserId: admin.id,
        action: role ? "role_change" : isSuspended !== undefined ? "suspend_change" : "tier_change",
        targetUserId: userId,
        entityId: userId,
        summary: `อัปเดตบัญชี ${targetRow.email}: ${changeParts.join(", ")}`,
        details: { role, subscriptionTier, isSuspended },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to update user." }, { status: 500 });
  }
}
