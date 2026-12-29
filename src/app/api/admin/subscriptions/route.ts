import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { listAdminActivityLogs, recordAdminActivityLog } from "@/lib/admin/activity-log";
import { getDb } from "@/lib/db/sqlite";
import { getPlanDisplayName, PLAN_PRIORITY, type SubscriptionPlanCode } from "@/lib/subscription/plans";
import {
  activateVerifiedSubscription,
  resolveUserSubscriptionState,
  type SubscriptionGrantRow,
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
    action: z.literal("extend_grant"),
    userId: z.string().min(1),
    grantId: z.string().min(1),
    durationDays: z.number().int().min(1).max(365).optional().default(30),
  }),
  z.object({
    action: z.literal("cancel_grant"),
    userId: z.string().min(1),
    grantId: z.string().min(1),
  }),
  z.object({
    action: z.literal("expire_grant"),
    userId: z.string().min(1),
    grantId: z.string().optional(),
  }),
]);

export type AdminSubscriptionStatusCategory =
  | "Active"
  | "Expired"
  | "Cancelled"
  | "Pending"
  | "Free";

function pickHigherPriorityGrant(grants: SubscriptionGrantRow[]): SubscriptionGrantRow | null {
  if (grants.length === 0) return null;
  return [...grants].sort((a, b) => {
    const pDiff = (PLAN_PRIORITY[b.plan_code] ?? 0) - (PLAN_PRIORITY[a.plan_code] ?? 0);
    if (pDiff !== 0) return pDiff;
    return Date.parse(b.expires_at) - Date.parse(a.expires_at);
  })[0];
}

