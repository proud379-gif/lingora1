import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";
import type { SubscriptionPlanCode } from "@/lib/subscription/plans";
import {
  activateVerifiedSubscription,
  resolveUserSubscriptionState,
} from "@/lib/subscription/service";

export const dynamic = "force-dynamic";

const adminSubActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("approve_order"),
    orderId: z.string().min(1),
    durationDays: z.number().int().min(1).max(365).optional().default(30),
  }),
  z.object({
    action: z.literal("reject_order"),
    orderId: z.string().min(1),
    reason: z.string().trim().max(250).optional(),
  }),
  z.object({
    action: z.literal("grant_plan"),
    userId: z.string().min(1),
    planCode: z.enum([
      "premium_rewards",
      "exam_prep",
      "ai_conversation",
      "pro_monthly",
      "pro_yearly",
    ]),
    durationDays: z.number().int().min(1).max(365).optional().default(30),
  }),
  z.object({
    action: z.literal("expire_grant"),
    userId: z.string().min(1),
    grantId: z.string().optional(),
  }),
]);

export async function GET() {
  try {
    await requireAdmin();
    const db = getDb();

    const orders = db
      .prepare(
        `SELECT po.*, p.full_name as user_name, p.email as user_email
         FROM payment_orders po
         JOIN profiles p ON p.id = po.user_id
         ORDER BY
           CASE po.status
             WHEN 'pending_verification' THEN 0
             WHEN 'pending_payment' THEN 1
             ELSE 2
           END,
           datetime(po.created_at) DESC
         LIMIT 100`
      )
      .all();

    const grants = db
      .prepare(
        `SELECT sg.*, p.full_name as user_name, p.email as user_email
         FROM subscription_grants sg
         JOIN profiles p ON p.id = sg.user_id
         ORDER BY datetime(sg.created_at) DESC
         LIMIT 100`
      )
      .all();

    const paidRevenue = (
      db
        .prepare(`SELECT COALESCE(SUM(amount_thb), 0) as total FROM payment_orders WHERE status = 'paid'`)
        .get() as { total: number }
    ).total;

    return NextResponse.json(
      { orders, grants, paidRevenue },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to load admin subscriptions." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdmin();
    const body = await req.json();
    const parsed = adminSubActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid action payload." },
        { status: 400 }
      );
    }

    const db = getDb();
    const payload = parsed.data;

    if (payload.action === "approve_order") {
      const order = db
        .prepare(`SELECT * FROM payment_orders WHERE id = ?`)
        .get(payload.orderId) as
        | { id: string; user_id: string; plan_code: SubscriptionPlanCode; status: string; payment_method: string }
        | undefined;
      if (!order) {
        return NextResponse.json({ error: "Payment order not found." }, { status: 404 });
      }
      if (order.status === "paid") {
        return NextResponse.json({ error: "Order already verified as paid." }, { status: 400 });
      }

      const resolved = activateVerifiedSubscription(db, {
        userId: order.user_id,
        planCode: order.plan_code,
        paymentOrderId: order.id,
        provider: order.payment_method === "stripe" ? "stripe" : "promptpay",
        verifiedBy: admin.id,
        durationDays: payload.durationDays,
      });

      return NextResponse.json({ ok: true, resolved });
    }

    if (payload.action === "reject_order") {
      const order = db
        .prepare(`SELECT id, user_id, reference_code, status FROM payment_orders WHERE id = ?`)
        .get(payload.orderId) as
        | { id: string; user_id: string; reference_code: string; status: string }
        | undefined;
      if (!order) {
        return NextResponse.json({ error: "Payment order not found." }, { status: 404 });
      }
      db.prepare(
        `UPDATE payment_orders
         SET status = 'rejected',
             verified_by = ?,
             verified_at = datetime('now'),
             updated_at = datetime('now')
         WHERE id = ?`
      ).run(admin.id, order.id);

      db.prepare(
        `INSERT INTO notifications (id, user_id, kind, title, body)
         VALUES (?, ?, 'subscription', ?, ?)`
      ).run(
        crypto.randomUUID(),
        order.user_id,
        `คำสั่งซื้อ ${order.reference_code} ไม่ผ่านการตรวจสอบ`,
        payload.reason || "กรุณาตรวจสอบหลักฐานการโอนเงินหรือติดต่อผู้ดูแลระบบอีกครั้ง"
      );
      return NextResponse.json({ ok: true });
    }

    if (payload.action === "grant_plan") {
      const resolved = activateVerifiedSubscription(db, {
        userId: payload.userId,
        planCode: payload.planCode,
        provider: "admin",
        verifiedBy: admin.id,
        durationDays: payload.durationDays,
      });
      return NextResponse.json({ ok: true, resolved });
    }

    if (payload.action === "expire_grant") {
      if (payload.grantId) {
        db.prepare(
          `UPDATE subscription_grants
           SET status = 'expired',
               expires_at = datetime('now', '-1 second'),
               auto_renew = 0,
               updated_at = datetime('now')
           WHERE id = ? AND user_id = ?`
        ).run(payload.grantId, payload.userId);
      } else {
        db.prepare(
          `UPDATE subscription_grants
           SET status = 'expired',
               expires_at = datetime('now', '-1 second'),
               auto_renew = 0,
               updated_at = datetime('now')
           WHERE user_id = ? AND status IN ('active', 'canceled_pending')`
        ).run(payload.userId);
      }
      const resolved = resolveUserSubscriptionState(db, payload.userId);
      return NextResponse.json({ ok: true, resolved });
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to process subscription action." }, { status: 500 });
  }
}
