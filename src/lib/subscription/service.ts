import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import {
  entitlementsForPlans,
  getPlanDisplayName,
  PLAN_PRIORITY,
  type CanonicalPaidPlanCode,
  type SubscriptionEntitlements,
  type SubscriptionPlanCode,
} from "./plans";

export interface SubscriptionGrantRow {
  id: string;
  user_id: string;
  plan_code: SubscriptionPlanCode;
  status: "active" | "canceled_pending" | "canceled" | "expired";
  started_at: string;
  expires_at: string;
  auto_renew: number;
  canceled_at: string | null;
  payment_order_id: string | null;
  amount_thb: number;
  created_at: string;
}

export const DEFAULT_TRUEMONEY_WALLET_PHONE = "0655318935";

export function getTrueMoneyConfig(): {
  configured: boolean;
  phone: string;
  formattedPhone: string;
  accountName: string;
} {
  const raw = (process.env.LINGORA_TRUEMONEY_WALLET_PHONE || DEFAULT_TRUEMONEY_WALLET_PHONE)
    .replace(/[^0-9]/g, "");
  const phone = raw.length >= 9 ? raw : DEFAULT_TRUEMONEY_WALLET_PHONE;
  const formattedPhone =
    phone.length === 10
      ? `${phone.slice(0, 3)}-${phone.slice(3, 6)}-${phone.slice(6)}`
      : phone;
  return {
    configured: true,
    phone,
    formattedPhone,
    accountName:
      process.env.LINGORA_TRUEMONEY_ACCOUNT_NAME?.trim() || "LINGORA CEFR STUDIO",
  };
}

export interface PaymentOrderRow {
  id: string;
  user_id: string;
  plan_code: SubscriptionPlanCode;
  action_kind: "subscribe" | "renew" | "upgrade";
  payment_method: "stripe" | "promptpay" | "truemoney" | "admin";
  amount_thb: number;
  currency: string;
  status: "pending_payment" | "pending_verification" | "paid" | "rejected" | "canceled";
  reference_code: string;
  provider_session_id: string | null;
  payment_proof_note: string | null;
  payment_slip_url: string | null;
  verified_by: string | null;
  verified_at: string | null;
  period_start: string | null;
  period_end: string | null;
  created_at: string;
  updated_at: string;
}

export interface ResolvedSubscriptionState {
  entitlements: SubscriptionEntitlements;
  primaryGrant: SubscriptionGrantRow | null;
  activeGrants: SubscriptionGrantRow[];
  allGrants: SubscriptionGrantRow[];
  subscriptionSummary: {
    id: string;
    user_id: string;
    plan_code: SubscriptionPlanCode;
    status: string;
    provider: string;
    started_at: string | null;
    current_period_end: string | null;
    canceled_at: string | null;
    auto_renew: boolean;
    amount_thb: number;
  };
  aiQuotaUsed: number;
  aiQuotaLimit: number;
  aiQuotaRemaining: number;
}

export function getCurrentUsageMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

/**
 * Ensures any expired grants are automatically marked 'expired' and reverts
 * user's active tier & privileges strictly back to whatever remaining active
 * package exists (or 'free' if none remain).
 */
