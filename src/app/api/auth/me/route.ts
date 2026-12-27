import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";
import { isGoogleAuthEnabled, isStripeConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { user: null },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }
  const db = getDb();
  const activeLanguage = user.active_language_id
    ? db.prepare(`SELECT * FROM languages WHERE id = ?`).get(user.active_language_id)
    : db.prepare(`SELECT * FROM languages ORDER BY sort_order LIMIT 1`).get();

  return NextResponse.json(
    {
      user,
      activeLanguage,
      capabilities: {
        googleAuthEnabled: isGoogleAuthEnabled(),
        stripeConfigured: isStripeConfigured(),
      },
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
