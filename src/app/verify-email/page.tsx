"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, MailCheck, AlertCircle } from "lucide-react";
import { LingoraLogo } from "@/components/ui/Logo";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { useI18n } from "@/lib/i18n/translations";

function VerifyEmailContent() {
  const { t } = useI18n();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [status, setStatus] = useState<"idle" | "verifying" | "verified" | "error">(
    token ? "verifying" : "idle"
  );
  const [message, setMessage] = useState("");
  const [resending, setResending] = useState(false);
  const [devUrl, setDevUrl] = useState("");

  useEffect(() => {
    if (!token) return;
    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "verify", token }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          setStatus("error");
          setMessage(data.error || "Invalid or expired verification link.");
        } else {
          setStatus("verified");
          setMessage(data.message || "Email verified.");
        }
      })
      .catch(() => {
        setStatus("error");
        setMessage("Unable to verify email.");
      });
  }, [token]);

  async function handleResend() {
    setResending(true);
    setDevUrl("");
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "resend" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setMessage(data.error || "Unable to resend verification link.");
      } else {
        setMessage(data.message);
        if (data.devVerificationUrl) setDevUrl(data.devVerificationUrl);
      }
    } finally {
      setResending(false);
    }
  }

  return (
    <div className="lingora-card p-6 sm:p-8 space-y-5 text-center">
      {status === "verifying" && (
        <div className="py-6 space-y-3">
          <Loader2 className="h-8 w-8 animate-spin text-brand-primary mx-auto" />
          <p className="text-sm text-brand-muted">{t("auth.verifyChecking")}</p>
        </div>
      )}

      {status === "verified" && (
        <div className="space-y-4">
          <CheckCircle2 className="h-10 w-10 text-brand-success mx-auto" />
          <h2 className="text-lg font-bold text-brand-text">{t("auth.verifySuccessTitle")}</h2>
          <p className="text-sm text-brand-muted">{message}</p>
          <Link href="/dashboard" className="lingora-btn-primary w-full">
            {t("auth.goToDashboard")}
          </Link>
        </div>
      )}

      {status === "error" && (
        <div className="space-y-4">
          <AlertCircle className="h-10 w-10 text-brand-danger mx-auto" />
          <h2 className="text-lg font-bold text-brand-text">{t("auth.verifyErrorTitle")}</h2>
          <p className="text-sm text-brand-danger">{message}</p>
          <button
            type="button"
            onClick={handleResend}
            disabled={resending}
            className="lingora-btn-secondary w-full"
          >
            {resending ? t("auth.sendingLink") : t("auth.resendVerifyBtn")}
          </button>
        </div>
      )}

      {status === "idle" && (
        <div className="space-y-4">
          <MailCheck className="h-10 w-10 text-brand-primary mx-auto" />
          <h2 className="text-lg font-bold text-brand-text">{t("auth.verifyTitle")}</h2>
          <p className="text-sm text-brand-muted">
            {t("auth.verifyDesc")}
          </p>
          {message && <p className="text-xs font-medium text-brand-success">{message}</p>}
          {devUrl && (
            <Link href={devUrl} className="block font-mono text-xs text-brand-primary underline break-all">
              {devUrl}
            </Link>
          )}
          <button
            type="button"
            onClick={handleResend}
            disabled={resending}
            className="lingora-btn-primary w-full"
          >
            {resending ? t("auth.sendingLink") : t("auth.sendVerifyBtn")}
          </button>
          <Link href="/dashboard" className="block text-xs font-semibold text-brand-muted hover:text-brand-text">
            {t("auth.returnToDashboard")}
          </Link>
        </div>
      )}
    </div>
  );
}

export default function VerifyEmailPage() {
  const { t } = useI18n();
  return (
    <div className="min-h-screen bg-brand-bg flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="flex justify-end">
          <LanguageSwitcher />
        </div>
        <div className="flex flex-col items-center">
          <LingoraLogo href="/" />
        </div>
        <Suspense fallback={<div className="lingora-card p-8 text-center text-sm text-brand-muted">{t("common.loading")}</div>}>
          <VerifyEmailContent />
        </Suspense>
      </div>
    </div>
  );
}
