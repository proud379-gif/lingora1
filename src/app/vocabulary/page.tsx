"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, RotateCw, Volume2 } from "lucide-react";
import { AppShell } from "@/components/ui/AppShell";
import {
  ensureClientUserSession,
  syncProgressToFirestore,
} from "@/lib/firebase/auth";
import { speakText as speakWithFallback, stopSpeech } from "@/lib/audio/tts";
import { useI18n } from "@/lib/i18n/translations";
import type { Language, UserProfile, VocabularyItem } from "@/types/lingora";

interface VocabRow extends VocabularyItem {
  speech_locale: string;
  language_name: string;
  mastery_level: number;
  interval_days: number;
  next_review_at: string | null;
}

export default function VocabularySrsPage() {
  const router = useRouter();
  const { t } = useI18n();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [languages, setLanguages] = useState<Language[]>([]);
  const [selectedLang, setSelectedLang] = useState("");
  const [items, setItems] = useState<VocabRow[]>([]);
  const [dueCount, setDueCount] = useState(0);
  const [activeIdx, setActiveIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");

  useEffect(() => {
    Promise.all([
      ensureClientUserSession(),
      fetch("/api/curriculum").then((r) => r.json()),
    ]).then(([resolvedUser, currData]) => {
      if (!resolvedUser) {
        router.replace("/login?next=/vocabulary");
        return;
      }
      setUser(resolvedUser);
      if (currData.languages) setLanguages(currData.languages);
      setSelectedLang(resolvedUser.active_language_id || "lang-en");
    });
  }, [router]);

  useEffect(() => {
    if (!selectedLang) return;
    setLoading(true);
    fetch(`/api/vocabulary?language=${selectedLang}`)
      .then((r) => r.json())
      .then((d) => {
        setItems(d.items || []);
        setDueCount(d.dueCount || 0);
        setActiveIdx(0);
        setFlipped(false);
      })
      .finally(() => setLoading(false));
  }, [selectedLang]);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  function speak(text: string, locale: string) {
    void speakWithFallback(text, { lang: locale, rate: 0.95 });
  }

  async function recordReview(quality: number) {
    const currentCard = items[activeIdx];
    if (!currentCard) return;
    setSubmitting(true);
    setToast("");
    try {
      const res = await fetch("/api/vocabulary/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vocabularyId: currentCard.id, quality }),
      });
      const data = await res.json();
      if (res.ok) {
        if (data.user) {
          setUser(data.user);
          syncProgressToFirestore(data.user).catch(() => {});
        }
        setToast(t("vocab.savedToast", { days: data.intervalDays, xp: data.xpGain }));
        setFlipped(false);
        setActiveIdx((i) => (i + 1 < items.length ? i + 1 : 0));
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-brand-bg flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand-primary" />
      </div>
    );
  }

  const currentCard = items[activeIdx];

  return (
    <AppShell user={user}>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-brand-primary">
              {t("vocab.tag")}
            </span>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-brand-text">
              {t("vocab.title")}
            </h1>
            <p className="mt-1 text-sm text-brand-muted">
              {dueCount} {t("vocab.dueSummary")}
            </p>
          </div>
          {toast && (
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-brand-success/30 bg-brand-success/10 px-3 py-2 text-xs font-semibold text-brand-success">
              <CheckCircle2 className="h-4 w-4" />
              <span>{toast}</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {languages.map((lang) => (
            <button
              key={lang.id}
              type="button"
              onClick={() => setSelectedLang(lang.id)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                selectedLang === lang.id
                  ? "border-brand-primary bg-brand-primary text-white"
                  : "border-brand-border bg-white text-brand-text hover:bg-brand-bg"
              }`}
            >
              {lang.name}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="lingora-card p-12 flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-brand-primary" />
          </div>
        ) : currentCard ? (
          <div className="space-y-6">
            {/* Active Flashcard */}
            <div className="lingora-card p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between text-xs text-brand-muted">
                <span className="font-mono font-semibold text-brand-secondary">
                  {t("vocab.cardCounter", { current: activeIdx + 1, total: items.length })} · {currentCard.level_code}
                </span>
                <span className="font-mono">
                  {t("vocab.mastery")} {currentCard.mastery_level}/5
                </span>
              </div>

              <div className="py-6 text-center space-y-3">
                <div className="text-3xl font-bold tracking-tight text-brand-text">
                  {currentCard.term}
                </div>
                <div className="font-mono text-sm text-brand-muted">
                  {currentCard.phonetic}
                </div>
                <button
                  type="button"
                  onClick={() => speak(currentCard.term, currentCard.speech_locale)}
                  className="lingora-btn-secondary py-1.5 px-3 text-xs"
                >
                  <Volume2 className="h-4 w-4 text-brand-primary" />
                  <span>{t("vocab.listen")}</span>
                </button>

                {flipped ? (
                  <div className="mt-6 pt-6 border-t border-brand-border space-y-2 max-w-lg mx-auto">
                    <div className="text-lg font-semibold text-brand-primary">
                      {currentCard.translation}
                    </div>
                    <p className="text-sm text-brand-text">{currentCard.example_sentence}</p>
                    <p className="text-xs text-brand-muted">{currentCard.example_translation}</p>
                  </div>
                ) : (
                  <div className="pt-4">
                    <button
                      type="button"
                      onClick={() => setFlipped(true)}
                      className="lingora-btn-primary"
                    >
                      <RotateCw className="h-4 w-4" />
                      <span>{t("vocab.reveal")}</span>
                    </button>
                  </div>
                )}
              </div>

              {flipped && (
                <div className="border-t border-brand-border pt-5">
                  <p className="text-center text-xs font-medium text-brand-muted mb-3">
                    {t("vocab.rateRecall")}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => recordReview(1)}
                      className="rounded-lg border border-brand-danger/30 bg-brand-danger/5 py-2.5 text-xs font-semibold text-brand-danger hover:bg-brand-danger/10"
                    >
                      {t("vocab.again")}
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => recordReview(3)}
                      className="rounded-lg border border-brand-warning/40 bg-brand-warning/10 py-2.5 text-xs font-semibold text-brand-text hover:bg-brand-warning/20"
                    >
                      {t("vocab.hard")}
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => recordReview(4)}
                      className="rounded-lg border border-brand-primary/30 bg-brand-primary/10 py-2.5 text-xs font-semibold text-brand-primary hover:bg-brand-primary/20"
                    >
                      {t("vocab.good")}
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => recordReview(5)}
                      className="rounded-lg border border-brand-success/40 bg-brand-success/10 py-2.5 text-xs font-semibold text-brand-success hover:bg-brand-success/20"
                    >
                      {t("vocab.easy")}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Lexicon Reference Table */}
            <div className="lingora-card overflow-hidden">
              <div className="border-b border-brand-border px-5 py-3.5 text-sm font-bold text-brand-text">
                {t("vocab.completeLexicon")}
              </div>
              <div className="divide-y divide-brand-border">
                {items.map((item, idx) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      setActiveIdx(idx);
                      setFlipped(false);
                    }}
                    className="px-5 py-3.5 flex items-center justify-between gap-4 cursor-pointer hover:bg-brand-bg/50"
                  >
                    <div>
                      <div className="text-sm font-semibold text-brand-text">{item.term}</div>
                      <div className="text-xs text-brand-muted">{item.translation}</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs text-brand-muted">
                        {t("vocab.levelPrefix")} {item.mastery_level}/5
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          speak(item.term, item.speech_locale);
                        }}
                        className="rounded border border-brand-border p-1.5 text-brand-primary hover:bg-white"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="lingora-card p-8 text-center text-sm text-brand-muted">
            {t("vocab.empty")}
          </div>
        )}
      </div>
    </AppShell>
  );
}
