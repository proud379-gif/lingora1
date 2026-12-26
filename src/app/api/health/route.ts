import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/sqlite";
import {
  isFirebaseConfigured,
  isGoogleAuthEnabled,
  isStripeConfigured,
  isSupabaseConfigured,
} from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = getDb();
    const langs = db.prepare("SELECT COUNT(*) as count FROM languages").get() as { count: number };
    return NextResponse.json({
      ok: true,
      driver: isSupabaseConfigured() ? "supabase" : "sqlite",
      languagesCount: langs.count,
      firebaseConfigured: isFirebaseConfigured(),
      googleAuthEnabled: isGoogleAuthEnabled(),
      stripeConfigured: isStripeConfigured(),
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Database error" },
      { status: 500 }
    );
  }
}
