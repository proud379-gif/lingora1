"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Flame,
  Globe2,
  Loader2,
  RotateCcw,
  Target,
  Zap,
} from "lucide-react";
import { AppShell } from "@/components/ui/AppShell";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { BlurFade, NumberTicker } from "@/components/ui/magic";
import { AdventureMapView } from "@/components/adventure/AdventureMapView";
import { UserAvatar, PremiumMemberBadge } from "@/components/profile/UserAvatar";
import { getMedalOption, getThemeOption } from "@/lib/subscription/plans";
import {
  syncProgressToFirestore,
  tryRestoreSessionFromFirebase,
} from "@/lib/firebase/auth";
import { useI18n, type TranslationKey } from "@/lib/i18n/translations";
import type { DailyMission, Language, Lesson, UserProfile } from "@/types/lingora";

interface DashboardPayload {
  user: UserProfile;
  activeLanguage: Language;
  continueLesson: (Lesson & { progress_status: string; accuracy_pct?: number }) | null;
  recommendedLessons: Array<Lesson & { progress_status: string }>;
  curriculumSummary: { totalLessons: number; completedLessons: number };
  todayStats: { xp: number; minutes: number; lessonsCompleted: number; goalMinutes: number };
  weeklyStats: Array<{ date: string; label: string; xp: number; minutes: number }>;
  recentActivities: Array<{
    lesson_id: string;
    title: string;
    category: string;
    level_code: string;
    score: number;
    accuracy_pct: number;
    updated_at: string;
    status: string;
    language_name: string;
  }>;
  dueVocabularyCount: number;
  missions: DailyMission[];
}

