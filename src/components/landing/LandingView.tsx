"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Globe2,
  Headphones,
  Layers,
  Mic,
  PenTool,
  Sparkles,
} from "lucide-react";
import { LingoraLogo } from "@/components/ui/Logo";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { InteractivePreview } from "@/components/landing/InteractivePreview";
import { BlurFade, BorderBeam, DotPattern, NumberTicker } from "@/components/ui/magic";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/lib/i18n/translations";

const CEFR_ROWS = [
  { level: "A1", titleKey: "landing.cefrA1Title", descKey: "landing.cefrA1Desc", variant: "mint" as const },
  { level: "A2", titleKey: "landing.cefrA2Title", descKey: "landing.cefrA2Desc", variant: "blue" as const },
  { level: "B1", titleKey: "landing.cefrB1Title", descKey: "landing.cefrB1Desc", variant: "violet" as const },
  { level: "B2", titleKey: "landing.cefrB2Title", descKey: "landing.cefrB2Desc", variant: "pink" as const },
  { level: "C1", titleKey: "landing.cefrC1Title", descKey: "landing.cefrC1Desc", variant: "amber" as const },
  { level: "C2", titleKey: "landing.cefrC2Title", descKey: "landing.cefrC2Desc", variant: "neutral" as const },
] as const;

