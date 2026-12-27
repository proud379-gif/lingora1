export function isSupabaseConfigured(): boolean {
  const driver = process.env.LINGORA_DB_DRIVER ?? "auto";
  if (driver === "sqlite") return false;
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function isSupabaseServiceConfigured(): boolean {
  return isSupabaseConfigured() && Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function isFirebaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
      process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN &&
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID &&
      process.env.NEXT_PUBLIC_FIREBASE_APP_ID
  );
}

export function isGoogleAuthEnabled(): boolean {
  return isFirebaseConfigured();
}

export function isStripeConfigured(): boolean {
  return Boolean(
    process.env.STRIPE_SECRET_KEY &&
      process.env.STRIPE_WEBHOOK_SECRET &&
      process.env.STRIPE_PRO_MONTHLY_PRICE_ID
  );
}

/**
 * Resolves the canonical public base URL for auth callbacks, magic links, and emails.
 * Checks request proxy headers first (works accurately behind Railway/Render/Vercel/LAN),
 * then platform env vars, then NEXT_PUBLIC_APP_URL, then localhost fallback.
 */
export function getAppUrl(req?: Request): string {
  if (req) {
    const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
    const host = forwardedHost || req.headers.get("host")?.trim();
    const forwardedProto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
    if (host) {
      const proto =
        forwardedProto ||
        (host.startsWith("localhost") || host.startsWith("127.0.0.1") || /^192\.168\./.test(host) || /^10\./.test(host)
          ? "http"
          : "https");
      return `${proto}://${host}`.replace(/\/+$/, "");
    }
    try {
      const parsed = new URL(req.url);
      if (parsed.origin && parsed.origin !== "null") {
        return parsed.origin.replace(/\/+$/, "");
      }
    } catch {
      // Fall through to env vars
    }
  }

  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  }
  if (process.env.RENDER_EXTERNAL_URL) {
    return process.env.RENDER_EXTERNAL_URL.replace(/\/+$/, "");
  }
  if (process.env.RAILWAY_PUBLIC_DOMAIN) {
    return `https://${process.env.RAILWAY_PUBLIC_DOMAIN.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  }
  return "http://localhost:3000";
}

/**
 * Determines whether cookies should carry the Secure attribute for a given request.
 * Production HTTPS (Railway/Render/proxies) always receives Secure=true, while plain HTTP
 * local or LAN mobile testing (http://192.168.x.x:3000) keeps cookies usable on iOS/Android.
 */
export function isSecureRequest(req?: Request): boolean {
  if (req) {
    const proto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
    if (proto === "https") return true;
    if (proto === "http") return false;
    try {
      const parsed = new URL(req.url);
      return parsed.protocol === "https:";
    } catch {
      // Fall through
    }
  }
  if (process.env.RAILWAY_PUBLIC_DOMAIN || process.env.RENDER_EXTERNAL_URL) return true;
  if (process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://")) return true;
  return false;
}

/**
 * Prevents open-redirect attacks while ensuring post-login redirects always stay inside the app.
 */
export function sanitizeRedirectPath(
  raw: string | null | undefined,
  fallback = "/dashboard"
): string {
  if (!raw || typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }
  if (trimmed === "/login" || trimmed === "/register" || trimmed === "/magic-login") {
    return fallback;
  }
  return trimmed;
}

export function getSessionSecret(): string {
  const secret = process.env.LINGORA_SESSION_SECRET;
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("LINGORA_SESSION_SECRET must be set in production.");
  }
  return "lingora-local-dev-fallback-secret-32chars";
}
