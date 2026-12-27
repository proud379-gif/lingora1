"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, Check, Eye, EyeOff, Loader2 } from "lucide-react";
import { LingoraLogo } from "@/components/ui/Logo";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { BlurFade, DotPattern } from "@/components/ui/magic";
import { hasFirebaseConfigAsync } from "@/lib/firebase/client";
import { mapFirebaseAuthError, signUpWithEmailFirebase } from "@/lib/firebase/auth";
import { useI18n } from "@/lib/i18n/translations";

export default function RegisterPage() {
  const { t } = useI18n();
  const [nextPath, setNextPath] = useState<string | null>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [verificationLink, setVerificationLink] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qNext = params.get("next");
    if (qNext) setNextPath(qNext);

    const controller = new AbortController();
    fetch("/api/auth/me", {
      cache: "no-store",
      credentials: "same-origin",
      signal: controller.signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user) {
          window.location.replace(d.user.onboarding_completed ? "/dashboard" : "/onboarding");
        }
      })
      .catch(() => {});

    return () => controller.abort();
  }, []);

  const hasMinLen = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasDigit = /[0-9]/.test(password);
  const passwordsMatch = password.length > 0 && password === confirmPassword;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!hasMinLen || !hasUpper || !hasDigit) {
      setError(t("auth.errPasswordRules"));
      return;
    }
    if (!passwordsMatch) {
      setError(t("auth.errPasswordMatch"));
      return;
    }
    if (!acceptTerms) {
      setError(t("auth.errAcceptTerms"));
      return;
    }

    setLoading(true);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      if (await hasFirebaseConfigAsync()) {
        try {
          const fbUser = await signUpWithEmailFirebase({ fullName, email, password });
          window.location.assign(fbUser.onboarding_completed ? "/dashboard" : "/onboarding");
          return;
        } catch (fbErr) {
          setError(mapFirebaseAuthError(fbErr));
          return;
        }
      }

      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        signal: controller.signal,
        body: JSON.stringify({
          fullName,
          email,
          password,
          confirmPassword,
          acceptTerms,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || t("auth.errRegisterFailed"));
        return;
      }

      if (data.verificationUrl) {
        setVerificationLink(data.verificationUrl);
      } else {
        window.location.assign("/onboarding");
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        setError("การเชื่อมต่อใช้เวลานานเกินไป กรุณาลองอีกครั้ง");
      } else {
        setError("Network error while creating your account.");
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
            {t("auth.registerTitle")}
          </h1>
          <p className="mt-1.5 text-sm text-brand-muted">
            {t("auth.registerSubtitle")}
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
          {verificationLink ? (
            <div className="space-y-4">
              <div className="rounded-lg border border-brand-success/30 bg-brand-success/10 p-4 text-sm text-brand-text">
                <p className="font-semibold text-brand-success">{t("auth.registerSuccessTitle")}</p>
                <p className="mt-1 text-brand-muted">
                  {t("auth.registerSuccessDesc")}
                </p>
                <Link
                  href={verificationLink}
                  className="mt-3 inline-block font-mono text-xs font-semibold text-brand-primary underline break-all"
                >
                  {verificationLink}
                </Link>
              </div>
              <Link href="/onboarding" className="lingora-btn-primary w-full">
                {t("auth.continueOnboarding")}
              </Link>
            </div>
          ) : (
            <>
              {error && (
                <div className="flex items-start gap-2.5 rounded-lg border border-brand-danger/30 bg-brand-danger/5 px-3.5 py-3 text-sm text-brand-danger">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="fullName" className="block text-xs font-semibold text-brand-text mb-1.5">
                    {t("auth.fullName")}
                  </label>
                  <input
                    id="fullName"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Jordan Taylor"
                    className="lingora-input"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="email" className="block text-xs font-semibold text-brand-text mb-1.5">
                    {t("auth.emailLabel")}
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jordan@company.com"
                    className="lingora-input"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="password" className="block text-xs font-semibold text-brand-text mb-1.5">
                    {t("auth.passwordLabel")}
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create a strong password"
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

                  <div className="mt-2 grid grid-cols-3 gap-2 text-[11px]">
                    <span className={`flex items-center gap-1 ${hasMinLen ? "text-brand-success font-semibold" : "text-brand-muted"}`}>
                      <Check className="h-3 w-3" /> {t("auth.rule8Chars")}
                    </span>
                    <span className={`flex items-center gap-1 ${hasUpper ? "text-brand-success font-semibold" : "text-brand-muted"}`}>
                      <Check className="h-3 w-3" /> {t("auth.ruleUpper")}
                    </span>
                    <span className={`flex items-center gap-1 ${hasDigit ? "text-brand-success font-semibold" : "text-brand-muted"}`}>
                      <Check className="h-3 w-3" /> {t("auth.ruleNumber")}
                    </span>
                  </div>
                </div>

                <div>
                  <label htmlFor="confirmPassword" className="block text-xs font-semibold text-brand-text mb-1.5">
                    {t("auth.confirmPassword")}
                  </label>
                  <input
                    id="confirmPassword"
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat your password"
                    className="lingora-input"
                    required
                  />
                </div>

                <label className="flex items-start gap-2.5 text-xs text-brand-muted cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptTerms}
                    onChange={(e) => setAcceptTerms(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-brand-border text-brand-primary focus:ring-brand-primary"
                  />
                  <span>
                    {t("auth.acceptTerms")}
                  </span>
                </label>

                <button type="submit" disabled={loading} className="lingora-btn-primary w-full">
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{loading ? t("auth.creatingAccount") : t("auth.createAccount")}</span>
                </button>
              </form>

              <div className="relative flex items-center justify-center">
                <span className="w-full border-t border-brand-border" />
                <span className="bg-white px-3 text-[11px] font-medium uppercase text-brand-muted">
                  {t("auth.or")}
                </span>
                <span className="w-full border-t border-brand-border" />
              </div>
              <GoogleSignInButton onError={setError} nextPath={nextPath} />

              <div className="border-t border-brand-border pt-4 text-center text-xs text-brand-muted">
                {t("auth.alreadyHaveAccount")}{" "}
                <Link href="/login" className="font-semibold text-brand-primary hover:underline">
                  {t("nav.signIn")}
                </Link>
              </div>
            </>
          )}
          </div>
        </div>
      </BlurFade>
    </div>
  );
}
