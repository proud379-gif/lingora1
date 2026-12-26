"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
import { LingoraLogo } from "@/components/ui/Logo";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { useI18n } from "@/lib/i18n/translations";

function ResetPasswordForm() {
  const { t } = useI18n();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError(t("auth.errPasswordMatch"));
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: token || undefined, password, confirmPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Password reset failed.");
        return;
      }
      setDone(true);
    } catch {
      setError("Network error while resetting password.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="lingora-card p-6 sm:p-8 space-y-5">
      {done ? (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-lg border border-brand-success/30 bg-brand-success/10 p-4 text-sm">
            <CheckCircle2 className="h-5 w-5 text-brand-success shrink-0" />
            <div>
              <p className="font-semibold text-brand-text">{t("auth.passwordUpdatedTitle")}</p>
              <p className="mt-1 text-brand-muted">
                {t("auth.passwordUpdatedDesc")}
              </p>
            </div>
          </div>
          <Link href="/login" className="lingora-btn-primary w-full">
            {t("auth.signInNow")}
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
              <label htmlFor="password" className="block text-xs font-semibold text-brand-text mb-1.5">
                {t("auth.newPassword")}
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 chars, 1 uppercase, 1 number"
                  className="lingora-input pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-muted"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-xs font-semibold text-brand-text mb-1.5">
                {t("auth.confirmNewPassword")}
              </label>
              <input
                id="confirmPassword"
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat new password"
                className="lingora-input"
                required
              />
            </div>

            <button type="submit" disabled={loading} className="lingora-btn-primary w-full">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{loading ? t("auth.updatingPassword") : t("auth.updatePassword")}</span>
            </button>
          </form>
        </>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
  const { t } = useI18n();
  return (
    <div className="min-h-screen bg-brand-bg flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="flex justify-end">
          <LanguageSwitcher />
        </div>
        <div className="flex flex-col items-center text-center">
          <LingoraLogo href="/" />
          <h1 className="mt-6 text-2xl font-bold tracking-tight text-brand-text">
            {t("auth.resetTitle")}
          </h1>
          <p className="mt-1.5 text-sm text-brand-muted">
            {t("auth.resetSubtitle")}
          </p>
        </div>

        <Suspense fallback={<div className="lingora-card p-8 text-center text-sm text-brand-muted">{t("common.loading")}</div>}>
          <ResetPasswordForm />
        </Suspense>
      </div>
    </div>
  );
}