export function resolveUserSubscriptionState(
  db: DatabaseSync,
  userId: string
): ResolvedSubscriptionState {
  const nowIso = new Date().toISOString();

  // 1. Auto-expire any active or pending-cancellation grants past expires_at
  db.prepare(
    `UPDATE subscription_grants
     SET status = 'expired',
         auto_renew = 0,
         updated_at = datetime('now')
     WHERE user_id = ?
       AND status IN ('active', 'canceled_pending')
       AND datetime(expires_at) <= datetime(?)`
  ).run(userId, nowIso);

  const allGrants = db
    .prepare(
      `SELECT * FROM subscription_grants
       WHERE user_id = ?
       ORDER BY datetime(expires_at) DESC, datetime(created_at) DESC`
    )
    .all(userId) as unknown as SubscriptionGrantRow[];

  let activeGrants = allGrants.filter(
    (g) =>
      (g.status === "active" || g.status === "canceled_pending") &&
      Date.parse(g.expires_at) > Date.now()
  );

  // Backwards compatibility: if an existing user has an active paid row in `subscriptions`
  // with no rows yet in `subscription_grants`, migrate/respect it gracefully.
  const subRow = db
    .prepare(`SELECT * FROM subscriptions WHERE user_id = ?`)
    .get(userId) as Record<string, unknown> | undefined;

  if (
    activeGrants.length === 0 &&
    allGrants.length === 0 &&
    subRow &&
    subRow.plan_code !== "free" &&
    subRow.status === "active"
  ) {
    const legacyExpiry = subRow.current_period_end
      ? String(subRow.current_period_end)
      : new Date(Date.now() + 30 * 86400000).toISOString();
    if (Date.parse(legacyExpiry) > Date.now()) {
      const migratedId = crypto.randomUUID();
      const legacyCode = String(subRow.plan_code) as SubscriptionPlanCode;
      const meta = getPlanDisplayName(legacyCode);
      db.prepare(
        `INSERT INTO subscription_grants (id, user_id, plan_code, status, started_at, expires_at, auto_renew, amount_thb)
         VALUES (?, ?, ?, 'active', COALESCE(?, datetime('now')), ?, 1, ?)`
      ).run(
        migratedId,
        userId,
        legacyCode,
        subRow.started_at ? String(subRow.started_at) : null,
        legacyExpiry,
        meta.priceThb
      );
      const inserted = db
        .prepare(`SELECT * FROM subscription_grants WHERE id = ?`)
        .get(migratedId) as unknown as SubscriptionGrantRow;
      activeGrants = [inserted];
      allGrants.unshift(inserted);
    }
  }

  // Pick highest priority active grant
  const sortedActive = [...activeGrants].sort((a, b) => {
    const pDiff =
      (PLAN_PRIORITY[b.plan_code] ?? 0) - (PLAN_PRIORITY[a.plan_code] ?? 0);
    if (pDiff !== 0) return pDiff;
    return Date.parse(b.expires_at) - Date.parse(a.expires_at);
  });

  const primaryGrant = sortedActive[0] || null;
  const entitlements = entitlementsForPlans(activeGrants.map((g) => g.plan_code));

  // Sync effective profile tier + summary subscriptions table
  const nextProfileTier = entitlements.isPaid ? "pro" : "free";
  db.prepare(
    `UPDATE profiles
     SET subscription_tier = ?,
         updated_at = CASE WHEN subscription_tier <> ? THEN datetime('now') ELSE updated_at END
     WHERE id = ? AND subscription_tier <> ?`
  ).run(nextProfileTier, nextProfileTier, userId, nextProfileTier);

  const summaryStatus = primaryGrant
    ? primaryGrant.status
    : allGrants.some((g) => g.status === "expired")
    ? "expired"
    : allGrants.some((g) => g.status === "canceled")
    ? "canceled"
    : "active";

  const summaryPlanCode: SubscriptionPlanCode = primaryGrant
    ? primaryGrant.plan_code
    : "free";
  const summaryAmount = primaryGrant ? primaryGrant.amount_thb : 0;

  if (subRow) {
    db.prepare(
      `UPDATE subscriptions
       SET plan_code = ?,
           status = ?,
           started_at = ?,
           current_period_end = ?,
           canceled_at = ?,
           auto_renew = ?,
           amount_thb = ?,
           updated_at = datetime('now')
       WHERE user_id = ?`
    ).run(
      summaryPlanCode,
      summaryStatus,
      primaryGrant?.started_at ?? null,
      primaryGrant?.expires_at ?? null,
      primaryGrant?.canceled_at ?? null,
      primaryGrant ? primaryGrant.auto_renew : 0,
      summaryAmount,
      userId
    );
  } else {
    db.prepare(
      `INSERT INTO subscriptions (id, user_id, plan_code, status, provider, started_at, current_period_end, canceled_at, auto_renew, amount_thb)
       VALUES (?, ?, ?, ?, 'stripe', ?, ?, ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      userId,
      summaryPlanCode,
      summaryStatus,
      primaryGrant?.started_at ?? null,
      primaryGrant?.expires_at ?? null,
      primaryGrant?.canceled_at ?? null,
      primaryGrant ? primaryGrant.auto_renew : 0,
      summaryAmount
    );
  }

  const monthKey = getCurrentUsageMonth();
  const aiCountRow = db
    .prepare(
      `SELECT COUNT(*) as cnt FROM ai_conversation_messages
       WHERE user_id = ? AND role = 'user' AND usage_month = ?`
    )
    .get(userId, monthKey) as { cnt: number };

  const aiQuotaUsed = Number(aiCountRow?.cnt || 0);
  const aiQuotaLimit = entitlements.aiMonthlyQuota;
  const aiQuotaRemaining = Math.max(0, aiQuotaLimit - aiQuotaUsed);

  return {
    entitlements,
    primaryGrant,
    activeGrants: sortedActive,
    allGrants,
    subscriptionSummary: {
      id: subRow ? String(subRow.id) : `sub-${userId}`,
      user_id: userId,
      plan_code: summaryPlanCode,
      status: summaryStatus,
      provider: subRow?.provider ? String(subRow.provider) : "stripe",
      started_at: primaryGrant?.started_at ?? null,
      current_period_end: primaryGrant?.expires_at ?? null,
      canceled_at: primaryGrant?.canceled_at ?? null,
      auto_renew: primaryGrant ? Boolean(primaryGrant.auto_renew) : false,
      amount_thb: summaryAmount,
    },
    aiQuotaUsed,
    aiQuotaLimit,
    aiQuotaRemaining,
  };
}

/**
 * Only invoked AFTER payment verification (Stripe paid session/webhook or Admin slip approval).
 * Handles new subscription, upgrade, and renewal (+30 days from remaining expiry).
 */
export function activateVerifiedSubscription(
  db: DatabaseSync,
  params: {
    userId: string;
    planCode: SubscriptionPlanCode;
    paymentOrderId?: string | null;
    provider?: "stripe" | "promptpay" | "truemoney" | "admin";
    providerCustomerId?: string | null;
    providerSubscriptionId?: string | null;
    verifiedBy?: string | null;
    durationDays?: number;
  }
): ResolvedSubscriptionState {
  const days = Math.max(1, params.durationDays ?? 30);
  const now = new Date();
  const meta = getPlanDisplayName(params.planCode);

  db.exec("BEGIN TRANSACTION");
  try {
    // Check if an active grant of the same plan already exists -> extend from its expiry
    const existingSamePlan = db
      .prepare(
        `SELECT * FROM subscription_grants
         WHERE user_id = ? AND plan_code = ? AND status IN ('active', 'canceled_pending')
           AND datetime(expires_at) > datetime(?)
         ORDER BY datetime(expires_at) DESC
         LIMIT 1`
      )
      .get(params.userId, params.planCode, now.toISOString()) as
      | SubscriptionGrantRow
      | undefined;

    let periodStartIso: string;
    let periodEndIso: string;

    if (existingSamePlan) {
      periodStartIso = existingSamePlan.started_at;
      const baseMs = Math.max(now.getTime(), Date.parse(existingSamePlan.expires_at));
      periodEndIso = new Date(baseMs + days * 86400 * 1000).toISOString();

      db.prepare(
        `UPDATE subscription_grants
         SET status = 'active',
             auto_renew = 1,
             canceled_at = NULL,
             expires_at = ?,
             payment_order_id = COALESCE(?, payment_order_id),
             updated_at = datetime('now')
         WHERE id = ?`
      ).run(periodEndIso, params.paymentOrderId ?? null, existingSamePlan.id);
    } else {
      periodStartIso = now.toISOString();
      periodEndIso = new Date(now.getTime() + days * 86400 * 1000).toISOString();

      db.prepare(
        `INSERT INTO subscription_grants (
           id, user_id, plan_code, status, started_at, expires_at, auto_renew, payment_order_id, amount_thb
         ) VALUES (?, ?, ?, 'active', ?, ?, 1, ?, ?)`
      ).run(
        crypto.randomUUID(),
        params.userId,
        params.planCode,
        periodStartIso,
        periodEndIso,
        params.paymentOrderId ?? null,
        meta.priceThb
      );
    }

    if (params.paymentOrderId) {
      db.prepare(
        `UPDATE payment_orders
         SET status = 'paid',
             verified_by = COALESCE(?, verified_by),
             verified_at = datetime('now'),
             period_start = ?,
             period_end = ?,
             updated_at = datetime('now')
         WHERE id = ?`
      ).run(params.verifiedBy ?? null, periodStartIso, periodEndIso, params.paymentOrderId);
    }

    if (params.providerCustomerId || params.providerSubscriptionId || params.provider) {
      db.prepare(
        `UPDATE subscriptions
         SET provider = COALESCE(?, provider),
             provider_customer_id = COALESCE(?, provider_customer_id),
             provider_subscription_id = COALESCE(?, provider_subscription_id),
             updated_at = datetime('now')
         WHERE user_id = ?`
      ).run(
        params.provider ?? null,
        params.providerCustomerId ?? null,
        params.providerSubscriptionId ?? null,
        params.userId
      );
    }

    db.prepare(
      `INSERT INTO notifications (id, user_id, kind, title, body)
       VALUES (?, ?, 'subscription', ?, ?)`
    ).run(
      crypto.randomUUID(),
      params.userId,
      `เปิดใช้งานแพ็กเกจ ${meta.th} สำเร็จ`,
      `สมาชิกของคุณพร้อมใช้งานแล้ว จนถึงวันที่ ${new Date(periodEndIso).toLocaleDateString("th-TH")}`
    );

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  return resolveUserSubscriptionState(db, params.userId);
}

/**
 * Generates an official Thai PromptPay EMVCo QR payload string (CRC16-CCITT)
 * when LINGORA_PROMPTPAY_ID is configured in environment variables.
 */
export function buildPromptPayPayload(
  promptPayId: string,
  amountThb: number
): string | null {
  const digits = promptPayId.replace(/[^0-9]/g, "");
  if (!digits) return null;

  let targetTag = "";
  let targetVal = "";
  if (digits.length === 10 && digits.startsWith("0")) {
    targetTag = "01";
    targetVal = `0066${digits.slice(1)}`;
  } else if (digits.length === 13) {
    targetTag = "02";
    targetVal = digits;
  } else {
    return null;
  }

  const tlv = (id: string, val: string) =>
    `${id}${String(val.length).padStart(2, "0")}${val}`;

  const merchantAccount = tlv(
    "29",
    tlv("00", "A000000677010111") + tlv(targetTag, targetVal)
  );
  const amountStr = amountThb.toFixed(2);
  const withoutCrc =
    tlv("00", "01") +
    tlv("01", "12") + // dynamic one-time amount
    merchantAccount +
    tlv("53", "764") + // THB
    tlv("54", amountStr) +
    tlv("58", "TH") +
    "6304";

  // CRC16-CCITT (0x1021, initial 0xFFFF)
  let crc = 0xffff;
  for (let i = 0; i < withoutCrc.length; i++) {
    crc ^= withoutCrc.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
      crc &= 0xffff;
    }
  }
  return withoutCrc + crc.toString(16).toUpperCase().padStart(4, "0");
}

export function isValidCanonicalPlan(code: string): code is CanonicalPaidPlanCode {
  return (
    code === "premium_rewards" ||
    code === "exam_prep" ||
    code === "ai_conversation"
  );
}
