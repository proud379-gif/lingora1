import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";
import { isStripeConfigured } from "@/lib/env";
import type { SubscriptionPlanCode } from "@/lib/subscription/plans";
import {
  activateVerifiedSubscription,
  resolveUserSubscriptionState,
} from "@/lib/subscription/service";

export const dynamic = "force-dynamic";

/**
 * Verifies a Stripe Checkout session server-side against Stripe API (`payment_status === 'paid'`)
 * before unlocking any subscription entitlements. Never trusts client query params alone.
 */
export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get("session_id")?.trim();

    if (!sessionId) {
      return NextResponse.json({ error: "Missing checkout session_id." }, { status: 400 });
    }
    if (!isStripeConfigured() || !process.env.STRIPE_SECRET_KEY) {
      return NextResponse.json(
        { error: "Stripe is not configured on this server.", code: "STRIPE_NOT_CONFIGURED" },
        { status: 503 }
      );
    }

    const res = await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
      {
        headers: {
          Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
        },
        cache: "no-store",
      }
    );
    const sessionData = (await res.json()) as {
      id?: string;
      payment_status?: string;
      customer?: string;
      subscription?: string;
      metadata?: { user_id?: string; plan_code?: string; order_id?: string };
      error?: { message?: string };
    };

    if (!res.ok) {
      return NextResponse.json(
        { error: sessionData.error?.message || "Unable to verify Stripe payment session." },
        { status: 502 }
      );
    }

    if (sessionData.metadata?.user_id && sessionData.metadata.user_id !== user.id) {
      return NextResponse.json({ error: "Checkout session does not belong to this account." }, { status: 403 });
    }

    if (sessionData.payment_status !== "paid") {
      return NextResponse.json(
        {
          paid: false,
          paymentStatus: sessionData.payment_status || "unpaid",
          error: "การชำระเงินยังไม่เสร็จสมบูรณ์ ระบบยังไม่ปลดล็อกสิทธิ์จนกว่าจะยืนยันการจ่ายเงิน",
        },
        { status: 402, headers: { "Cache-Control": "no-store" } }
      );
    }

    const db = getDb();
    const orderId = sessionData.metadata?.order_id || null;
    const planCode = (sessionData.metadata?.plan_code || "ai_conversation") as SubscriptionPlanCode;

    // Prevent duplicate grant activation if webhook or user refresh hits verify twice
    const existingPaidOrder = orderId
      ? (db
          .prepare(`SELECT status FROM payment_orders WHERE id = ?`)
          .get(orderId) as { status: string } | undefined)
      : undefined;

    const resolved =
      existingPaidOrder?.status === "paid"
        ? resolveUserSubscriptionState(db, user.id)
        : activateVerifiedSubscription(db, {
            userId: user.id,
            planCode,
            paymentOrderId: orderId,
            provider: "stripe",
            providerCustomerId: sessionData.customer ?? null,
            providerSubscriptionId: sessionData.subscription ?? null,
            durationDays: planCode === "pro_yearly" ? 365 : 30,
          });

    return NextResponse.json(
      {
        paid: true,
        subscription: resolved.subscriptionSummary,
        entitlements: resolved.entitlements,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Payment verification failed." }, { status: 500 });
  }
}
