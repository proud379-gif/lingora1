import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";
import { getAppUrl, isStripeConfigured } from "@/lib/env";

const checkoutSchema = z.object({
  planCode: z.enum(["pro_monthly", "pro_yearly"]),
});

export async function GET() {
  try {
    const user = await requireUser();
    const db = getDb();
    const subscription = db
      .prepare(`SELECT * FROM subscriptions WHERE user_id = ?`)
      .get(user.id);

    return NextResponse.json({
      subscription: subscription ?? { plan_code: "free", status: "active", provider: "stripe" },
      stripeConfigured: isStripeConfigured(),
      requiredEnvVars: [
        "STRIPE_SECRET_KEY",
        "STRIPE_WEBHOOK_SECRET",
        "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY",
        "STRIPE_PRO_MONTHLY_PRICE_ID",
        "STRIPE_PRO_YEARLY_PRICE_ID",
      ],
    });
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

    // Never implement fake payment upgrades; require real Stripe server credentials
    if (!isStripeConfigured()) {
      return NextResponse.json(
        {
          error:
            "Payment gateway is not yet configured. Add STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, and Stripe Price IDs in environment variables to enable live checkout.",
          code: "STRIPE_NOT_CONFIGURED",
          requiredEnvVars: [
            "STRIPE_SECRET_KEY",
            "STRIPE_WEBHOOK_SECRET",
            "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY",
            "STRIPE_PRO_MONTHLY_PRICE_ID",
            "STRIPE_PRO_YEARLY_PRICE_ID",
          ],
        },
        { status: 503 }
      );
    }

    const priceId =
      parsed.data.planCode === "pro_yearly"
        ? process.env.STRIPE_PRO_YEARLY_PRICE_ID
        : process.env.STRIPE_PRO_MONTHLY_PRICE_ID;

    if (!priceId) {
      return NextResponse.json({ error: "Selected plan price ID is missing." }, { status: 503 });
    }

    const params = new URLSearchParams({
      mode: "subscription",
      "line_items[0][price]": priceId,
      "line_items[0][quantity]": "1",
      customer_email: user.email,
      success_url: `${getAppUrl()}/pricing?checkout=success`,
      cancel_url: `${getAppUrl()}/pricing?checkout=canceled`,
      "metadata[user_id]": user.id,
      "metadata[plan_code]": parsed.data.planCode,
    });

    const stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    const sessionData = (await stripeRes.json()) as { url?: string; error?: { message?: string } };
    if (!stripeRes.ok || !sessionData.url) {
      return NextResponse.json(
        { error: sessionData.error?.message || "Unable to create Stripe checkout session." },
        { status: 502 }
      );
    }

    return NextResponse.json({ checkoutUrl: sessionData.url });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Billing request failed." }, { status: 500 });
  }
}
