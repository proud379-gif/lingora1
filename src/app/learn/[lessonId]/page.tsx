"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Cloud,
  Flag,
  Loader2,
  Lock,
  Mic,
  Volume2,
  Zap,
} from "lucide-react";
import { AppShell } from "@/components/ui/AppShell";
import { Badge } from "@/components/ui/badge";
import { CelebrationBurst } from "@/components/ui/magic";
import { ExerciseRunner, type LessonCompletionSummary } from "@/components/learning/ExerciseRunner";
import {
  ensureClientUserSession,
  syncProgressToFirestore,
} from "@/lib/firebase/auth";
import { speakText as speakWithFallback, stopSpeech } from "@/lib/audio/tts";
import { useI18n, type TranslationKey } from "@/lib/i18n/translations";
import type { ExerciseItem, Lesson, UserProfile, VocabularyItem } from "@/types/lingora";

interface LessonDetailPayload {
  lesson: Lesson & {
    language_name: string;
    language_native_name: string;
    speech_locale: string;
  };
  vocabulary: VocabularyItem[];
  exercises: ExerciseItem[];
}

export default function LessonPlayerPage() {
  const params = useParams<{ lessonId: string }>();
  const router = useRouter();
  const { t } = useI18n();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [detail, setDetail] = useState<LessonDetailPayload | null>(null);
  const [premiumLocked, setPremiumLocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [completion, setCompletion] = useState<LessonCompletionSummary | null>(null);
  const [firebaseSynced, setFirebaseSynced] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("Audio or translation feedback");
  const [reportDetails, setReportDetails] = useState("");
  const [reportStatus, setReportStatus] = useState("");

  useEffect(() => {
    (async () => {
      const resolvedUser = await ensureClientUserSession();
      if (!resolvedUser) {
        router.replace(`/login?next=${encodeURIComponent(`/learn/${params.lessonId}`)}`);
        return;
      }
      setUser(resolvedUser);

      const lessonFetch = await fetch(`/api/lessons/${params.lessonId}`, {
        cache: "no-store",
      });
      const lessonData = await lessonFetch.json();
      if (lessonFetch.status === 403 && lessonData.code === "PREMIUM_REQUIRED") {
        setPremiumLocked(true);
        return;
      }
      if (lessonFetch.status >= 400) {
        setError(lessonData.error || "Unable to load lesson.");
        return;
      }
      setDetail(lessonData);
    })()
      .catch(() => setError("Network error loading lesson."))
      .finally(() => setLoading(false));
  }, [params.lessonId, router]);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  function speakTerm(text: string, locale: string) {
    void speakWithFallback(text, { lang: locale, rate: 0.95 });
  }

  async function submitReport(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetType: "lesson",
        targetId: params.lessonId,
        reason: reportReason,
        details: reportDetails,
      }),
    });
    if (res.ok) {
      setReportStatus(t("lesson.reportSent"));
      setReportDetails("");
      setTimeout(() => {
        setReportOpen(false);
        setReportStatus("");
      }, 1200);
    }
  }

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-brand-bg flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand-primary" />
      </div>
    );
  }

  return (
    <AppShell user={user} activeLanguageName={detail?.lesson.language_name}>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/learn"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-muted hover:text-brand-text"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t("nav.backToCurriculum")}</span>
          </Link>
          {detail && (
            <button
              type="button"
              onClick={() => setReportOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-muted hover:text-brand-text"
            >
              <Flag className="h-3.5 w-3.5" />
              <span>{t("lesson.reportIssue")}</span>
            </button>
          )}
        </div>

        {premiumLocked && (
          <div className="lingora-card p-8 text-center space-y-4">
            <Lock className="h-9 w-9 text-brand-secondary mx-auto" />
            <h1 className="text-xl font-bold text-brand-text">{t("lesson.proTitle")}</h1>
            <p className="text-sm text-brand-muted max-w-md mx-auto">
              {t("lesson.proDesc")}
            </p>
            <Link href="/pricing" className="lingora-btn-primary">
              {t("lesson.viewPlans")}
            </Link>
          </div>
        )}

        {error && (
          <div className="lingora-card p-6 text-sm text-brand-danger">{error}</div>
        )}

        {reportOpen && (
          <form onSubmit={submitReport} className="lingora-card p-5 space-y-3">
            <h2 className="text-sm font-bold text-brand-text">{t("lesson.reportTitle")}</h2>
            <input
              type="text"
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="lingora-input"
              required
            />
            <textarea
              rows={2}
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder={t("lesson.reportPlaceholder")}
              className="lingora-input"
            />
            <div className="flex items-center justify-between">
              <span className="text-xs text-brand-success">{reportStatus}</span>
              <button type="submit" className="lingora-btn-primary py-2 text-xs">
                {t("lesson.reportSubmit")}
              </button>
            </div>
          </form>
        )}

        {detail && (
          <>
            {/* Lesson Header */}
            <div className="lingora-card p-6 space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-brand-text">
                  {detail.lesson.language_name} ({detail.lesson.language_native_name})
                </span>
                <span className="rounded bg-brand-primary/10 px-2 py-0.5 font-mono font-semibold text-brand-primary">
                  {detail.lesson.level_code}
                </span>
                <span className="capitalize text-brand-muted">
                  {t(`cat.${detail.lesson.category}` as TranslationKey)}
                </span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-brand-text">
                {detail.lesson.title}
              </h1>
              <p className="text-sm text-brand-muted">{detail.lesson.summary}</p>
            </div>

            {/* Grammar & Reading Notes */}
            {(detail.lesson.grammar_notes || detail.lesson.reading_passage) && (
              <div className="grid md:grid-cols-2 gap-4">
                {detail.lesson.grammar_notes && (
                  <div className="lingora-card p-5 space-y-2">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-brand-primary">
                      {t("lesson.grammarNote")}
                    </h2>
                    <p className="text-sm text-brand-text leading-relaxed">
                      {detail.lesson.grammar_notes}
                    </p>
                  </div>
                )}
                {detail.lesson.reading_passage && (
                  <div className="lingora-card p-5 space-y-2">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-brand-secondary">
                      {t("lesson.contextPassage")}
                    </h2>
                    <p className="text-sm text-brand-text leading-relaxed">
                      {detail.lesson.reading_passage}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Vocabulary Deck Preview */}
            {detail.vocabulary.length > 0 && (
              <div className="lingora-card p-5 space-y-3">
                <h2 className="text-sm font-bold text-brand-text">{t("lesson.keyVocab")}</h2>
                <div className="grid sm:grid-cols-2 gap-3">
                  {detail.vocabulary.map((voc) => (
                    <div
                      key={voc.id}
                      className="rounded-lg border border-brand-border bg-brand-bg/40 p-3.5 flex items-start justify-between gap-3"
                    >
                      <div>
                        <div className="text-sm font-bold text-brand-text">{voc.term}</div>
                        <div className="font-mono text-[11px] text-brand-muted">{voc.phonetic}</div>
                        <div className="mt-1 text-xs text-brand-text">{voc.translation}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => speakTerm(voc.term, detail.lesson.speech_locale)}
                        className="rounded-lg border border-brand-border bg-white p-2 text-brand-primary hover:bg-brand-bg"
                        aria-label={`Pronounce ${voc.term}`}
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Completion Summary OR Interactive Exercise Runner */}
            {completion ? (
              <div className="lingora-card overflow-hidden p-8 text-center space-y-5 relative">
                <div className="-mx-8 -mt-8 mb-4 grid h-1.5 grid-cols-5">
                  <div className="bg-brand-primary" />
                  <div className="bg-brand-secondary" />
                  <div className="bg-brand-mint" />
                  <div className="bg-brand-amber" />
                  <div className="bg-brand-pink" />
                </div>

                <div className="flex flex-col items-center justify-center relative">
                  <CelebrationBurst active={true} className="top-6" />
                  <CheckCircle2 className="h-12 w-12 text-brand-mint mx-auto" />
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-brand-text">{t("lesson.completedTitle")}</h2>
                  <p className="mt-1 text-sm text-brand-muted">
                    {t("lesson.completedDesc")}
                  </p>
                  {firebaseSynced && (
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-brand-mintSoft px-3 py-1 text-xs font-semibold text-brand-mint">
                      <Cloud className="h-3.5 w-3.5" />
                      <span>{t("ex.firebaseSynced")}</span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-4 max-w-lg mx-auto">
                  <div className="rounded-xl border border-brand-primary/25 bg-brand-primarySoft/50 p-3.5">
                    <div className="text-xs text-brand-muted">{t("lesson.xpEarned")}</div>
                    <div className="mt-1 font-mono text-xl font-bold text-brand-primary">
                      +{completion.earnedXp}
                    </div>
                    {(completion.comboBonusXp ?? 0) > 0 && (
                      <div className="text-[11px] font-semibold text-brand-secondary">
                        +{completion.comboBonusXp} combo
                      </div>
                    )}
                  </div>
                  <div className="rounded-xl border border-brand-mint/25 bg-brand-mintSoft/50 p-3.5">
                    <div className="text-xs text-brand-muted">{t("lesson.accuracy")}</div>
                    <div className="mt-1 font-mono text-xl font-bold text-brand-mint">
                      {completion.accuracyPct}%
                    </div>
                  </div>
                  <div className="rounded-xl border border-brand-amber/30 bg-brand-amberSoft/55 p-3.5">
                    <div className="text-xs text-brand-muted">{t("lesson.streak")}</div>
                    <div className="mt-1 font-mono text-xl font-bold text-[#D97706]">
                      {completion.streak}d
                    </div>
                  </div>
                </div>

                {(completion.speakingAvgScore != null || completion.quickQuizAccuracyPct != null) && (
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    {completion.speakingAvgScore != null && (
                      <Badge variant="pink" className="gap-1.5 px-3 py-1">
                        <Mic className="h-3.5 w-3.5" />
                        <span>
                          {t("ex.aiScore")}: {completion.speakingAvgScore}%
                        </span>
                      </Badge>
                    )}
                    {completion.quickQuizAccuracyPct != null && (
                      <Badge variant="amber" className="gap-1.5 px-3 py-1">
                        <Zap className="h-3.5 w-3.5" />
                        <span>
                          Quick Quiz: {completion.quickQuizAccuracyPct}%
                        </span>
                      </Badge>
                    )}
                  </div>
                )}

                {completion.newlyCompletedMissions && completion.newlyCompletedMissions.length > 0 && (
                  <div className="rounded-xl border border-brand-mint/35 bg-brand-mintSoft/50 p-4 max-w-md mx-auto space-y-1">
                    <div className="text-xs font-bold text-brand-mint uppercase tracking-wider">
                      {t("dash.dailyMissions")} +Bonus XP
                    </div>
                    {completion.newlyCompletedMissions.map((m) => (
                      <p key={m.key} className="text-xs font-semibold text-brand-text">
                        ✓ {t(`mission.${m.key}` as TranslationKey)} (+{m.xp_reward} XP)
                      </p>
                    ))}
                  </div>
                )}

                {completion.unlockedAchievements.length > 0 && (
                  <div className="rounded-xl border border-brand-secondary/30 bg-brand-secondarySoft/60 p-4 max-w-md mx-auto">
                    <div className="flex items-center justify-center gap-2 text-xs font-bold text-brand-secondary">
                      <Award className="h-4 w-4" />
                      <span>{t("lesson.achievementsUnlocked")}</span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-brand-text">
                      {completion.unlockedAchievements.join(", ")}
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <Link href="/dashboard" className="lingora-btn-secondary">
                    {t("lesson.returnDash")}
                  </Link>
                  <Link href="/learn" className="lingora-btn-primary">
                    {t("lesson.continueCurr")}
                  </Link>
                </div>
              </div>
            ) : (
              <ExerciseRunner
                lessonId={detail.lesson.id}
                speechLocale={detail.lesson.speech_locale}
                exercises={detail.exercises}
                onLessonCompleted={async (summary) => {
                  setCompletion(summary);
                  if (summary.user) {
                    setUser(summary.user);
                    const synced = await syncProgressToFirestore(summary.user, {
                      completedLessonIds: summary.completedLessonIds,
                      lastAccuracyPct: summary.accuracyPct,
                      lastEarnedXp: summary.earnedXp,
                      speakingAvgScore: summary.speakingAvgScore,
                      quickQuizAccuracyPct: summary.quickQuizAccuracyPct,
                    });
                    setFirebaseSynced(synced);
                  }
                }}
              />
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
