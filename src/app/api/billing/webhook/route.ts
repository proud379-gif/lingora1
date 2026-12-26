import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/sqlite";

/**
 * Stripe Webhook Handler Architecture
 * Requires STRIPE_WEBHOOK_SECRET in environment variables.
 * Verifies Stripe-Signature HMAC before updating subscription entitlements.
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
        customer?: string;
        subscription?: string;
        metadata?: { user_id?: string; plan_code?: string };
      };
    };
  };

  if (event.type === "checkout.session.completed") {
    const userId = event.data.object.metadata?.user_id;
    const planCode = event.data.object.metadata?.plan_code || "pro_monthly";
    if (userId) {
      const db = getDb();
      db.exec("BEGIN TRANSACTION");
      try {
        db.prepare(`UPDATE profiles SET subscription_tier = 'pro', updated_at = datetime('now') WHERE id = ?`).run(
          userId
        );
        db.prepare(
          `UPDATE subscriptions
           SET plan_code = ?, status = 'active', provider = 'stripe',
               provider_customer_id = ?, provider_subscription_id = ?, updated_at = datetime('now')
           WHERE user_id = ?`
        ).run(
          planCode,
          event.data.object.customer ?? null,
          event.data.object.subscription ?? null,
          userId
        );
        db.exec("COMMIT");
      } catch (err) {
        db.exec("ROLLBACK");
        throw err;
      }
    }
  }

  return NextResponse.json({ received: true });
}
