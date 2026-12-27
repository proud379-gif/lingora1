import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";
import { resolveUserSubscriptionState } from "@/lib/subscription/service";

export const dynamic = "force-dynamic";

const cancelSchema = z.object({
  action: z.enum(["cancel_renewal", "cancel_immediate", "resume"]).default("cancel_renewal"),
  grantId: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => ({}));
    const parsed = cancelSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid subscription action." }, { status: 400 });
    }

    const db = getDb();
    const current = resolveUserSubscriptionState(db, user.id);
    const targetGrant = parsed.data.grantId
      ? current.activeGrants.find((g) => g.id === parsed.data.grantId)
      : current.primaryGrant;

    if (!targetGrant) {
      return NextResponse.json(
        { error: "คุณยังไม่มีแพ็กเกจสมาชิกที่กำลังใช้งานอยู่" },
        { status: 400 }
      );
    }

    if (parsed.data.action === "resume") {
      db.prepare(
        `UPDATE subscription_grants
         SET status = 'active',
             auto_renew = 1,
             canceled_at = NULL,
             updated_at = datetime('now')
         WHERE id = ? AND user_id = ?`
      ).run(targetGrant.id, user.id);
    } else if (parsed.data.action === "cancel_immediate") {
      // Cancel immediately and fall back to any remaining unexpired grant (or 'free')
      db.prepare(
        `UPDATE subscription_grants
         SET status = 'canceled',
             auto_renew = 0,
             canceled_at = datetime('now'),
             updated_at = datetime('now')
         WHERE id = ? AND user_id = ?`
      ).run(targetGrant.id, user.id);
    } else {
      // Cancel auto-renewal at period end while preserving paid days remaining
      db.prepare(
        `UPDATE subscription_grants
         SET status = 'canceled_pending',
             auto_renew = 0,
             canceled_at = datetime('now'),
             updated_at = datetime('now')
         WHERE id = ? AND user_id = ?`
      ).run(targetGrant.id, user.id);
    }

    const updated = resolveUserSubscriptionState(db, user.id);
    return NextResponse.json(
      {
        ok: true,
        subscription: updated.subscriptionSummary,
        entitlements: updated.entitlements,
        activeGrants: updated.activeGrants,
        allGrants: updated.allGrants,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to update subscription status." }, { status: 500 });
  }
}
