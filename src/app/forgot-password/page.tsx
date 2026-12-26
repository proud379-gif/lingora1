"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { LingoraLogo } from "@/components/ui/Logo";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { useI18n } from "@/lib/i18n/translations";

export default function ForgotPasswordPage() {
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [devResetUrl, setDevResetUrl] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    setDevResetUrl("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to issue reset link.");
        return;
      }
      setMessage(data.message);
      if (data.devResetUrl) setDevResetUrl(data.devResetUrl);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-brand-bg flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="flex justify-end">
          <LanguageSwitcher />
        </div>
        <div className="flex flex-col items-center text-center">
          <LingoraLogo href="/" />
          <h1 className="mt-6 text-2xl font-bold tracking-tight text-brand-text">
            {t("auth.forgotTitle")}
          </h1>
          <p className="mt-1.5 text-sm text-brand-muted">
            {t("auth.forgotSubtitle")}
          </p>
        </div>

        <div className="lingora-card p-6 sm:p-8 space-y-5">
          {error && (
            <div className="flex items-start gap-2.5 rounded-lg border border-brand-danger/30 bg-brand-danger/5 px-3.5 py-3 text-sm text-brand-danger">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {message && (
            <div className="space-y-3 rounded-lg border border-brand-success/30 bg-brand-success/10 p-4 text-sm text-brand-text">
              <div className="flex items-center gap-2 font-semibold text-brand-success">
                <CheckCircle2 className="h-4 w-4" />
                <span>{t("auth.resetIssuedTitle")}</span>
              </div>
              <p className="text-brand-muted">{message}</p>
              {devResetUrl && (
                <Link
                  href={devResetUrl}
                  className="block font-mono text-xs font-semibold text-brand-primary underline break-all"
                >
                  {devResetUrl}
                </Link>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-xs font-semibold text-brand-text mb-1.5">
                {t("auth.emailLabel")}
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="lingora-input"
                required
              />
            </div>

            <button type="submit" disabled={loading} className="lingora-btn-primary w-full">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{loading ? t("auth.sendingReset") : t("auth.sendResetLink")}</span>
            </button>
          </form>

          <div className="border-t border-brand-border pt-4 text-center text-xs text-brand-muted">
            {t("auth.rememberedPassword")}{" "}
            <Link href="/login" className="font-semibold text-brand-primary hover:underline">
              {t("auth.backToSignIn")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