export default function DashboardPage() {
  const { t } = useI18n();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);

    (async () => {
      let res = await fetch("/api/dashboard", {
        cache: "no-store",
        credentials: "same-origin",
        signal: controller.signal,
      });
      if (res.status === 401) {
        const restored = await tryRestoreSessionFromFirebase();
        if (restored) {
          res = await fetch("/api/dashboard", {
            cache: "no-store",
            credentials: "same-origin",
            signal: controller.signal,
          });
        }
      }
      if (res.status === 401) {
        window.location.replace("/login?next=/dashboard");
        return null;
      }
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Failed to load dashboard");
      return json as DashboardPayload;
    })()
      .then((payload) => {
        if (payload) {
          if (!payload.user.onboarding_completed) {
            window.location.replace("/onboarding");
            return;
          }
          setData(payload);
          syncProgressToFirestore(payload.user).catch(() => {});
        }
      })
      .catch((err) => {
        if (err instanceof Error && err.name === "AbortError") {
          setError("การเชื่อมต่อใช้เวลานานเกินไป กรุณาแตะลองใหม่");
        } else {
          setError(err instanceof Error ? err.message : "Error loading dashboard");
        }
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

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-bg flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand-primary" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-[100dvh] bg-brand-bg flex items-center justify-center p-4">
        <div className="lingora-card p-6 max-w-md w-full text-center space-y-4">
          <p className="text-sm text-brand-danger">{error || t("dash.sessionUnavailable")}</p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="lingora-btn-secondary text-xs"
            >
              ลองโหลดใหม่
            </button>
            <Link href="/login" className="lingora-btn-primary text-xs">
              {t("dash.signInAgain")}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { user, activeLanguage, continueLesson, recommendedLessons, todayStats, weeklyStats, recentActivities, dueVocabularyCount, missions, curriculumSummary } = data;
  const maxWeeklyXp = Math.max(50, ...weeklyStats.map((w) => w.xp));
  const dailyPct = Math.min(100, Math.round((todayStats.minutes / Math.max(1, todayStats.goalMinutes)) * 100));
  const userTheme = getThemeOption(user.active_theme);
  const userMedal = getMedalOption(user.active_medal);

  return (
    <AppShell user={user} activeLanguageName={activeLanguage?.name}>
      <div className="space-y-6">
        {/* Welcome Header */}
        <div
          className={`flex flex-col sm:flex-row sm:items-end justify-between gap-4 ${
            userTheme.id !== "default"
              ? `rounded-3xl border-2 p-5 ${userTheme.bannerGradient} ${userTheme.borderClass} shadow-sm`
              : ""
          }`}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <Link
              href="/profile"
              className="shrink-0 rounded-full transition hover:scale-105"
              title="แก้ไขโปรไฟล์และรูปโปรไฟล์"
            >
              <UserAvatar
                name={user.full_name}
                src={user.avatar_url}
                frameId={user.active_frame}
                frameImageUrl={user.active_frame_image}
                sizeClass="h-14 w-14 text-lg"
                className={user.active_frame && user.active_frame !== "none" ? "" : "border-2 border-white shadow-md ring-1 ring-brand-border"}
                fallbackClassName="bg-[#7D6DF5] text-white"
              />
            </Link>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-brand-primary">
                  {activeLanguage?.name} · CEFR {user.active_cefr_level}
                </span>
                <PremiumMemberBadge activePlanCode={user.active_plan_code} compact />
              </div>
              <h1 className="mt-0.5 truncate text-2xl sm:text-3xl font-bold tracking-tight text-brand-text">
                {userMedal.emoji ? `${userMedal.emoji} ` : ""}
                {t("dash.welcomeBack")} {user.full_name.split(" ")[0]}
              </h1>
              <p className="mt-0.5 text-sm text-brand-muted">
                {curriculumSummary.completedLessons} / {curriculumSummary.totalLessons} {t("dash.lessonsCompleted")}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Link href="/vocabulary" className="lingora-btn-secondary">
              <RotateCcw className="h-4 w-4 text-brand-primary" />
              <span>{t("dash.reviewBtn")} ({dueVocabularyCount} {t("dash.due")})</span>
            </Link>
            <Link href="/learn" className="lingora-btn-primary">
              <span>{t("dash.browseCurriculum")}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Key Telemetry Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <BlurFade delay={0.03} className="lingora-card-interactive p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-brand-muted">
              <span>{t("dash.dailyGoal")}</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-primarySoft text-brand-primary">
                <Target className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-bold text-brand-text">
                <NumberTicker value={todayStats.minutes} />
              </span>
              <span className="text-xs text-brand-muted">/ {todayStats.goalMinutes} min</span>
            </div>
            <Progress value={dailyPct} className="mt-3 h-2" indicatorClassName="bg-brand-primary" />
          </BlurFade>

          <BlurFade delay={0.07} className="lingora-card-interactive p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-brand-muted">
              <span>{t("dash.currentStreak")}</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-amberSoft text-[#D97706]">
                <Flame className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-bold text-brand-text">
                <NumberTicker value={user.current_streak} />
              </span>
              <span className="text-xs text-brand-muted">{t("dash.days")}</span>
            </div>
            <p className="mt-2 text-xs text-brand-muted">{t("dash.best")}: {user.longest_streak} {t("dash.days")}</p>
          </BlurFade>

          <BlurFade delay={0.11} className="lingora-card-interactive p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-brand-muted">
              <span>{t("dash.totalXp")}</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-secondarySoft text-brand-secondary">
                <Zap className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-bold text-brand-text">
                <NumberTicker value={user.total_xp} />
              </span>
              <span className="text-xs text-brand-muted">XP</span>
            </div>
            <p className="mt-2 text-xs text-brand-mint font-semibold">+{user.weekly_xp} XP {t("dash.thisWeek")}</p>
          </BlurFade>

          <BlurFade delay={0.15} className="lingora-card-interactive p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-brand-muted">
              <span>{t("dash.vocabReminders")}</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-mintSoft text-brand-mint">
                <BookOpen className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-bold text-brand-text">
                <NumberTicker value={dueVocabularyCount} />
              </span>
              <span className="text-xs text-brand-muted">{t("dash.cardsDue")}</span>
            </div>
            <Link href="/vocabulary" className="mt-2 inline-block text-xs font-semibold text-brand-primary hover:underline">
              {t("dash.startReview")}
            </Link>
          </BlurFade>
        </div>

        {/* Separate Advanced Learning Path: World Map (B2–C2) */}
        <div className="rounded-3xl border-2 border-brand-secondary/25 bg-gradient-to-r from-[#EEF2FF] via-[#F5F3FF] to-[#FDF2F8] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white border border-brand-secondary/25 px-3 py-0.5 text-[11px] font-bold text-brand-secondary">
              <Globe2 className="h-3.5 w-3.5" />
              <span>NEW TRACK · WORLD MAP (B2–C2)</span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-brand-text">
              แผนที่โลก — เรียนภาษาขั้นสูงเชิงลึก (แยกจาก Curriculum เดิม)
            </h2>
            <p className="text-xs sm:text-sm text-brand-muted max-w-2xl">
              ฝึกสำนวนเจ้าของภาษา ไวยากรณ์ระดับสูง สถานการณ์จำลองจริง การอ่านบทความ การฟังความเร็วธรรมชาติ และการเขียนทางการ พร้อมสอบ Final Exam รับเหรียญประจำ 8 ประเทศ
            </p>
          </div>
          <Link href="/world-map" className="lingora-btn-primary shrink-0 px-5 py-3 text-xs sm:text-sm">
            <Globe2 className="h-4 w-4" />
            <span>เปิดแผนที่โลกขั้นสูง →</span>
          </Link>
        </div>

        {/* Interactive Adventure Level Map (Duolingo-style Vertical Path & Pre-Game Lessons) */}
        <AdventureMapView
          user={user}
          initialLangCode={activeLanguage?.code || "th"}
          compactHeader={true}
          onUserUpdated={(updatedUser) => {
            setData((prev) => (prev ? { ...prev, user: updatedUser } : prev));
          }}
        />

        {/* Main Asymmetric Grid */}
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Left 8 Columns: Continue Learning + Weekly Stats + Recommended */}
          <div className="lg:col-span-8 space-y-6">
            {continueLesson && (
              <div className="lingora-card-interactive p-6 border-l-4 border-l-brand-primary">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-xs">
                      <Badge variant="violet" className="font-mono">
                        {continueLesson.level_code}
                      </Badge>
                      <Badge variant="pink" className="uppercase tracking-wider">
                        {t("dash.continueTag")} · {t(`cat.${continueLesson.category}` as TranslationKey)}
                      </Badge>
                    </div>
                    <h2 className="text-lg font-bold text-brand-text">{continueLesson.title}</h2>
                    <p className="text-sm text-brand-muted">{continueLesson.summary}</p>
                    <div className="flex items-center gap-4 pt-1 text-xs text-brand-muted">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" /> {continueLesson.estimated_minutes} min
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-brand-primary">
                        +{continueLesson.xp_reward} XP
                      </span>
                    </div>
                  </div>
                  <Link
                    href={`/learn/${continueLesson.id}`}
                    className="lingora-btn-primary shrink-0"
                  >
                    <span>{continueLesson.progress_status === "completed" ? t("dash.practiceAgain") : t("dash.resumeLesson")}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            )}

            {/* Weekly Learning Statistics */}
            <div className="lingora-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-brand-text">{t("dash.weeklyStats")}</h2>
                  <p className="text-xs text-brand-muted">{t("dash.weeklyStatsSub")}</p>
                </div>
                <Badge variant="blue" className="font-mono">
                  {weeklyStats.reduce((s, d) => s + d.xp, 0)} {t("dash.xpTotal")}
                </Badge>
              </div>

              <div className="grid grid-cols-7 gap-3 items-end h-36 pt-4">
                {weeklyStats.map((day, idx) => {
                  const heightPct = day.xp > 0 ? Math.max(12, Math.round((day.xp / maxWeeklyXp) * 100)) : 6;
                  const barColors = [
                    "bg-brand-primary",
                    "bg-brand-secondary",
                    "bg-brand-mint",
                    "bg-brand-amber",
                    "bg-brand-pink",
                    "bg-brand-primary",
                    "bg-brand-mint",
                  ];
                  return (
                    <div key={day.date} className="flex flex-col items-center gap-2 h-full justify-end">
                      <span className="font-mono text-[10px] text-brand-muted">
                        {day.xp > 0 ? day.xp : ""}
                      </span>
                      <div className="w-full max-w-[36px] flex-1 flex items-end">
                        <div
                          className={`w-full rounded-t-lg transition-all duration-300 ${
                            day.xp > 0 ? barColors[idx % barColors.length] : "bg-brand-border/70"
                          }`}
                          style={{ height: `${heightPct}%` }}
                          title={`${day.date}: ${day.xp} XP (${day.minutes} min)`}
                        />
                      </div>
                      <span className="text-[11px] font-medium text-brand-muted">{day.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Recommended Lessons */}
            <div className="lingora-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-brand-text">{t("dash.recommended")}</h2>
                <Link href="/learn" className="text-xs font-semibold text-brand-primary hover:underline">
                  {t("dash.viewAll")}
                </Link>
              </div>
              {recommendedLessons.length === 0 ? (
                <p className="text-sm text-brand-muted">
                  {t("dash.allCompleted")}
                </p>
              ) : (
                <div className="divide-y divide-brand-border">
                  {recommendedLessons.map((lesson) => (
                    <div key={lesson.id} className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 text-xs">
                          <Badge variant="violet" className="font-mono text-[10px]">{lesson.level_code}</Badge>
                          <span className="capitalize text-brand-muted font-medium">
                            {t(`cat.${lesson.category}` as TranslationKey)}
                          </span>
                          {lesson.is_premium && (
                            <Badge variant="pink" className="text-[10px]">PRO</Badge>
                          )}
                        </div>
                        <div className="mt-1 text-sm font-semibold text-brand-text">{lesson.title}</div>
                      </div>
                      <Link href={`/learn/${lesson.id}`} className="lingora-btn-secondary py-1.5 px-3 text-xs shrink-0">
                        {t("learn.startLesson")}
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right 4 Columns: Daily Missions + Recent Activity */}
          <div className="lg:col-span-4 space-y-6">
            <div className="lingora-card p-6 space-y-4">
              <div>
                <h2 className="text-base font-bold text-brand-text">{t("dash.dailyMissions")}</h2>
                <p className="text-[11px] text-brand-muted">{t("dash.missionsBonus")}</p>
              </div>
              <div className="space-y-3.5">
                {missions.map((m) => {
                  const pct = Math.min(100, Math.round((m.current / m.target) * 100));
                  const missionKey = `mission.${m.key}` as TranslationKey;
                  const localizedTitle = t(missionKey);
                  const displayTitle = localizedTitle === missionKey ? m.title : localizedTitle;
                  return (
                    <div key={m.key} className="rounded-xl border border-brand-border bg-brand-bg/40 p-3.5 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-semibold text-brand-text">{displayTitle}</span>
                        {m.completed ? (
                          <CheckCircle2 className="h-4 w-4 text-brand-mint shrink-0" />
                        ) : (
                          <Badge variant="pink" className="font-mono text-[10px] shrink-0 whitespace-nowrap">
                            +{m.xp_reward} XP
                          </Badge>
                        )}
                      </div>
                      <Progress
                        value={pct}
                        className="h-1.5"
                        indicatorClassName={m.completed ? "bg-brand-mint" : "bg-brand-pink"}
                      />
                      <div className="flex items-center justify-between text-[11px] font-mono text-brand-muted">
                        <span>
                          {m.current} / {m.target}
                        </span>
                        {!m.completed && (
                          <Link
                            href={continueLesson ? `/learn/${continueLesson.id}` : "/learn"}
                            className="font-sans font-semibold text-brand-primary hover:underline"
                          >
                            {t("dash.practiceNow")} →
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lingora-card p-6 space-y-4">
              <h2 className="text-base font-bold text-brand-text">{t("dash.recentActivity")}</h2>
              {recentActivities.length === 0 ? (
                <p className="text-xs text-brand-muted">{t("dash.noActivity")}</p>
              ) : (
                <div className="space-y-3">
                  {recentActivities.map((act) => (
                    <div key={`${act.lesson_id}-${act.updated_at}`} className="flex items-start justify-between gap-3 border-b border-brand-border pb-3 last:border-0 last:pb-0">
                      <div>
                        <div className="text-xs font-semibold text-brand-text">{act.title}</div>
                        <div className="text-[11px] text-brand-muted">
                          {act.language_name} · {act.level_code} · {t(`cat.${act.category}` as TranslationKey)}
                        </div>
                      </div>
                      <Badge variant="mint" className="font-mono text-[11px] shrink-0">
                        {act.accuracy_pct}%
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
