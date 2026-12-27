"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  Briefcase,
  Check,
  Clock,
  Globe2,
  GraduationCap,
  Loader2,
  MessageCircle,
  Plane,
  Sparkles,
  Star,
} from "lucide-react";
import { LingoraLogo } from "@/components/ui/Logo";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { Badge } from "@/components/ui/badge";
import { BlurFade, BorderBeam, DotPattern } from "@/components/ui/magic";
import { syncProgressToFirestore } from "@/lib/firebase/auth";
import {
  INTERFACE_LOCALE_OPTIONS,
  useI18n,
  type InterfaceLocale,
  type TranslationKey,
} from "@/lib/i18n/translations";
import type { CefrLevel, Language } from "@/types/lingora";

const LANG_THEME: Record<
  string,
  {
    activeCard: string;
    pill: string;
    ring: string;
    tag: string;
  }
> = {
  en: {
    activeCard: "border-brand-primary bg-brand-primarySoft/70 ring-2 ring-brand-primary/30",
    pill: "bg-brand-primary text-white",
    ring: "border-brand-primary bg-brand-primary text-white",
    tag: "text-brand-primary bg-white border-brand-primary/25",
  },
  zh: {
    activeCard: "border-brand-amber bg-brand-amberSoft/75 ring-2 ring-brand-amber/35",
    pill: "bg-brand-amber text-brand-text",
    ring: "border-brand-amber bg-brand-amber text-white",
    tag: "text-[#B97A09] bg-white border-brand-amber/40",
  },
  ja: {
    activeCard: "border-brand-pink bg-brand-pinkSoft/75 ring-2 ring-brand-pink/30",
    pill: "bg-brand-pink text-white",
    ring: "border-brand-pink bg-brand-pink text-white",
    tag: "text-brand-pink bg-white border-brand-pink/30",
  },
  ko: {
    activeCard: "border-brand-secondary bg-brand-secondarySoft/75 ring-2 ring-brand-secondary/30",
    pill: "bg-brand-secondary text-white",
    ring: "border-brand-secondary bg-brand-secondary text-white",
    tag: "text-brand-secondary bg-white border-brand-secondary/30",
  },
  fr: {
    activeCard: "border-brand-primary bg-brand-primarySoft/70 ring-2 ring-brand-primary/30",
    pill: "bg-brand-primary text-white",
    ring: "border-brand-primary bg-brand-primary text-white",
    tag: "text-brand-primary bg-white border-brand-primary/25",
  },
  es: {
    activeCard: "border-brand-mint bg-brand-mintSoft/75 ring-2 ring-brand-mint/30",
    pill: "bg-brand-mint text-white",
    ring: "border-brand-mint bg-brand-mint text-white",
    tag: "text-brand-mint bg-white border-brand-mint/35",
  },
  de: {
    activeCard: "border-brand-amber bg-brand-amberSoft/75 ring-2 ring-brand-amber/35",
    pill: "bg-brand-amber text-brand-text",
    ring: "border-brand-amber bg-brand-amber text-white",
    tag: "text-[#B97A09] bg-white border-brand-amber/40",
  },
};

const CEFR_CARDS: Array<{
  code: CefrLevel;
  titleKey: TranslationKey;
  descKey: TranslationKey;
  variant: "mint" | "blue" | "violet" | "pink" | "amber" | "neutral";
  activeClass: string;
}> = [
  {
    code: "A1",
    titleKey: "ob.a1Title",
    descKey: "ob.a1Desc",
    variant: "mint",
    activeClass: "border-brand-mint bg-brand-mintSoft/70 ring-2 ring-brand-mint/30",
  },
  {
    code: "A2",
    titleKey: "ob.a2Title",
    descKey: "ob.a2Desc",
    variant: "blue",
    activeClass: "border-brand-primary bg-brand-primarySoft/70 ring-2 ring-brand-primary/30",
  },
  {
    code: "B1",
    titleKey: "ob.b1Title",
    descKey: "ob.b1Desc",
    variant: "violet",
    activeClass: "border-brand-secondary bg-brand-secondarySoft/70 ring-2 ring-brand-secondary/30",
  },
  {
    code: "B2",
    titleKey: "ob.b2Title",
    descKey: "ob.b2Desc",
    variant: "pink",
    activeClass: "border-brand-pink bg-brand-pinkSoft/70 ring-2 ring-brand-pink/30",
  },
  {
    code: "C1",
    titleKey: "ob.c1Title",
    descKey: "ob.c1Desc",
    variant: "amber",
    activeClass: "border-brand-amber bg-brand-amberSoft/70 ring-2 ring-brand-amber/35",
  },
  {
    code: "C2",
    titleKey: "ob.c2Title",
    descKey: "ob.c2Desc",
    variant: "blue",
    activeClass: "border-brand-primary bg-brand-primarySoft/70 ring-2 ring-brand-primary/30",
  },
];

