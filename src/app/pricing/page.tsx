"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, Check, CreditCard, Loader2 } from "lucide-react";
import { AppShell } from "@/components/ui/AppShell";
import { LingoraLogo } from "@/components/ui/Logo";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { BorderBeam } from "@/components/ui/magic";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/lib/i18n/translations";
import type { SubscriptionRecord, UserProfile } from "@/types/lingora";

export default function PricingPage() {
  const { t } = useI18n();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [subscription, setSubscription] = useState<SubscriptionRecord | null>(null);
  const [stripeConfigured, setStripeConfigured] = useState(false);
  const [requiredEnvVars, setRequiredEnvVars] = useState<string[]>([]);
  const [checkoutError, setCheckoutError] = useState("");
  const [processing, setProcessing] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then(async (me) => {
        if (me.user) {
          setUser(me.user);
          const billRes = await fetch("/api/billing");
          if (billRes.ok) {
            const b = await billRes.json();
            setSubscription(b.subscription);
            setStripeConfigured(Boolean(b.stripeConfigured));
            setRequiredEnvVars(b.requiredEnvVars || []);
          }
        }
      })
      .finally(() => setLoading(false));
  }, []);

  async function startCheckout(planCode: "pro_monthly" | "pro_yearly") {
    setCheckoutError("");
    setProcessing(planCode);
    try {
      const res = await fetch("/api/billing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCheckoutError(data.error || "Unable to initiate checkout.");
        return;
      }
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      }
    } finally {
      setProcessing(null);
    }
  }

  const content = (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="space-y-2">
        <span className="font-mono text-xs font-semibold uppercase tracking-wider text-brand-primary">
          {t("pricing.tag")}
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-brand-text">
          {t("pricing.title")}
        </h1>
        <p className="text-sm text-brand-muted max-w-2xl">
          {t("pricing.subtitle")}
        </p>
      </div>

      {user && subscription && (
        <div className="lingora-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <CreditCard className="h-5 w-5 text-brand-primary" />
            <div>
              <div className="text-sm font-bold text-brand-text">
                {t("pricing.currentTier")} <span className="uppercase">{user.subscription_tier}</span>
              </div>
              <div className="text-xs text-brand-muted">
                {t("pricing.planCode")} {subscription.plan_code} · {t("pricing.status")} {subscription.status}
              </div>
            </div>
          </div>
          <span
            className={`rounded-md px-3 py-1 text-xs font-semibold ${
              stripeConfigured
                ? "bg-brand-success/10 text-brand-success"
                : "bg-brand-warning/15 text-brand-text"
            }`}
          >
            {stripeConfigured ? t("pricing.stripeActive") : t("pricing.stripePending")}
          </span>
        </div>
      )}

      {checkoutError && (
        <div className="rounded-xl border border-brand-warning/50 bg-brand-warning/10 p-4 space-y-2 text-sm">
          <div className="flex items-center gap-2 font-bold text-brand-text">
            <AlertCircle className="h-4 w-4 text-brand-warning" />
            <span>{t("pricing.configRequired")}</span>
          </div>
          <p className="text-xs text-brand-text/90">{checkoutError}</p>
          {requiredEnvVars.length > 0 && (
            <div className="font-mono text-[11px] text-brand-muted">
              {t("pricing.requiredEnv")} {requiredEnvVars.join(", ")}
            </div>
          )}
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-6">
        {/* Free */}
        <div className="lingora-card p-6 flex flex-col justify-between">
          <div>
            <div className="text-sm font-semibold text-brand-muted">{t("pricing.freeTitle")}</div>
            <div className="mt-2 font-mono text-3xl font-bold text-brand-text">$0</div>
            <p className="mt-2 text-xs text-brand-muted">
              {t("pricing.freeDesc")}
            </p>
            <ul className="mt-5 space-y-2.5 text-xs text-brand-text">
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-brand-success" /> {t("pricing.freeFeat1")}
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-brand-success" /> {t("pricing.freeFeat2")}
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-brand-success" /> {t("pricing.freeFeat3")}
              </li>
            </ul>
          </div>
          <div className="mt-6">
            {user ? (
              <Link href="/learn" className="lingora-btn-secondary w-full text-xs">
                {t("pricing.freeBtnAuth")}
              </Link>
            ) : (
              <Link href="/register" className="lingora-btn-secondary w-full text-xs">
                {t("pricing.freeBtnGuest")}
              </Link>
            )}
          </div>
        </div>

        {/* Pro Monthly */}
        <div className="relative overflow-hidden rounded-2xl border-2 border-brand-primary bg-white p-6 shadow-elevated flex flex-col justify-between">
          <BorderBeam size={170} duration={11} colorFrom="#4263EB" colorTo="#EC4899" />
          <div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-brand-primary">{t("pricing.proMonthlyTitle")}</span>
              <Badge variant="pink" className="text-[10px]">
                {t("pricing.popularBadge")}
              </Badge>
            </div>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="font-mono text-3xl font-bold text-brand-text">$14</span>
              <span className="text-xs text-brand-muted">{t("pricing.perMonth")}</span>
            </div>
            <p className="mt-2 text-xs text-brand-muted">
              {t("pricing.proMonthlyDesc")}
            </p>
            <ul className="mt-5 space-y-2.5 text-xs text-brand-text">
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-brand-primary" /> {t("pricing.proFeat1")}
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-brand-primary" /> {t("pricing.proFeat2")}
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-brand-primary" /> {t("pricing.proFeat3")}
              </li>
            </ul>
          </div>
          <div className="mt-6">
            {user ? (
              <button
                type="button"
                disabled={processing !== null || user.subscription_tier === "pro"}
                onClick={() => startCheckout("pro_monthly")}
                className="lingora-btn-primary w-full text-xs"
              >
                {processing === "pro_monthly" && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>
                  {user.subscription_tier === "pro" ? t("pricing.proActive") : t("pricing.subscribeMonthly")}
                </span>
              </button>
            ) : (
              <Link href="/register" className="lingora-btn-primary w-full text-xs">
                {t("pricing.getStarted")}
              </Link>
            )}
          </div>
        </div>

        {/* Pro Yearly */}
        <div className="lingora-card p-6 flex flex-col justify-between">
          <div>
            <div className="text-sm font-bold text-brand-secondary">{t("pricing.proAnnualTitle")}</div>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="font-mono text-3xl font-bold text-brand-text">$120</span>
              <span className="text-xs text-brand-muted">{t("pricing.perYear")}</span>
            </div>
            <p className="mt-2 text-xs text-brand-muted">
              {t("pricing.proAnnualDesc")}
            </p>
            <ul className="mt-5 space-y-2.5 text-xs text-brand-text">
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-brand-secondary" /> {t("pricing.annFeat1")}
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-brand-secondary" /> {t("pricing.annFeat2")}
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-brand-secondary" /> {t("pricing.annFeat3")}
              </li>
            </ul>
          </div>
          <div className="mt-6">
            {user ? (
              <button
                type="button"
                disabled={processing !== null || user.subscription_tier === "pro"}
                onClick={() => startCheckout("pro_yearly")}
                className="lingora-btn-secondary w-full text-xs"
              >
                {processing === "pro_yearly" && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>
                  {user.subscription_tier === "pro" ? t("pricing.proActive") : t("pricing.subscribeAnnual")}
                </span>
              </button>
            ) : (
              <Link href="/register" className="lingora-btn-secondary w-full text-xs">
                {t("pricing.getStarted")}
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-bg flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand-primary" />
      </div>
    );
  }

  if (user) {
    return <AppShell user={user}>{content}</AppShell>;
  }

  return (
    <div className="min-h-screen bg-brand-bg">
      <header className="border-b border-brand-border bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <LingoraLogo href="/" />
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Link href="/login" className="lingora-btn-secondary">
              {t("nav.signIn")}
            </Link>
            <Link href="/register" className="lingora-btn-primary">
              {t("auth.createAccount")}
            </Link>
          </div>
        </div>
      </header>
      <main className="px-4 py-12 sm:px-6 lg:px-8">{content}</main>
    </div>
  );
}
