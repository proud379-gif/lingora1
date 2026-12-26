import { NextResponse } from "next/server";
import { isFirebaseConfigured } from "@/lib/env";

export async function POST() {
  if (!isFirebaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Firebase Authentication is not configured. Set NEXT_PUBLIC_FIREBASE_API_KEY, NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN, NEXT_PUBLIC_FIREBASE_PROJECT_ID, and NEXT_PUBLIC_FIREBASE_APP_ID in .env.local.",
      },
      { status: 503 }
    );
  }

  return NextResponse.json({
    provider: "firebase",
    message:
      "Google authentication uses Firebase GoogleAuthProvider on the client and exchanges ID tokens at POST /api/auth/firebase.",
  });
}