const GOALS: Array<{
  id: string;
  labelKey: TranslationKey;
  icon: typeof Briefcase;
  activeClass: string;
}> = [
  {
    id: "career",
    labelKey: "ob.goalCareer",
    icon: Briefcase,
    activeClass: "border-brand-primary bg-brand-primarySoft text-brand-primary",
  },
  {
    id: "travel",
    labelKey: "ob.goalTravel",
    icon: Plane,
    activeClass: "border-brand-mint bg-brand-mintSoft text-brand-mint",
  },
  {
    id: "academic",
    labelKey: "ob.goalAcademic",
    icon: GraduationCap,
    activeClass: "border-brand-secondary bg-brand-secondarySoft text-brand-secondary",
  },
  {
    id: "conversation",
    labelKey: "ob.goalConversation",
    icon: MessageCircle,
    activeClass: "border-brand-pink bg-brand-pinkSoft text-brand-pink",
  },
  {
    id: "certification",
    labelKey: "ob.goalCertification",
    icon: Award,
    activeClass: "border-brand-amber bg-brand-amberSoft text-[#B97A09]",
  },
];

const DAILY_TARGETS: Array<{
  minutes: number;
  noteKey: TranslationKey;
  xpPerWeek: number;
  activeClass: string;
  badgeVariant: "mint" | "blue" | "violet" | "pink";
}> = [
  {
    minutes: 10,
    noteKey: "ob.targetSteady",
    xpPerWeek: 210,
    activeClass: "border-brand-mint bg-brand-mintSoft/70 ring-2 ring-brand-mint/30",
    badgeVariant: "mint",
  },
  {
    minutes: 15,
    noteKey: "ob.targetRecommended",
    xpPerWeek: 315,
    activeClass: "border-brand-primary bg-brand-primarySoft/70 ring-2 ring-brand-primary/30",
    badgeVariant: "blue",
  },
  {
    minutes: 30,
    noteKey: "ob.targetAccelerated",
    xpPerWeek: 630,
    activeClass: "border-brand-secondary bg-brand-secondarySoft/70 ring-2 ring-brand-secondary/30",
    badgeVariant: "violet",
  },
  {
    minutes: 45,
    noteKey: "ob.targetIntensive",
    xpPerWeek: 945,
    activeClass: "border-brand-pink bg-brand-pinkSoft/70 ring-2 ring-brand-pink/30",
    badgeVariant: "pink",
  },
];

