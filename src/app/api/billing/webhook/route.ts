import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/sqlite";
import type { SubscriptionPlanCode } from "@/lib/subscription/plans";
import {
  activateVerifiedSubscription,
  resolveUserSubscriptionState,
} from "@/lib/subscription/service";

/**
 * Stripe Webhook Handler
 * Requires STRIPE_WEBHOOK_SECRET in environment variables.
 * Verifies Stripe-Signature HMAC and payment_status before unlocking entitlements.
 */
export async function POST(req: Request) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json(
      { error: "STRIPE_WEBHOOK_SECRET is not configured." },
      { status: 503 }
    );
  }

  const signature = req.headers.get("stripe-signature");
  const rawBody = await req.text();
  if (!signature) {
    return NextResponse.json({ error: "Missing stripe-signature header." }, { status: 400 });
  }

  const parts = Object.fromEntries(
    signature.split(",").map((kv) => {
      const [k, v] = kv.split("=");
      return [k, v];
    })
  );

  if (!parts.t || !parts.v1) {
    return NextResponse.json({ error: "Invalid signature format." }, { status: 400 });
  }

  const signedPayload = `${parts.t}.${rawBody}`;
  const expectedSig = crypto
    .createHmac("sha256", webhookSecret)
    .update(signedPayload)
    .digest("hex");

  const sigBuf = Buffer.from(parts.v1);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  }

  const event = JSON.parse(rawBody) as {
    type: string;
    data: {
      object: {
        id?: string;
        customer?: string;
        subscription?: string;
        payment_status?: string;
        status?: string;
        metadata?: {
          user_id?: string;
          plan_code?: string;
          order_id?: string;
        };
      };
    };
  };

  const db = getDb();

  if (event.type === "checkout.session.completed") {
    const obj = event.data.object;
    const userId = obj.metadata?.user_id;
    const planCode = (obj.metadata?.plan_code || "ai_conversation") as SubscriptionPlanCode;
    const orderId = obj.metadata?.order_id || null;

    if (userId && obj.payment_status === "paid") {
      activateVerifiedSubscription(db, {
        userId,
        planCode,
        paymentOrderId: orderId,
        provider: "stripe",
        providerCustomerId: obj.customer ?? null,
        providerSubscriptionId: obj.subscription ?? null,
        durationDays: planCode === "pro_yearly" ? 365 : 30,
      });
    }
  } else if (event.type === "customer.subscription.deleted") {
    const subId = event.data.object.id || event.data.object.subscription;
    if (subId) {
      const subRow = db
        .prepare(`SELECT user_id FROM subscriptions WHERE provider_subscription_id = ?`)
        .get(subId) as { user_id: string } | undefined;
      if (subRow) {
        db.prepare(
          `UPDATE subscription_grants
           SET status = 'canceled', auto_renew = 0, canceled_at = datetime('now'), updated_at = datetime('now')
           WHERE user_id = ? AND status IN ('active', 'canceled_pending')`
        ).run(subRow.user_id);
        resolveUserSubscriptionState(db, subRow.user_id);
      }
    }
  }

  return NextResponse.json({ received: true });
}