export async function GET(req: Request) {
  try {
    await requireAdmin();
    const db = getDb();

    const nowIso = new Date().toISOString();
    // Auto-expire any stale active/canceled_pending grants globally so admin stats are strictly real-time
    db.prepare(
      `UPDATE subscription_grants
       SET status = 'expired',
           auto_renew = 0,
           updated_at = datetime('now')
       WHERE status IN ('active', 'canceled_pending')
         AND datetime(expires_at) <= datetime(?)`
    ).run(nowIso);

    const { searchParams } = new URL(req.url);
    const detailUserId = searchParams.get("detailUserId")?.trim() || "";

    if (detailUserId) {
      const userRow = db
        .prepare(
          `SELECT id, full_name, email, avatar_url, active_frame, active_frame_image,
                  role, active_cefr_level, total_xp, subscription_tier, created_at
           FROM profiles WHERE id = ?`
        )
        .get(detailUserId) as Record<string, unknown> | undefined;

      if (!userRow) {
        return NextResponse.json({ error: "Subscriber user not found." }, { status: 404 });
      }

      const resolved = resolveUserSubscriptionState(db, detailUserId);
      const userOrders = db
        .prepare(
          `SELECT * FROM payment_orders WHERE user_id = ? ORDER BY datetime(created_at) DESC`
        )
        .all(detailUserId);
      const userLogs = listAdminActivityLogs(db, {
        limit: 40,
        targetUserId: detailUserId,
      });

      return NextResponse.json(
        {
          detail: {
            user: userRow,
            resolved,
            orders: userOrders,
            activityLogs: userLogs,
          },
        },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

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
         LIMIT 200`
      )
      .all() as Array<Record<string, unknown>>;

    const grants = db
      .prepare(
        `SELECT sg.*, p.full_name as user_name, p.email as user_email
         FROM subscription_grants sg
         JOIN profiles p ON p.id = sg.user_id
         ORDER BY datetime(sg.created_at) DESC
         LIMIT 200`
      )
      .all() as Array<SubscriptionGrantRow & { user_name: string; user_email: string }>;

    const profiles = db
      .prepare(
        `SELECT p.id, p.full_name, p.email, p.avatar_url, p.active_frame, p.subscription_tier,
                p.created_at, s.plan_code as legacy_plan_code, s.status as legacy_status,
                s.started_at as legacy_started_at, s.current_period_end as legacy_period_end,
                s.canceled_at as legacy_canceled_at, s.amount_thb as legacy_amount_thb
         FROM profiles p
         LEFT JOIN subscriptions s ON s.user_id = p.id
         ORDER BY datetime(p.created_at) DESC`
      )
      .all() as Array<Record<string, unknown>>;

    const grantsByUser = new Map<string, SubscriptionGrantRow[]>();
    for (const g of grants) {
      const list = grantsByUser.get(g.user_id) || [];
      list.push(g);
      grantsByUser.set(g.user_id, list);
    }

    const orderStatsByUser = new Map<
      string,
      { totalPaidThb: number; count: number; pendingOrder: Record<string, unknown> | null }
    >();
    let totalRevenueThb = 0;
    let monthlyRevenueThb = 0;
    const currentMonthPrefix = new Date().toISOString().slice(0, 7);

    for (const o of orders) {
      const uid = String(o.user_id);
      const status = String(o.status || "");
      const amount = Number(o.amount_thb || 0);
      const createdAt = String(o.created_at || "");
      const entry = orderStatsByUser.get(uid) || {
        totalPaidThb: 0,
        count: 0,
        pendingOrder: null,
      };
      entry.count += 1;
      if (status === "paid") {
        entry.totalPaidThb += amount;
        totalRevenueThb += amount;
        if (createdAt.slice(0, 7) === currentMonthPrefix) {
          monthlyRevenueThb += amount;
        }
      }
      if (
        !entry.pendingOrder &&
        (status === "pending_verification" || status === "pending_payment")
      ) {
        entry.pendingOrder = o;
      }
      orderStatsByUser.set(uid, entry);
    }

    const statusCounts = {
      active: 0,
      expired: 0,
      cancelled: 0,
      pending: 0,
      free: 0,
      totalUsers: profiles.length,
    };

    const planCounts: Record<string, number> = {
      free: 0,
      premium_rewards: 0,
      exam_prep: 0,
      ai_conversation: 0,
      legacy_pro: 0,
    };

    const subscribers = profiles.map((p) => {
      const uid = String(p.id);
      const uGrants = grantsByUser.get(uid) || [];
      const uOrders = orderStatsByUser.get(uid) || {
        totalPaidThb: 0,
        count: 0,
        pendingOrder: null,
      };

      const activeGrants = uGrants.filter(
        (g) =>
          (g.status === "active" || g.status === "canceled_pending") &&
          Date.parse(g.expires_at) > Date.now()
      );
      const activePrimary = pickHigherPriorityGrant(activeGrants);
      const latestGrant = uGrants[0] || null;
      const legacyCode = p.legacy_plan_code ? String(p.legacy_plan_code) : "free";
      const legacyStatus = p.legacy_status ? String(p.legacy_status) : "active";

      let statusCategory: AdminSubscriptionStatusCategory = "Free";
      let planCode: string = "free";
      let priceThb = 0;
      let startedAt: string | null = null;
      let expiresAt: string | null = null;
      let canceledAt: string | null = null;
      let autoRenew = false;
      let rawStatus = "free";

      if (activePrimary) {
        statusCategory =
          activePrimary.status === "canceled_pending" ? "Cancelled" : "Active";
        planCode = activePrimary.plan_code;
        priceThb =
          Number(activePrimary.amount_thb || 0) ||
          getPlanDisplayName(activePrimary.plan_code).priceThb;
        startedAt = activePrimary.started_at;
        expiresAt = activePrimary.expires_at;
        canceledAt = activePrimary.canceled_at;
        autoRenew = Boolean(activePrimary.auto_renew);
        rawStatus = activePrimary.status;
      } else if (uOrders.pendingOrder) {
        statusCategory = "Pending";
        planCode = String(uOrders.pendingOrder.plan_code || "free");
        priceThb = Number(uOrders.pendingOrder.amount_thb || 0);
        startedAt = String(uOrders.pendingOrder.created_at || "");
        rawStatus = String(uOrders.pendingOrder.status || "pending_verification");
      } else if (latestGrant) {
        statusCategory = latestGrant.status === "canceled" ? "Cancelled" : "Expired";
        planCode = latestGrant.plan_code;
        priceThb =
          Number(latestGrant.amount_thb || 0) ||
          getPlanDisplayName(latestGrant.plan_code).priceThb;
        startedAt = latestGrant.started_at;
        expiresAt = latestGrant.expires_at;
        canceledAt = latestGrant.canceled_at;
        rawStatus = latestGrant.status;
      } else if (legacyCode !== "free") {
        statusCategory =
          legacyStatus === "canceled"
            ? "Cancelled"
            : legacyStatus === "expired"
            ? "Expired"
            : "Active";
        planCode = legacyCode;
        priceThb =
          Number(p.legacy_amount_thb || 0) || getPlanDisplayName(legacyCode).priceThb;
        startedAt = p.legacy_started_at ? String(p.legacy_started_at) : null;
        expiresAt = p.legacy_period_end ? String(p.legacy_period_end) : null;
        canceledAt = p.legacy_canceled_at ? String(p.legacy_canceled_at) : null;
        rawStatus = legacyStatus;
      }

      if (statusCategory === "Active") statusCounts.active += 1;
      else if (statusCategory === "Pending") statusCounts.pending += 1;
      else if (statusCategory === "Expired") statusCounts.expired += 1;
      else if (statusCategory === "Cancelled") statusCounts.cancelled += 1;
      else statusCounts.free += 1;

      if (statusCategory === "Active") {
        if (planCode === "premium_rewards") planCounts.premium_rewards += 1;
        else if (planCode === "exam_prep") planCounts.exam_prep += 1;
        else if (planCode === "ai_conversation") planCounts.ai_conversation += 1;
        else if (planCode === "pro_monthly" || planCode === "pro_yearly")
          planCounts.legacy_pro += 1;
      } else {
        planCounts.free += 1;
      }

      const planMeta = getPlanDisplayName(planCode);
      return {
        userId: uid,
        fullName: String(p.full_name || "Lingora Learner"),
        email: String(p.email || ""),
        avatarUrl: p.avatar_url ? String(p.avatar_url) : null,
        activeFrame: p.active_frame ? String(p.active_frame) : "none",
        planCode,
        planNameTh: planMeta.th,
        planNameEn: planMeta.en,
        priceThb,
        startedAt,
        expiresAt,
        canceledAt,
        autoRenew,
        statusCategory,
        rawStatus,
        hasPendingOrder: Boolean(uOrders.pendingOrder),
        totalPaidThb: uOrders.totalPaidThb,
        ordersCount: uOrders.count,
        grantsCount: uGrants.length,
        createdAt: String(p.created_at || ""),
      };
    });

    const pendingOrdersCount = orders.filter(
      (o) => o.status === "pending_verification" || o.status === "pending_payment"
    ).length;

    const activityLogs = listAdminActivityLogs(db, { limit: 100 });

    return NextResponse.json(
      {
        orders,
        grants,
        paidRevenue: totalRevenueThb,
        summary: {
          totalRevenueThb,
          monthlyRevenueThb,
          pendingOrdersCount,
          statusCounts,
          planCounts,
        },
        subscribers,
        activityLogs,
      },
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
        | {
            id: string;
            user_id: string;
            plan_code: SubscriptionPlanCode;
            amount_thb: number;
            reference_code: string;
            status: string;
            payment_method: string;
          }
        | undefined;
      if (!order) {
        return NextResponse.json({ error: "Payment order not found." }, { status: 404 });
      }
      if (order.status === "paid") {
        return NextResponse.json({ error: "Order already verified as paid." }, { status: 400 });
      }

      const provider =
        order.payment_method === "stripe"
          ? "stripe"
          : order.payment_method === "truemoney"
          ? "truemoney"
          : "promptpay";

      const resolved = activateVerifiedSubscription(db, {
        userId: order.user_id,
        planCode: order.plan_code,
        paymentOrderId: order.id,
        provider,
        verifiedBy: admin.id,
        durationDays: payload.durationDays,
      });

      const methodLabel =
        provider === "truemoney"
          ? "TrueMoney Wallet"
          : provider === "stripe"
          ? "Stripe"
          : "PromptPay";

      recordAdminActivityLog(db, {
        adminUserId: admin.id,
        action: "approve_order",
        targetUserId: order.user_id,
        entityId: order.id,
        summary: `อนุมัติคำสั่งซื้อ ${methodLabel} ${order.reference_code} (${getPlanDisplayName(order.plan_code).th} ฿${order.amount_thb}) นาน ${payload.durationDays} วัน`,
        details: {
          orderId: order.id,
          paymentMethod: order.payment_method,
          planCode: order.plan_code,
          amountThb: order.amount_thb,
          durationDays: payload.durationDays,
        },
      });

      return NextResponse.json({ ok: true, resolved });
    }

    if (payload.action === "reject_order") {
      const order = db
        .prepare(`SELECT id, user_id, reference_code, plan_code, amount_thb, status FROM payment_orders WHERE id = ?`)
        .get(payload.orderId) as
        | {
            id: string;
            user_id: string;
            reference_code: string;
            plan_code: string;
            amount_thb: number;
            status: string;
          }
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

      recordAdminActivityLog(db, {
        adminUserId: admin.id,
        action: "reject_order",
        targetUserId: order.user_id,
        entityId: order.id,
        summary: `ปฏิเสธคำสั่งซื้อ ${order.reference_code} (${getPlanDisplayName(order.plan_code).th})`,
        details: { orderId: order.id, reason: payload.reason || null },
      });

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

      recordAdminActivityLog(db, {
        adminUserId: admin.id,
        action: "grant_plan",
        targetUserId: payload.userId,
        entityId: resolved.primaryGrant?.id ?? payload.userId,
        summary: `เปิดสิทธิ์แพ็กเกจ ${getPlanDisplayName(payload.planCode).th} นาน ${payload.durationDays} วัน`,
        details: {
          planCode: payload.planCode,
          durationDays: payload.durationDays,
        },
      });

      return NextResponse.json({ ok: true, resolved });
    }

    if (payload.action === "extend_grant") {
      const grant = db
        .prepare(`SELECT * FROM subscription_grants WHERE id = ? AND user_id = ?`)
        .get(payload.grantId, payload.userId) as SubscriptionGrantRow | undefined;
      if (!grant) {
        return NextResponse.json({ error: "Subscription grant not found." }, { status: 404 });
      }
      const baseMs = Math.max(Date.now(), Date.parse(grant.expires_at));
      const nextExpiry = new Date(baseMs + payload.durationDays * 86400 * 1000).toISOString();
      db.prepare(
        `UPDATE subscription_grants
         SET status = 'active',
             canceled_at = NULL,
             expires_at = ?,
             updated_at = datetime('now')
         WHERE id = ? AND user_id = ?`
      ).run(nextExpiry, grant.id, payload.userId);

      const resolved = resolveUserSubscriptionState(db, payload.userId);
      recordAdminActivityLog(db, {
        adminUserId: admin.id,
        action: "extend_grant",
        targetUserId: payload.userId,
        entityId: grant.id,
        summary: `ต่ออายุสิทธิ์ ${getPlanDisplayName(grant.plan_code).th} เพิ่ม ${payload.durationDays} วัน`,
        details: { grantId: grant.id, nextExpiry, durationDays: payload.durationDays },
      });

      return NextResponse.json({ ok: true, resolved });
    }

    if (payload.action === "cancel_grant") {
      const grant = db
        .prepare(`SELECT * FROM subscription_grants WHERE id = ? AND user_id = ?`)
        .get(payload.grantId, payload.userId) as SubscriptionGrantRow | undefined;
      if (!grant) {
        return NextResponse.json({ error: "Subscription grant not found." }, { status: 404 });
      }
      db.prepare(
        `UPDATE subscription_grants
         SET status = 'canceled',
             auto_renew = 0,
             canceled_at = COALESCE(canceled_at, datetime('now')),
             expires_at = datetime('now', '-1 second'),
             updated_at = datetime('now')
         WHERE id = ? AND user_id = ?`
      ).run(grant.id, payload.userId);

      const resolved = resolveUserSubscriptionState(db, payload.userId);
      recordAdminActivityLog(db, {
        adminUserId: admin.id,
        action: "cancel_grant",
        targetUserId: payload.userId,
        entityId: grant.id,
        summary: `ยกเลิกสิทธิ์ ${getPlanDisplayName(grant.plan_code).th} ทันที`,
        details: { grantId: grant.id, planCode: grant.plan_code },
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

      recordAdminActivityLog(db, {
        adminUserId: admin.id,
        action: "expire_grant",
        targetUserId: payload.userId,
        entityId: payload.grantId ?? payload.userId,
        summary: payload.grantId
          ? `ปรับสถานะหมดอายุ Grant ${payload.grantId}`
          : `ปรับสถานะหมดอายุสิทธิ์ทั้งหมดของผู้ใช้`,
        details: { grantId: payload.grantId ?? null },
      });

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