export default function OnboardingPage() {
  const { locale, setLocale, t } = useI18n();
  const [languages, setLanguages] = useState<Language[]>([]);
  const [selectedLangIds, setSelectedLangIds] = useState<string[]>(["lang-en"]);
  const [activeLangId, setActiveLangId] = useState<string>("lang-en");
  const [cefrLevel, setCefrLevel] = useState<CefrLevel>("A1");
  const [goals, setGoals] = useState<string[]>(["conversation"]);
  const [dailyMinutes, setDailyMinutes] = useState(15);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);

    Promise.all([
      fetch("/api/auth/me", {
        cache: "no-store",
        credentials: "same-origin",
        signal: controller.signal,
      }).then((r) => r.json()),
      fetch("/api/curriculum", {
        cache: "no-store",
        credentials: "same-origin",
        signal: controller.signal,
      }).then((r) => r.json()),
    ])
      .then(([meData, currData]) => {
        if (!meData?.user) {
          window.location.replace("/login");
          return;
        }
        if (currData?.languages) {
          setLanguages(currData.languages);
          const userLangs = Array.isArray(meData.user.learning_languages)
            ? meData.user.learning_languages
            : [];
          if (userLangs.length > 0) {
            setSelectedLangIds(userLangs);
          } else if (meData.user.active_language_id) {
            setSelectedLangIds([meData.user.active_language_id]);
          }
          if (meData.user.active_language_id) {
            setActiveLangId(meData.user.active_language_id);
          } else if (currData.languages[0]) {
            setActiveLangId(currData.languages[0].id);
          }
        }
        if (meData.user.active_cefr_level) setCefrLevel(meData.user.active_cefr_level);
        if (Array.isArray(meData.user.learning_goals) && meData.user.learning_goals.length > 0) {
          setGoals(meData.user.learning_goals);
        }
        if (meData.user.daily_goal_minutes) setDailyMinutes(meData.user.daily_goal_minutes);
      })
      .catch(() => {
        setError("โหลดข้อมูลเริ่มต้นไม่สำเร็จ กรุณาโหลดหน้าใหม่");
      })
      .finally(() => {
        clearTimeout(timer);
        setLoading(false);
      });

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, []);

  function toggleLearningLanguage(langId: string) {
    setSelectedLangIds((prev) => {
      if (prev.includes(langId)) {
        if (prev.length === 1) return prev; // keep at least 1 language
        const next = prev.filter((id) => id !== langId);
        if (activeLangId === langId) {
          setActiveLangId(next[0]);
        }
        return next;
      }
      return [...prev, langId];
    });
  }

  function toggleSelectAllLanguages() {
    if (languages.length === 0) return;
    const allIds = languages.map((l) => l.id);
    if (selectedLangIds.length === allIds.length) {
      const keep = activeLangId && allIds.includes(activeLangId) ? activeLangId : allIds[0];
      setSelectedLangIds([keep]);
    } else {
      setSelectedLangIds(allIds);
      if (!activeLangId) setActiveLangId(allIds[0]);
    }
  }

  function toggleGoal(goalId: string) {
    setGoals((prev) =>
      prev.includes(goalId)
        ? prev.length > 1
          ? prev.filter((g) => g !== goalId)
          : prev
        : [...prev, goalId]
    );
  }

  async function handleComplete(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({
          preferredInterfaceLanguage: locale,
          activeLanguageId: activeLangId,
          learningLanguageIds: selectedLangIds,
          activeCefrLevel: cefrLevel,
          learningGoals: goals,
          dailyGoalMinutes: dailyMinutes,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Failed to save preferences.");
        return;
      }
      if (data.user) {
        syncProgressToFirestore(data.user).catch(() => {});
      }
      window.location.assign("/dashboard");
    } catch {
      setError("Network error while saving setup.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-bg flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand-primary" />
      </div>
    );
  }

  const allSelected = languages.length > 0 && selectedLangIds.length === languages.length;
  const startingLangObj = languages.find((l) => l.id === activeLangId) || languages[0];

  return (
    <div className="relative min-h-screen bg-brand-bg py-10 px-4 sm:px-6 lg:px-8 overflow-hidden">
      <DotPattern className="[mask-image:radial-gradient(720px_circle_at_50%_15%,white,transparent)] opacity-60" />

      <div className="relative mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <LingoraLogo href="/" />
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Badge variant="violet" className="hidden sm:inline-flex font-mono">
              {t("ob.badge")}
            </Badge>
          </div>
        </div>

        <BlurFade>
          <form
            onSubmit={handleComplete}
            className="relative lingora-card overflow-hidden shadow-elevated"
          >
            <BorderBeam size={220} duration={13} colorFrom="#4263EB" colorTo="#EC4899" />

            {/* Vibrant 5-tone Top Header Bar */}
            <div className="grid grid-cols-5 h-1.5">
              <div className="bg-brand-primary" />
              <div className="bg-brand-secondary" />
              <div className="bg-brand-mint" />
              <div className="bg-brand-amber" />
              <div className="bg-brand-pink" />
            </div>

            <div className="p-6 sm:p-8 space-y-8 bg-white">
              {/* Hero Title */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-brand-border pb-6">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full bg-brand-pinkSoft px-3 py-1 text-xs font-bold text-brand-pink mb-2">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>LINGORA CEFR STUDIO</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-brand-text">
                    {t("ob.title")}
                  </h1>
                  <p className="mt-1 text-sm text-brand-muted">{t("ob.subtitle")}</p>
                </div>
                <div className="flex items-center gap-2 self-start sm:self-center">
                  <Badge variant="mint" className="font-mono">
                    {selectedLangIds.length} / {languages.length || 7} {t("ob.selectedCount")}
                  </Badge>
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-brand-danger/30 bg-brand-danger/5 px-4 py-3 text-sm text-brand-danger">
                  {error}
                </div>
              )}

              {/* 1. Preferred Interface Language */}
              <div className="space-y-3">
                <label className="block text-sm font-bold text-brand-text">
                  {t("ob.step1")}
                </label>
                <div className="flex flex-wrap gap-2">
                  {INTERFACE_LOCALE_OPTIONS.map((l) => {
                    const active = locale === l.code;
                    return (
                      <motion.button
                        key={l.code}
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => setLocale(l.code as InterfaceLocale)}
                        className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                          active
                            ? "border-brand-primary bg-brand-primary text-white shadow-sm"
                            : "border-brand-border bg-brand-bg/50 text-brand-text hover:border-brand-primary/35 hover:bg-white"
                        }`}
                      >
                        <span
                          className={`font-mono text-[10px] rounded px-1.5 py-0.5 ${
                            active ? "bg-white/20 text-white" : "bg-white text-brand-muted border border-brand-border"
                          }`}
                        >
                          {l.short}
                        </span>
                        <span>{l.label}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Target Languages (Multi-Select + Select All!) */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <label className="block text-sm font-bold text-brand-text">
                      {t("ob.step2")}
                    </label>
                    <p className="text-xs text-brand-muted mt-0.5">{t("ob.step2Hint")}</p>
                  </div>
                  <button
                    type="button"
                    onClick={toggleSelectAllLanguages}
                    className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-all ${
                      allSelected
                        ? "border-brand-mint bg-brand-mint text-white shadow-sm"
                        : "border-brand-primary/30 bg-brand-primarySoft text-brand-primary hover:bg-brand-primary hover:text-white"
                    }`}
                  >
                    <Globe2 className="h-3.5 w-3.5" />
                    <span>{t("ob.selectAll")}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {languages.map((lang) => {
                    const selected = selectedLangIds.includes(lang.id);
                    const isStart = activeLangId === lang.id;
                    const theme = LANG_THEME[lang.code] || LANG_THEME.en;

                    return (
                      <motion.div
                        key={lang.id}
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.985 }}
                        onClick={() => toggleLearningLanguage(lang.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            toggleLearningLanguage(lang.id);
                          }
                        }}
                        className={`cursor-pointer rounded-2xl border p-4 text-left transition-all flex flex-col justify-between gap-3 select-none ${
                          selected
                            ? theme.activeCard
                            : "border-brand-border bg-white hover:border-brand-primary/30 hover:bg-brand-bg/40"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-sm font-bold text-brand-text">{lang.name}</div>
                            <div className="text-base font-bold text-brand-text/90 mt-0.5">
                              {lang.native_name}
                            </div>
                          </div>
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs transition-colors ${
                              selected ? theme.ring : "border-brand-border bg-brand-bg text-transparent"
                            }`}
                          >
                            <Check className="h-3.5 w-3.5" />
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          <span className="font-mono text-[10px] text-brand-muted">
                            {lang.script_name}
                          </span>
                          {selected && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveLangId(lang.id);
                              }}
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold transition-colors ${
                                isStart
                                  ? theme.pill + " border-transparent"
                                  : theme.tag + " hover:opacity-80"
                              }`}
                            >
                              {isStart && <Star className="h-2.5 w-2.5 fill-current" />}
                              <span>{isStart ? t("ob.startingTrack") : t("ob.setStarting")}</span>
                            </button>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>

              {/* 3. CEFR Proficiency Level */}
              <div className="space-y-3">
                <label className="block text-sm font-bold text-brand-text">
                  {t("ob.step3")}
                </label>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {CEFR_CARDS.map((lvl) => {
                    const active = cefrLevel === lvl.code;
                    return (
                      <motion.button
                        key={lvl.code}
                        type="button"
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.985 }}
                        onClick={() => setCefrLevel(lvl.code)}
                        className={`rounded-2xl border p-4 text-left transition-all ${
                          active
                            ? lvl.activeClass
                            : "border-brand-border bg-white hover:border-brand-primary/30 hover:bg-brand-bg/40"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-brand-text">
                            {t(lvl.titleKey)}
                          </span>
                          <Badge variant={lvl.variant} className="font-mono font-bold">
                            {lvl.code}
                          </Badge>
                        </div>
                        <p className="mt-1.5 text-xs text-brand-muted leading-relaxed">
                          {t(lvl.descKey)}
                        </p>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* 4. Learning Goals */}
              <div className="space-y-3">
                <label className="block text-sm font-bold text-brand-text">
                  {t("ob.step4")}
                </label>
                <div className="flex flex-wrap gap-2.5">
                  {GOALS.map((g) => {
                    const selected = goals.includes(g.id);
                    const Icon = g.icon;
                    return (
                      <motion.button
                        key={g.id}
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => toggleGoal(g.id)}
                        className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition-all ${
                          selected
                            ? g.activeClass + " shadow-sm"
                            : "border-brand-border bg-white text-brand-text hover:bg-brand-bg"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{t(g.labelKey)}</span>
                        {selected && <Check className="h-3.5 w-3.5" />}
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* 5. Daily Target */}
              <div className="space-y-3">
                <label className="block text-sm font-bold text-brand-text">
                  {t("ob.step5")}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {DAILY_TARGETS.map((target) => {
                    const active = dailyMinutes === target.minutes;
                    return (
                      <motion.button
                        key={target.minutes}
                        type="button"
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setDailyMinutes(target.minutes)}
                        className={`rounded-2xl border p-4 text-left transition-all ${
                          active
                            ? target.activeClass
                            : "border-brand-border bg-white hover:border-brand-primary/30 hover:bg-brand-bg/40"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <Clock className="h-4 w-4 text-brand-primary" />
                          <Badge variant={target.badgeVariant} className="font-mono text-[10px]">
                            ~{target.xpPerWeek} XP/wk
                          </Badge>
                        </div>
                        <div className="mt-2.5 text-sm font-bold text-brand-text">
                          {target.minutes} {t("ob.minPerDay")}
                        </div>
                        <div className="text-xs text-brand-muted mt-0.5">{t(target.noteKey)}</div>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Live Summary Footer */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-brand-border pt-6">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <Badge variant="mint" className="font-semibold">
                    {selectedLangIds.length} {t("ob.selectedCount")}
                  </Badge>
                  {startingLangObj && (
                    <Badge variant="blue">
                      {startingLangObj.name} ({startingLangObj.native_name})
                    </Badge>
                  )}
                  <Badge variant="violet" className="font-mono">
                    {cefrLevel}
                  </Badge>
                  <Badge variant="amber" className="font-mono">
                    {dailyMinutes} {t("ob.minPerDay")}
                  </Badge>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="lingora-btn-primary px-7 py-3 text-sm shrink-0 shadow-elevated"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{saving ? t("ob.saving") : t("ob.launch")}</span>
                  {!saving && <ArrowRight className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </form>
        </BlurFade>
      </div>
    </div>
  );
}
