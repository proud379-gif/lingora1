import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";
import { getAppUrl, isStripeConfigured } from "@/lib/env";
import { getPlanDisplayName, PLAN_LIST } from "@/lib/subscription/plans";
import {
  getTrueMoneyConfig,
  resolveUserSubscriptionState,
} from "@/lib/subscription/service";

export const dynamic = "force-dynamic";

const checkoutSchema = z.object({
  planCode: z.enum([
    "premium_rewards",
    "exam_prep",
    "ai_conversation",
    "pro_monthly",
    "pro_yearly",
  ]),
  actionKind: z.enum(["subscribe", "renew", "upgrade"]).optional().default("subscribe"),
});

function getStripePriceId(planCode: string): string | undefined {
  switch (planCode) {
    case "premium_rewards":
      return process.env.STRIPE_PREMIUM_REWARDS_PRICE_ID;
    case "exam_prep":
      return process.env.STRIPE_EXAM_PREP_PRICE_ID;
    case "ai_conversation":
      return process.env.STRIPE_AI_CONVERSATION_PRICE_ID;
    case "pro_yearly":
      return process.env.STRIPE_PRO_YEARLY_PRICE_ID;
    case "pro_monthly":
      return process.env.STRIPE_PRO_MONTHLY_PRICE_ID;
    default:
      return undefined;
  }
}

export async function GET() {
  try {
    const user = await requireUser();
    const db = getDb();
    const resolved = resolveUserSubscriptionState(db, user.id);

    const orders = db
      .prepare(
        `SELECT id, plan_code, action_kind, payment_method, amount_thb, currency, status,
                reference_code, payment_proof_note, verified_at, period_start, period_end, created_at
         FROM payment_orders
         WHERE user_id = ?
         ORDER BY datetime(created_at) DESC
         LIMIT 20`
      )
      .all(user.id);

    const trueMoney = getTrueMoneyConfig();

    return NextResponse.json(
      {
        subscription: resolved.subscriptionSummary,
        entitlements: resolved.entitlements,
        activeGrants: resolved.activeGrants,
        allGrants: resolved.allGrants,
        orders,
        plans: PLAN_LIST,
        aiQuota: {
          used: resolved.aiQuotaUsed,
          limit: resolved.aiQuotaLimit,
          remaining: resolved.aiQuotaRemaining,
        },
        stripeConfigured: isStripeConfigured(),
        trueMoneyConfigured: trueMoney.configured,
        trueMoneyWalletPhone: trueMoney.phone,
        trueMoneyWalletFormatted: trueMoney.formattedPhone,
        trueMoneyAccountName: trueMoney.accountName,
        promptPayConfigured: Boolean(process.env.LINGORA_PROMPTPAY_ID),
        promptPayAccountName:
          process.env.LINGORA_PROMPTPAY_ACCOUNT_NAME || "LINGORA CEFR STUDIO",
        requiredEnvVars: [
          "STRIPE_SECRET_KEY",
          "STRIPE_WEBHOOK_SECRET",
          "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY",
          "STRIPE_PRO_MONTHLY_PRICE_ID",
          "LINGORA_PROMPTPAY_ID",
          "LINGORA_TRUEMONEY_WALLET_PHONE",
        ],
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to load billing status." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid subscription plan." }, { status: 400 });
    }

    const { planCode, actionKind } = parsed.data;

    // Never implement fake payment upgrades; require real Stripe server credentials
    if (!isStripeConfigured()) {
      return NextResponse.json(
        {
          error:
            "ระบบบัตรเครดิต Stripe ยังไม่ได้ตั้งค่าบนเซิร์ฟเวอร์ — คุณสามารถใช้วิธีชำระเงินผ่าน PromptPay / โอนเงินและตรวจสลิปแทน หรือตั้งค่า Stripe Keys ใน Environment Variables",
          code: "STRIPE_NOT_CONFIGURED",
          requiredEnvVars: [
            "STRIPE_SECRET_KEY",
            "STRIPE_WEBHOOK_SECRET",
            "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY",
            "STRIPE_PRO_MONTHLY_PRICE_ID",
          ],
        },
        { status: 503 }
      );
    }

    const planMeta = getPlanDisplayName(planCode);
    const configuredPriceId = getStripePriceId(planCode);
    const baseUrl = getAppUrl(req);
    const db = getDb();
    const orderId = crypto.randomUUID();
    const referenceCode = `LG-STR-${Date.now().toString(36).toUpperCase()}-${crypto
      .randomBytes(2)
      .toString("hex")
      .toUpperCase()}`;

    db.prepare(
      `INSERT INTO payment_orders (
         id, user_id, plan_code, action_kind, payment_method, amount_thb, currency, status, reference_code
       ) VALUES (?, ?, ?, ?, 'stripe', ?, 'THB', 'pending_payment', ?)`
    ).run(orderId, user.id, planCode, actionKind, planMeta.priceThb, referenceCode);

    const params = new URLSearchParams({
      mode: "subscription",
      customer_email: user.email,
      success_url: `${baseUrl}/pricing?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/pricing?checkout=canceled`,
      "metadata[user_id]": user.id,
      "metadata[plan_code]": planCode,
      "metadata[order_id]": orderId,
      "metadata[action_kind]": actionKind,
    });

    if (configuredPriceId) {
      params.set("line_items[0][price]", configuredPriceId);
      params.set("line_items[0][quantity]", "1");
    } else {
      params.set("line_items[0][price_data][currency]", "thb");
      params.set("line_items[0][price_data][unit_amount]", String(planMeta.priceThb * 100));
      params.set("line_items[0][price_data][recurring][interval]", "month");
      params.set("line_items[0][price_data][product_data][name]", `LINGORA ${planMeta.en}`);
      params.set("line_items[0][quantity]", "1");
    }

    const stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    const sessionData = (await stripeRes.json()) as {
      id?: string;
      url?: string;
      error?: { message?: string };
    };
    if (!stripeRes.ok || !sessionData.url) {
      db.prepare(`UPDATE payment_orders SET status = 'canceled', updated_at = datetime('now') WHERE id = ?`).run(
        orderId
      );
      return NextResponse.json(
        { error: sessionData.error?.message || "Unable to create Stripe checkout session." },
        { status: 502 }
      );
    }

    if (sessionData.id) {
      db.prepare(
        `UPDATE payment_orders SET provider_session_id = ?, updated_at = datetime('now') WHERE id = ?`
      ).run(sessionData.id, orderId);
    }

    return NextResponse.json(
      { checkoutUrl: sessionData.url, orderId, referenceCode },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Billing request failed." }, { status: 500 });
  }
}
