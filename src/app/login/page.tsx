"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, Mail } from "lucide-react";
import { LingoraLogo } from "@/components/ui/Logo";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { BlurFade, DotPattern } from "@/components/ui/magic";
import { hasFirebaseConfigAsync } from "@/lib/firebase/client";
import { mapFirebaseAuthError, signInWithEmailFirebase } from "@/lib/firebase/auth";
import { useI18n } from "@/lib/i18n/translations";

function resolveSafeNext(raw: string | null | undefined, onboardingCompleted: boolean): string {
  if (!onboardingCompleted) return "/onboarding";
  if (
    raw &&
    raw.startsWith("/") &&
    !raw.startsWith("//") &&
    !raw.startsWith("/\\") &&
    raw !== "/login" &&
    raw !== "/register"
  ) {
    return raw;
  }
  return "/dashboard";
}

export default function LoginPage() {
  const { t } = useI18n();
  const [nextPath, setNextPath] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<"magic" | "password">("magic");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [magicResult, setMagicResult] = useState<{
    message: string;
    emailSent: boolean;
    devMagicLinkUrl?: string;
  } | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qNext = params.get("next");
    if (qNext) setNextPath(qNext);
    if (params.get("error") === "oauth_callback_failed") {
      setError("การเข้าสู่ระบบไม่สำเร็จ กรุณาลองอีกครั้ง");
    }

    // If the user already holds a valid session cookie, return them straight into the app
    const controller = new AbortController();
    fetch("/api/auth/me", {
      cache: "no-store",
      credentials: "same-origin",
      signal: controller.signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user) {
          const dest = resolveSafeNext(qNext, Boolean(d.user.onboarding_completed));
          window.location.replace(dest);
        }
      })
      .catch(() => {});

    return () => controller.abort();
  }, []);

  async function handlePasswordLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError(t("auth.errMissingCreds"));
      return;
    }

    setLoading(true);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      if (await hasFirebaseConfigAsync()) {
        try {
          const fbUser = await signInWithEmailFirebase({ email, password });
          window.location.assign(resolveSafeNext(nextPath, Boolean(fbUser.onboarding_completed)));
          return;
        } catch (fbErr) {
          const code = (fbErr as { code?: string })?.code || "";
          // Allow existing local accounts to sign in cleanly if not migrated to Firebase yet
          if (code !== "auth/user-not-found" && code !== "auth/invalid-credential") {
            setError(mapFirebaseAuthError(fbErr));
            return;
          }
        }
      }

      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        signal: controller.signal,
        body: JSON.stringify({ email, password, rememberMe }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || t("auth.errSignInFailed"));
        return;
      }
      window.location.assign(resolveSafeNext(nextPath, Boolean(data.user?.onboarding_completed)));
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        setError("การเชื่อมต่อใช้เวลานานเกินไป กรุณาลองอีกครั้ง");
      } else {
        setError(t("auth.errNetwork"));
      }
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  }

  async function handleMagicLinkSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMagicResult(null);
    if (!email.trim()) {
      setError(t("auth.errMissingEmail"));
      return;
    }

    setLoading(true);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch("/api/auth/magic-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        signal: controller.signal,
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Unable to send sign-in link.");
        return;
      }
      setMagicResult({
        message: data.message,
        emailSent: Boolean(data.emailSent),
        devMagicLinkUrl: data.devMagicLinkUrl,
      });
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        setError("การเชื่อมต่อใช้เวลานานเกินไป กรุณาลองอีกครั้ง");
      } else {
        setError("Network error while issuing sign-in link.");
      }
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen bg-brand-bg flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 overflow-hidden">
      <DotPattern className="[mask-image:radial-gradient(560px_circle_at_50%_30%,white,transparent)] opacity-55" />
      <BlurFade className="relative mx-auto w-full max-w-md space-y-6">
        <div className="flex justify-end">
          <LanguageSwitcher />
        </div>
        <div className="flex flex-col items-center text-center">
          <LingoraLogo href="/" />
          <h1 className="mt-6 text-2xl font-bold tracking-tight text-brand-text">
            {t("auth.loginTitle")}
          </h1>
          <p className="mt-1.5 text-sm text-brand-muted">
            {t("auth.loginSubtitle")}
          </p>
        </div>

        <div className="lingora-card overflow-hidden shadow-elevated">
          <div className="grid grid-cols-5 h-1">
            <div className="bg-brand-primary" />
            <div className="bg-brand-secondary" />
            <div className="bg-brand-mint" />
            <div className="bg-brand-amber" />
            <div className="bg-brand-pink" />
          </div>
          <div className="p-6 sm:p-8 space-y-5">
          {/* Method Toggle */}
          <div className="grid grid-cols-2 rounded-xl border border-brand-border bg-brand-bg p-1">
            <button
              type="button"
              onClick={() => {
                setAuthMode("magic");
                setError("");
              }}
              className={`relative rounded-lg py-2 text-xs font-semibold transition-colors ${
                authMode === "magic" ? "text-brand-primary" : "text-brand-muted hover:text-brand-text"
              }`}
            >
              {authMode === "magic" && (
                <motion.span
                  layoutId="auth-mode-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-lg bg-white shadow-sm"
                />
              )}
              <span className="relative z-10">{t("auth.tabEmailLink")}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode("password");
                setError("");
              }}
              className={`relative rounded-lg py-2 text-xs font-semibold transition-colors ${
                authMode === "password" ? "text-brand-primary" : "text-brand-muted hover:text-brand-text"
              }`}
            >
              {authMode === "password" && (
                <motion.span
                  layoutId="auth-mode-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-lg bg-white shadow-sm"
                />
              )}
              <span className="relative z-10">{t("auth.tabPassword")}</span>
            </button>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 rounded-lg border border-brand-danger/30 bg-brand-danger/5 px-3.5 py-3 text-sm text-brand-danger">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {authMode === "magic" ? (
            <div className="space-y-4">
              {magicResult ? (
                <div className="space-y-4 rounded-xl border border-brand-success/30 bg-brand-success/10 p-4 text-sm">
                  <div className="flex items-center gap-2 font-bold text-brand-success">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>
                      {magicResult.emailSent
                        ? t("auth.magicSentTitle")
                        : t("auth.magicReadyTitle")}
                    </span>
                  </div>
                  <p className="text-xs text-brand-text leading-relaxed">
                    {magicResult.message}
                  </p>
                  {magicResult.devMagicLinkUrl && (
                    <div className="space-y-2 pt-1">
                      <Link
                        href={magicResult.devMagicLinkUrl}
                        className="lingora-btn-primary w-full text-xs"
                      >
                        <Mail className="h-4 w-4" />
                        <span>{t("auth.magicClickToSignIn")}</span>
                      </Link>
                      <p className="font-mono text-[11px] text-brand-muted break-all">
                        {magicResult.devMagicLinkUrl}
                      </p>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setMagicResult(null)}
                    className="text-xs font-semibold text-brand-primary hover:underline"
                  >
                    {t("auth.magicUseDifferentEmail")}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleMagicLinkSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="magic-email"
                      className="block text-xs font-semibold text-brand-text mb-1.5"
                    >
                      {t("auth.emailLabel")}
                    </label>
                    <input
                      id="magic-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="lingora-input"
                      required
                    />
                    <p className="mt-1.5 text-[11px] text-brand-muted">
                      {t("auth.magicHelp")}
                    </p>
                  </div>

                  <button type="submit" disabled={loading} className="lingora-btn-primary w-full">
                    {loading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Mail className="h-4 w-4" />
                    )}
                    <span>{loading ? t("auth.sendingLink") : t("auth.sendMagicLink")}</span>
                  </button>
                </form>
              )}
            </div>
          ) : (
            <form onSubmit={handlePasswordLogin} className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-xs font-semibold text-brand-text mb-1.5">
                  {t("auth.emailLabel")}
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@lingora.app"
                  className="lingora-input"
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="password" className="text-xs font-semibold text-brand-text">
                    {t("auth.passwordLabel")}
                  </label>
                  <Link
                    href="/forgot-password"
                    className="text-xs font-semibold text-brand-primary hover:underline"
                  >
                    {t("auth.forgotPassword")}
                  </Link>
                </div>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t("auth.passwordPlaceholder")}
                    className="lingora-input pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-muted hover:text-brand-text"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-brand-muted cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-brand-border text-brand-primary focus:ring-brand-primary"
                />
                <span>{t("auth.rememberMe")}</span>
              </label>

              <button type="submit" disabled={loading} className="lingora-btn-primary w-full">
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{loading ? t("auth.signingIn") : t("auth.signInPassword")}</span>
              </button>
            </form>
          )}

          <div className="relative flex items-center justify-center">
            <span className="w-full border-t border-brand-border" />
            <span className="bg-white px-3 text-[11px] font-medium uppercase text-brand-muted">
              {t("auth.or")}
            </span>
            <span className="w-full border-t border-brand-border" />
          </div>
          <GoogleSignInButton onError={setError} nextPath={nextPath} />

          <div className="border-t border-brand-border pt-4 text-center text-xs text-brand-muted">
            {t("auth.newToLingora")}{" "}
            <Link href="/register" className="font-semibold text-brand-primary hover:underline">
              {t("auth.createAccount")}
            </Link>
          </div>
          </div>
        </div>
      </BlurFade>
    </div>
  );
}
