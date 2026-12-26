import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Exposes ONLY public Firebase Web App configuration (never private/admin secrets).
 * Enables runtime configuration via .env.local without requiring a static rebuild.
 */
export async function GET() {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "";
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "";
  const projectId =
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID || "";
  const storageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "";
  const messagingSenderId = process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "";
  const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "";

  const configured = Boolean(apiKey && authDomain && projectId && appId);

  return NextResponse.json(
    {
      configured,
      config: configured
        ? {
            apiKey,
            authDomain,
            projectId,
            storageBucket,
            messagingSenderId,
            appId,
          }
        : null,
    },
    {
      headers: { "Cache-Control": "no-store" },
    }
  );
}
