"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, BookOpen, CheckCircle2, Clock, Compass, Globe2, Lock, Loader2 } from "lucide-react";
import { AppShell } from "@/components/ui/AppShell";
import { Badge } from "@/components/ui/badge";
import { AdventureMapView } from "@/components/adventure/AdventureMapView";
import { ensureClientUserSession } from "@/lib/firebase/auth";
import { useI18n, type TranslationKey } from "@/lib/i18n/translations";
import type { Language, Lesson, UserProfile } from "@/types/lingora";

const CATEGORY_BADGE_MAP: Record<string, "blue" | "violet" | "mint" | "pink" | "amber" | "neutral"> = {
  vocabulary: "blue",
  grammar: "violet",
  listening: "mint",
  speaking: "pink",
  reading: "amber",
  writing: "violet",
};

interface CurriculumLesson extends Lesson {
  course_title: string;
  locked: boolean;
  progress_status: "not_started" | "in_progress" | "completed";
  accuracy_pct: number;
}

const LEVELS = ["ALL", "A1", "A2", "B1", "B2", "C1", "C2"];
const CATEGORIES = ["ALL", "vocabulary", "grammar", "listening", "speaking", "reading", "writing"];

export default function LearnPage() {
  const router = useRouter();
  const { t } = useI18n();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [languages, setLanguages] = useState<Language[]>([]);
  const [selectedLang, setSelectedLang] = useState<string>("");
  const [selectedLevel, setSelectedLevel] = useState<string>("ALL");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [lessons, setLessons] = useState<CurriculumLesson[]>([]);
  const [viewMode, setViewMode] = useState<"adventure" | "curriculum">("adventure");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    ensureClientUserSession().then((resolvedUser) => {
      if (!resolvedUser) {
        router.replace("/login?next=/learn");
        return;
      }
      setUser(resolvedUser);
      setSelectedLang(resolvedUser.active_language_id || "lang-en");
    });
  }, [router]);

  useEffect(() => {
    if (!selectedLang) return;
    setLoading(true);
    const qs = new URLSearchParams({
      language: selectedLang,
      level: selectedLevel,
      category: selectedCategory,
    });
    fetch(`/api/curriculum?${qs.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.languages) setLanguages(d.languages);
        if (d.lessons) setLessons(d.lessons);
      })
      .finally(() => setLoading(false));
  }, [selectedLang, selectedLevel, selectedCategory]);

  if (!user) {
    return (
      <div className="min-h-screen bg-brand-bg flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand-primary" />
      </div>
    );
  }

  const activeLangObj = languages.find((l) => l.id === selectedLang);

  return (
    <AppShell user={user} activeLanguageName={activeLangObj?.name}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-brand-primary">
              {t("learn.tag")}
            </span>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-brand-text">
              {t("learn.title")}
            </h1>
            <p className="mt-1 text-sm text-brand-muted">
              {t("learn.subtitle")}
            </p>
          </div>
          <Link href="/vocabulary" className="lingora-btn-secondary shrink-0">
            {t("learn.openVocab")}
          </Link>
        </div>

        {/* Interactive Mode Switcher: Adventure Map vs Full CEFR Curriculum */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setViewMode("adventure")}
            className={`inline-flex items-center gap-2 rounded-2xl border-2 border-b-4 px-5 py-2.5 text-xs sm:text-sm font-extrabold transition-all active:translate-y-[2px] ${
              viewMode === "adventure"
                ? "border-brand-limeDark bg-brand-lime text-white shadow-sm"
                : "border-brand-border bg-white text-brand-text hover:border-brand-sky/50"
            }`}
          >
            <Compass className="h-4 w-4" />
            <span>{t("learn.modeAdventure")}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("curriculum")}
            className={`inline-flex items-center gap-2 rounded-2xl border-2 border-b-4 px-5 py-2.5 text-xs sm:text-sm font-extrabold transition-all active:translate-y-[2px] ${
              viewMode === "curriculum"
                ? "border-brand-primaryHover bg-brand-primary text-white shadow-sm"
                : "border-brand-border bg-white text-brand-text hover:border-brand-sky/50"
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span>{t("learn.modeCefr", { count: languages.length })}</span>
          </button>
          <Link
            href="/world-map"
            className="inline-flex items-center gap-2 rounded-2xl border-2 border-b-4 border-[#5338C7] bg-brand-secondary px-5 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-sm transition-all hover:brightness-105 active:translate-y-[2px]"
          >
            <Globe2 className="h-4 w-4" />
            <span>{t("nav.worldMap")}</span>
          </Link>
        </div>

        {viewMode === "adventure" ? (
          <AdventureMapView
            user={user}
            initialLangCode={activeLangObj?.code || "th"}
            onUserUpdated={(updatedUser) => setUser(updatedUser)}
          />
        ) : (
          <>
            {/* Language Selector Strip */}
        <div className="lingora-card overflow-hidden p-4 space-y-4">
          <div className="-mx-4 -mt-4 grid h-1 grid-cols-5">
            <div className="bg-brand-primary" />
            <div className="bg-brand-secondary" />
            <div className="bg-brand-mint" />
            <div className="bg-brand-amber" />
            <div className="bg-brand-pink" />
          </div>
          <div className="flex flex-wrap gap-2">
            {languages.map((lang) => {
              const isSelected = selectedLang === lang.id;
              const isEnrolled = Boolean(user?.learning_languages?.includes(lang.id));
              return (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => setSelectedLang(lang.id)}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                    isSelected
                      ? "border-brand-primary bg-gradient-to-r from-brand-primary to-brand-secondary text-white shadow-sm"
                      : isEnrolled
                        ? "border-brand-mint/45 bg-brand-mintSoft text-brand-text hover:border-brand-primary/40"
                        : "border-brand-border bg-white text-brand-text hover:bg-brand-bg"
                  }`}
                >
                  {isEnrolled && (
                    <span
                      title={t("learn.enrolledBadge")}
                      className={`h-2 w-2 rounded-full ${
                        isSelected ? "bg-brand-mintSoft" : "bg-brand-mint"
                      }`}
                    />
                  )}
                  <span>{lang.name}</span>
                  <span className="opacity-75">{lang.native_name}</span>
                  {isEnrolled && !isSelected && (
                    <span className="rounded-md bg-white/90 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-mint">
                      {t("learn.enrolledBadge")}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-t border-brand-border pt-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-brand-muted mr-1">CEFR:</span>
              {LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setSelectedLevel(lvl)}
                  className={`rounded-md px-2.5 py-1 font-mono text-xs font-semibold transition-colors ${
                    selectedLevel === lvl
                      ? "bg-brand-secondary text-white"
                      : "bg-brand-bg text-brand-muted hover:text-brand-text"
                  }`}
                >
                  {lvl === "ALL" ? t("learn.all") : lvl}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-brand-muted mr-1">{t("learn.skill")}:</span>
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold capitalize transition-colors ${
                    selectedCategory === cat
                      ? "bg-brand-text text-white"
                      : "bg-brand-bg text-brand-muted hover:text-brand-text"
                  }`}
                >
                  {cat === "ALL" ? t("learn.all") : t(`cat.${cat}` as TranslationKey)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Lessons List */}
        {loading ? (
          <div className="lingora-card p-12 flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-brand-primary" />
          </div>
        ) : lessons.length === 0 ? (
          <div className="lingora-card p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-brand-text">
              {t("learn.noMatch")}
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedLevel("ALL");
                setSelectedCategory("ALL");
              }}
              className="lingora-btn-secondary mt-2"
            >
              {t("learn.resetFilters")}
            </button>
          </div>
        ) : (
          <div className="lingora-card divide-y divide-brand-border overflow-hidden">
            {lessons.map((lesson, idx) => (
              <div
                key={lesson.id}
                className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-brand-bg/40 transition-colors"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono text-brand-muted">0{idx + 1}</span>
                    <Badge variant="violet" className="font-mono text-[11px]">
                      {lesson.level_code}
                    </Badge>
                    <Badge variant={CATEGORY_BADGE_MAP[lesson.category] || "neutral"} className="capitalize">
                      {t(`cat.${lesson.category}` as TranslationKey)}
                    </Badge>
                    {lesson.is_premium && (
                      <Badge variant="pink" className="text-[10px]">
                        PRO
                      </Badge>
                    )}
                    {lesson.progress_status === "completed" && (
                      <Badge variant="mint" className="text-[11px]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {t("learn.completed")} ({lesson.accuracy_pct}%)
                      </Badge>
                    )}
                  </div>
                  <h2 className="text-base font-bold text-brand-text">{lesson.title}</h2>
                  <p className="text-sm text-brand-muted max-w-2xl">{lesson.summary}</p>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right text-xs">
                    <div className="font-mono font-semibold text-brand-primary">+{lesson.xp_reward} XP</div>
                    <div className="text-brand-muted inline-flex items-center gap-1 mt-0.5">
                      <Clock className="h-3 w-3" /> {lesson.estimated_minutes}m
                    </div>
                  </div>
                  {lesson.locked ? (
                    <Link href="/pricing" className="lingora-btn-secondary text-xs">
                      <Lock className="h-3.5 w-3.5 text-brand-secondary" />
                      <span>{t("learn.unlockPro")}</span>
                    </Link>
                  ) : (
                    <Link href={`/learn/${lesson.id}`} className="lingora-btn-primary text-xs">
                      <span>{lesson.progress_status === "completed" ? t("learn.review") : t("learn.startLesson")}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
          </>
        )}
      </div>
    </AppShell>
  );
}
