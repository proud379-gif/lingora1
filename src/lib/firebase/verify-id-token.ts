import crypto from "node:crypto";

const GOOGLE_CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";

let cachedCerts: { certs: Record<string, string>; expiresAt: number } | null = null;

export interface VerifiedFirebaseToken {
  uid: string;
  email: string;
  emailVerified: boolean;
  name: string;
  picture: string | null;
}

async function getGooglePublicCerts(): Promise<Record<string, string>> {
  if (cachedCerts && Date.now() < cachedCerts.expiresAt) {
    return cachedCerts.certs;
  }

  try {
    const res = await fetch(GOOGLE_CERTS_URL, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      throw new Error("Unable to retrieve Google Firebase signing certificates.");
    }

    const cacheControl = res.headers.get("cache-control") || "";
    const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
    const maxAgeMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600 * 1000;
    const certs = (await res.json()) as Record<string, string>;

    cachedCerts = {
      certs,
      expiresAt: Date.now() + maxAgeMs,
    };
    return certs;
  } catch (err) {
    // Use stale cached certs briefly if Google certs endpoint has a transient hiccup
    if (cachedCerts) {
      return cachedCerts.certs;
    }
    throw err;
  }
}

function decodeBase64UrlJson<T>(segment: string): T {
  const json = Buffer.from(segment, "base64url").toString("utf8");
  return JSON.parse(json) as T;
}

export async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedFirebaseToken> {
  const projectId =
    process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) {
    throw new Error("FIREBASE_PROJECT_NOT_CONFIGURED");
  }

  const parts = idToken.split(".");
  if (parts.length !== 3) {
    throw new Error("Invalid Firebase ID token format.");
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  const header = decodeBase64UrlJson<{ alg?: string; kid?: string }>(headerB64);
  if (header.alg !== "RS256" || !header.kid) {
    throw new Error("Unsupported Firebase token signing algorithm.");
  }

  const certs = await getGooglePublicCerts();
  const certPem = certs[header.kid];
  if (!certPem) {
    throw new Error("Firebase token signing key not recognized.");
  }

  const verifier = crypto.createVerify("RSA-SHA256");
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();

  const signatureValid = verifier.verify(certPem, Buffer.from(signatureB64, "base64url"));
  if (!signatureValid) {
    throw new Error("Firebase token signature verification failed.");
  }

  const payload = decodeBase64UrlJson<{
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    email_verified?: boolean;
    name?: string;
    picture?: string;
  }>(payloadB64);

  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.aud !== projectId) {
    throw new Error("Firebase token audience mismatch.");
  }
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new Error("Firebase token issuer mismatch.");
  }
  if (!payload.sub || payload.sub.length > 128) {
    throw new Error("Invalid Firebase subject claim.");
  }
  if (!payload.exp || payload.exp <= nowSec) {
    throw new Error("Firebase token has expired.");
  }
  if (!payload.iat || payload.iat > nowSec + 300) {
    throw new Error("Firebase token issued-at time is invalid.");
  }
  if (!payload.email) {
    throw new Error("Google account did not return an email address.");
  }

  return {
    uid: payload.sub,
    email: payload.email.toLowerCase(),
    emailVerified: Boolean(payload.email_verified),
    name: payload.name || payload.email.split("@")[0],
    picture: payload.picture || null,
  };
}
