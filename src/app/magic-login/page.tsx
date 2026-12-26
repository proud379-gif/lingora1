"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { LingoraLogo } from "@/components/ui/Logo";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { useI18n } from "@/lib/i18n/translations";

function MagicLoginVerifier() {
  const { t } = useI18n();
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token");
  const [status, setStatus] = useState<"verifying" | "success" | "error">(
    token ? "verifying" : "error"
  );
  const [errorMsg, setErrorMsg] = useState(
    token ? "" : "Missing sign-in token in link."
  );

  useEffect(() => {
    if (!token) return;
    fetch("/api/auth/magic-link/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          setStatus("error");
          setErrorMsg(data.error || "Sign-in link is invalid or expired.");
          return;
        }
        setStatus("success");
        const nextPath =
          data.user && !data.user.onboarding_completed ? "/onboarding" : "/dashboard";
        setTimeout(() => {
          router.replace(nextPath);
          router.refresh();
        }, 700);
      })
      .catch(() => {
        setStatus("error");
        setErrorMsg("Network error while verifying sign-in link.");
      });
  }, [token, router]);

  return (
    <div className="lingora-card p-8 text-center space-y-4">
      {status === "verifying" && (
        <div className="py-4 space-y-3">
          <Loader2 className="h-8 w-8 animate-spin text-brand-primary mx-auto" />
          <h1 className="text-lg font-bold text-brand-text">{t("auth.magicVerifyingTitle")}</h1>
          <p className="text-sm text-brand-muted">
            {t("auth.magicVerifyingDesc")}
          </p>
        </div>
      )}

      {status === "success" && (
        <div className="py-4 space-y-3">
          <CheckCircle2 className="h-10 w-10 text-brand-success mx-auto" />
          <h1 className="text-lg font-bold text-brand-text">{t("auth.magicSuccessTitle")}</h1>
          <p className="text-sm text-brand-muted">{t("auth.magicSuccessDesc")}</p>
        </div>
      )}

      {status === "error" && (
        <div className="py-4 space-y-4">
          <AlertCircle className="h-10 w-10 text-brand-danger mx-auto" />
          <h1 className="text-lg font-bold text-brand-text">{t("auth.magicExpiredTitle")}</h1>
          <p className="text-sm text-brand-danger">{errorMsg}</p>
          <Link href="/login" className="lingora-btn-primary w-full">
            {t("auth.magicRequestNew")}
          </Link>
        </div>
      )}
    </div>
  );
}

export default function MagicLoginPage() {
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
        <Suspense
          fallback={
            <div className="lingora-card p-8 text-center text-sm text-brand-muted">
              {t("common.loading")}
            </div>
          }
        >
          <MagicLoginVerifier />
        </Suspense>
      </div>
    </div>
  );
}