export function LandingView({ isSignedIn }: { isSignedIn: boolean }) {
  const { t } = useI18n();

  const pillars = [
    {
      icon: Layers,
      title: t("landing.pillar1Title"),
      desc: t("landing.pillar1Desc"),
      box: "bg-brand-primarySoft text-brand-primary border-brand-primary/20",
    },
    {
      icon: Sparkles,
      title: t("landing.pillar2Title"),
      desc: t("landing.pillar2Desc"),
      box: "bg-brand-secondarySoft text-brand-secondary border-brand-secondary/20",
    },
    {
      icon: Headphones,
      title: t("landing.pillar3Title"),
      desc: t("landing.pillar3Desc"),
      box: "bg-brand-mintSoft text-brand-mint border-brand-mint/25",
    },
    {
      icon: Mic,
      title: t("landing.pillar4Title"),
      desc: t("landing.pillar4Desc"),
      box: "bg-brand-pinkSoft text-brand-pink border-brand-pink/25",
    },
    {
      icon: Globe2,
      title: t("landing.pillar5Title"),
      desc: t("landing.pillar5Desc"),
      box: "bg-brand-amberSoft text-[#B97A09] border-brand-amber/30",
    },
    {
      icon: PenTool,
      title: t("landing.pillar6Title"),
      desc: t("landing.pillar6Desc"),
      box: "bg-brand-primarySoft text-brand-primary border-brand-primary/20",
    },
  ];

  return (
    <div className="min-h-screen bg-brand-bg text-brand-text">
      <header className="sticky top-0 z-40 border-b border-brand-border bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <LingoraLogo href="/" />
          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-brand-muted">
            <a href="#curriculum" className="hover:text-brand-primary transition-colors">
              {t("nav.curriculum")}
            </a>
            <a href="#methodology" className="hover:text-brand-secondary transition-colors">
              {t("nav.methodology")}
            </a>
            <a href="#plans" className="hover:text-brand-pink transition-colors">
              {t("nav.plans")}
            </a>
          </nav>
          <div className="flex items-center gap-2.5 sm:gap-3">
            <LanguageSwitcher />
            {isSignedIn ? (
              <Link href="/dashboard" className="lingora-btn-primary">
                <span>{t("nav.openDashboard")}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link href="/login" className="lingora-btn-secondary">
                  {t("nav.signIn")}
                </Link>
                <Link href="/register" className="hidden sm:inline-flex lingora-btn-primary">
                  {t("nav.startLearning")}
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero with architectural DotPattern & vibrant multi-color highlights */}
      <section className="relative overflow-hidden">
        <DotPattern className="[mask-image:radial-gradient(620px_circle_at_70%_35%,white,transparent)] opacity-60" />

        <div className="relative mx-auto max-w-7xl px-4 pt-12 pb-16 sm:px-6 lg:px-8 lg:pt-20 lg:pb-24">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6 space-y-6">
              <BlurFade delay={0.04}>
                <div className="inline-flex items-center gap-2.5 rounded-full border border-brand-border bg-white px-3.5 py-1.5 text-xs font-semibold text-brand-text shadow-sm">
                  <span className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-brand-primary" />
                    <span className="h-2 w-2 rounded-full bg-brand-mint" />
                    <span className="h-2 w-2 rounded-full bg-brand-amber" />
                    <span className="h-2 w-2 rounded-full bg-brand-pink" />
                  </span>
                  <span>{t("landing.badge")}</span>
                </div>
              </BlurFade>

              <BlurFade delay={0.1}>
                <h1 className="font-display text-4xl sm:text-5xl lg:text-[56px] tracking-tight text-brand-text leading-[1.06]">
                  {t("landing.heroTitle1")} <br />
                  <span className="text-brand-primary">{t("landing.heroTitle2")}</span>
                </h1>
              </BlurFade>

              <BlurFade delay={0.16}>
                <p className="max-w-xl text-base sm:text-lg text-brand-muted leading-relaxed">
                  {t("landing.heroSubtitle")}
                </p>
              </BlurFade>

              <BlurFade delay={0.22}>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link href={isSignedIn ? "/dashboard" : "/register"} className="lingora-btn-primary px-6 py-3">
                    <span>{isSignedIn ? t("landing.ctaContinue") : t("landing.ctaCreate")}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link href="/learn" className="lingora-btn-secondary px-5 py-3">
                    {t("landing.ctaExplore")}
                  </Link>
                </div>
              </BlurFade>

              <BlurFade delay={0.28}>
                <div className="grid grid-cols-3 gap-4 border-t border-brand-border pt-6 max-w-lg">
                  <div className="rounded-xl bg-white border border-brand-border p-3.5 shadow-sm">
                    <div className="font-mono text-2xl font-bold text-brand-primary">
                      <NumberTicker value={7} />
                    </div>
                    <div className="text-xs text-brand-muted mt-0.5 font-medium">
                      {t("landing.statLanguages")}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white border border-brand-border p-3.5 shadow-sm">
                    <div className="font-mono text-2xl font-bold text-brand-mint">
                      <NumberTicker value={9} />
                    </div>
                    <div className="text-xs text-brand-muted mt-0.5 font-medium">
                      {t("landing.statEngines")}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white border border-brand-border p-3.5 shadow-sm">
                    <div className="font-mono text-2xl font-bold text-brand-secondary">A1–C2</div>
                    <div className="text-xs text-brand-muted mt-0.5 font-medium">
                      {t("landing.statCefr")}
                    </div>
                  </div>
                </div>
              </BlurFade>
            </div>

            <BlurFade delay={0.14} className="lg:col-span-6">
              <InteractivePreview />
            </BlurFade>
          </div>
        </div>
      </section>

      {/* 6 Skill Pillars */}
      <section id="curriculum" className="border-y border-brand-border bg-white py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4 space-y-3">
              <Badge variant="pink" className="font-mono uppercase tracking-wider">
                {t("landing.pillarsTag")}
              </Badge>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-brand-text">
                {t("landing.pillarsTitle")}
              </h2>
              <p className="text-sm text-brand-muted leading-relaxed">
                {t("landing.pillarsDesc")}
              </p>
            </div>

            <div className="lg:col-span-8 grid sm:grid-cols-2 gap-5">
              {pillars.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <motion.div
                    key={pillar.title}
                    whileHover={{ y: -2 }}
                    transition={{ duration: 0.16 }}
                    className="rounded-2xl border border-brand-border bg-brand-bg/35 p-5 flex gap-4 hover:bg-white hover:shadow-card transition-colors"
                  >
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${pillar.box}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-brand-text">{pillar.title}</h3>
                      <p className="mt-1 text-sm text-brand-muted leading-relaxed">{pillar.desc}</p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* CEFR Progression */}
      <section id="methodology" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <Badge variant="violet" className="font-mono uppercase tracking-wider">
              {t("landing.cefrTag")}
            </Badge>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-brand-text">
              {t("landing.cefrTitle")}
            </h2>
          </div>
          <p className="text-sm text-brand-muted max-w-md">{t("landing.cefrDesc")}</p>
        </div>

        <div className="lingora-card overflow-hidden">
          <div className="divide-y divide-brand-border">
            {CEFR_ROWS.map((row) => (
              <div
                key={row.level}
                className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2 sm:gap-4 px-6 py-4 hover:bg-brand-bg/50 transition-colors"
              >
                <div className="sm:col-span-2">
                  <Badge variant={row.variant} className="font-mono font-bold px-3 py-1">
                    {row.level}
                  </Badge>
                </div>
                <div className="sm:col-span-3 text-sm font-bold text-brand-text">
                  {t(row.titleKey)}
                </div>
                <div className="sm:col-span-7 text-sm text-brand-muted">{t(row.descKey)}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Plans */}
      <section id="plans" className="border-t border-brand-border bg-white py-16 lg:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto mb-12">
            <Badge variant="mint" className="font-mono uppercase tracking-wider">
              {t("nav.plans")}
            </Badge>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-brand-text">
              {t("landing.plansTitle")}
            </h2>
            <p className="mt-2 text-sm text-brand-muted">{t("landing.plansDesc")}</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="lingora-card p-7 flex flex-col justify-between">
              <div>
                <div className="text-sm font-semibold text-brand-muted">{t("landing.freePlan")}</div>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-3xl font-bold text-brand-text">$0</span>
                  <span className="text-sm text-brand-muted">{t("landing.perMonth")}</span>
                </div>
                <ul className="mt-6 space-y-3 text-sm text-brand-text">
                  {[
                    t("landing.freeFeat1"),
                    t("landing.freeFeat2"),
                    t("landing.freeFeat3"),
                    t("landing.freeFeat4"),
                  ].map((f) => (
                    <li key={f} className="flex items-start gap-2.5">
                      <Check className="h-4 w-4 text-brand-mint shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link href="/register" className="lingora-btn-secondary w-full mt-8">
                {t("landing.getStartedFree")}
              </Link>
            </div>

            <div className="relative rounded-2xl border-2 border-brand-primary bg-white p-7 shadow-elevated flex flex-col justify-between overflow-hidden">
              <BorderBeam size={180} duration={12} colorFrom="#7257E8" colorTo="#20B486" />
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-brand-primary">{t("landing.proPlan")}</span>
                  <Badge variant="violet">{t("landing.fullCurriculumBadge")}</Badge>
                </div>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-3xl font-bold text-brand-text">$14</span>
                  <span className="text-sm text-brand-muted">{t("landing.perMonth")}</span>
                </div>
                <ul className="mt-6 space-y-3 text-sm text-brand-text">
                  {[
                    t("landing.proFeat1"),
                    t("landing.proFeat2"),
                    t("landing.proFeat3"),
                    t("landing.proFeat4"),
                  ].map((f) => (
                    <li key={f} className="flex items-start gap-2.5">
                      <Check className="h-4 w-4 text-brand-primary shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link href="/pricing" className="lingora-btn-primary w-full mt-8">
                {t("landing.viewPro")}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-brand-border bg-brand-bg py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-brand-muted">
          <LingoraLogo href="/" />
          <p>{t("landing.footerSlogan")}</p>
          <div className="flex items-center gap-5">
            <Link href="/login" className="hover:text-brand-text">{t("nav.signIn")}</Link>
            <Link href="/register" className="hover:text-brand-text">{t("auth.createAccount")}</Link>
            <Link href="/pricing" className="hover:text-brand-text">{t("nav.plans")}</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
