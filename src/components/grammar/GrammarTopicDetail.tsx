"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Lightbulb,
  Loader2,
  Sparkles,
  Volume2,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { HeartsIndicator } from "@/components/gamification/HeartsIndicator";
import { useHearts } from "@/components/gamification/HeartsProvider";
import { speakText } from "@/lib/audio/tts";
import { normalizeAnswer } from "@/lib/grammar/catalog";
import {
  GRAMMAR_CATEGORIES,
  GRAMMAR_LEVELS,
  type GrammarLanguageMeta,
  type GrammarProgressRow,
  type GrammarTopic,
} from "@/lib/grammar/types";
import type { UserProfile } from "@/types/lingora";

export interface GrammarTopicView extends GrammarTopic {
  bookmarked: boolean;
  progress: GrammarProgressRow | null;
}

interface ExerciseFeedbackItem {
  id: string;
  userAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  explanationTh: string;
  explanationEn: string;
}

interface GrammarTopicDetailProps {
  topic: GrammarTopicView;
  language: GrammarLanguageMeta;
  user: UserProfile | null;
  onBack: () => void;
  onToggleBookmark: (topicId: string) => Promise<void>;
  onProgressSaved: (payload: {
    topicId: string;
    progress: GrammarProgressRow;
    user: UserProfile;
    earnedXp: number;
  }) => void;
}

export function GrammarTopicDetail({
  topic,
  language,
  user,
  onBack,
  onToggleBookmark,
  onProgressSaved,
}: GrammarTopicDetailProps) {
  const { heartsState, applyServerHearts, openOutOfHeartsModal } = useHearts();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [hintsShown, setHintsShown] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const [result, setResult] = useState<{
    score: number;
    maxScore: number;
    accuracyPct: number;
    earnedXp: number | null;
    feedback: ExerciseFeedbackItem[];
    guestMode: boolean;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  const levelMeta = GRAMMAR_LEVELS.find((l) => l.code === topic.level) || GRAMMAR_LEVELS[0];
  const catMeta = GRAMMAR_CATEGORIES.find((c) => c.id === topic.category);

  function playExample(text: string, idx: number, rate = 0.95) {
    void speakText(text, {
      lang: language.speechLocale,
      rate,
      onStart: () => setSpeakingIdx(idx),
      onEnd: () => setSpeakingIdx(null),
      onError: () => setSpeakingIdx(null),
    });
  }

  async function handleSubmitExercises() {
    if (user && heartsState.hearts <= 0) {
      openOutOfHeartsModal();
      return;
    }
    setErrorMsg("");
    setSubmitting(true);
    try {
      if (!user) {
        // Guests can still practice and inspect full answers & explanations immediately
        const feedback: ExerciseFeedbackItem[] = topic.exercises.map((ex) => {
          const userAnswer = String(answers[ex.id] || "");
          return {
            id: ex.id,
            userAnswer,
            correctAnswer: ex.correctAnswer,
            isCorrect: normalizeAnswer(userAnswer) === normalizeAnswer(ex.correctAnswer),
            explanationTh: ex.explanationTh,
            explanationEn: ex.explanationEn,
          };
        });
        const score = feedback.filter((f) => f.isCorrect).length;
        const maxScore = topic.exercises.length;
        const accuracyPct = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
        setResult({
          score,
          maxScore,
          accuracyPct,
          earnedXp: null,
          feedback,
          guestMode: true,
        });
        return;
      }

      const res = await fetch("/api/grammar/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({
          topicId: topic.id,
          answers,
        }),
      });
      const json = await res.json();
      if (res.status === 403 && json.code === "OUT_OF_HEARTS" && json.heartsState) {
        applyServerHearts(json.heartsState, { autoOpenModal: true });
        setErrorMsg(json.error || "หัวใจหมดแล้ว กรุณารอรับหัวใจคืนอัตโนมัติ");
        return;
      }
      if (!res.ok) {
        setErrorMsg(json.error || "ไม่สามารถตรวจแบบฝึกหัดได้ กรุณาลองอีกครั้ง");
        return;
      }
      if (json.heartsState) {
        applyServerHearts(json.heartsState, {
          heartLost: Number(json.heartsLost || 0) > 0,
          autoOpenModal: json.heartsState.hearts <= 0,
        });
      }
      setResult({
        score: Number(json.score || 0),
        maxScore: Number(json.maxScore || topic.exercises.length),
        accuracyPct: Number(json.accuracyPct || 0),
        earnedXp: Number(json.earnedXp || 0),
        feedback: Array.isArray(json.feedback) ? json.feedback : [],
        guestMode: false,
      });
      if (json.progress && json.user) {
        onProgressSaved({
          topicId: topic.id,
          progress: json.progress as GrammarProgressRow,
          user: json.user as UserProfile,
          earnedXp: Number(json.earnedXp || 0),
        });
      }
    } catch {
      setErrorMsg("เกิดข้อผิดพลาดในการเชื่อมต่อ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="lingora-btn-secondary py-2 px-4 text-xs"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>กลับไปห้องสมุดไวยากรณ์</span>
        </button>

        <div className="flex items-center gap-2">
          {topic.progress && (
            <Badge variant="mint" className="font-mono">
              ผ่านแล้ว · {topic.progress.accuracy_pct}%
            </Badge>
          )}
          <button
            type="button"
            onClick={() => onToggleBookmark(topic.id)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-all ${
              topic.bookmarked
                ? "border-amber-400 bg-amber-50 text-amber-700 shadow-xs"
                : "border-brand-border bg-white text-brand-text hover:bg-brand-bg"
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${topic.bookmarked ? "fill-amber-500 text-amber-500" : ""}`} />
            <span>{topic.bookmarked ? "บันทึกแล้ว" : "บันทึกบทเรียนโปรด"}</span>
          </button>
        </div>
      </div>

      {/* Hero Lesson Header */}
      <div className="rounded-3xl border border-brand-border bg-white overflow-hidden shadow-elevated">
        <div className="grid grid-cols-5 h-1.5">
          <div className="bg-brand-primary" />
          <div className="bg-brand-secondary" />
          <div className="bg-brand-mint" />
          <div className="bg-brand-amber" />
          <div className="bg-brand-pink" />
        </div>
        <div className="p-6 sm:p-8 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center rounded-full border px-3 py-0.5 font-mono text-xs font-bold ${levelMeta.badgeClass}`}>
              CEFR {topic.level}
            </span>
            <Badge variant="neutral" className="text-xs">
              {language.flag} {language.nativeName}
            </Badge>
            {catMeta && (
              <Badge variant="violet" className="text-xs">
                {catMeta.emoji} {catMeta.nameTh}
              </Badge>
            )}
            <Badge variant="amber" className="font-mono text-xs">
              +{topic.xpReward} XP
            </Badge>
          </div>

          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-brand-text">
              {topic.titleTh}
            </h1>
            <p className="text-sm sm:text-base font-semibold text-brand-secondary">
              {topic.title}
            </p>
            <p className="text-sm text-brand-muted pt-1">{topic.summaryTh}</p>
          </div>
        </div>
      </div>

      {/* Section 1: Explanation */}
      <section className="lingora-card p-6 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-brand-text">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-primarySoft text-brand-primary">
            <BookOpen className="h-4 w-4" />
          </span>
          <span>1. คำอธิบายหลักไวยากรณ์ (Explanation)</span>
        </div>
        <p className="text-sm sm:text-[15px] leading-relaxed text-brand-text">
          {topic.explanationTh}
        </p>
        <p className="text-xs sm:text-sm leading-relaxed text-brand-muted border-t border-brand-border/70 pt-3">
          {topic.explanationEn}
        </p>
      </section>

      {/* Section 2: Sentence Structure & Usage Rules */}
      <section className="lingora-card p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-brand-text">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-secondarySoft text-brand-secondary">
            <Sparkles className="h-4 w-4" />
          </span>
          <span>2. โครงสร้างประโยคและหลักการใช้งาน</span>
        </div>

        <div className="rounded-2xl border-2 border-brand-secondary/25 bg-brand-secondarySoft/40 px-4 py-3.5 font-mono text-xs sm:text-sm font-bold text-brand-secondary break-words">
          {topic.structure}
        </div>

        <ul className="space-y-2.5 text-sm text-brand-text">
          {topic.usageRulesTh.map((rule, i) => (
            <li key={i} className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-primarySoft font-mono text-[11px] font-bold text-brand-primary">
                {i + 1}
              </span>
              <div className="space-y-0.5">
                <div>{rule}</div>
                {topic.usageRulesEn[i] && (
                  <div className="text-xs text-brand-muted">{topic.usageRulesEn[i]}</div>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Section 3: Examples with Native Audio */}
      <section className="lingora-card p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-brand-text">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-mintSoft text-brand-mint">
            <Volume2 className="h-4 w-4" />
          </span>
          <span>3. ตัวอย่างประโยคพร้อมคำแปลและเสียงอ่าน</span>
        </div>

        <div className="space-y-3">
          {topic.examples.map((ex, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-brand-border bg-brand-bg/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1 min-w-0">
                <div className="text-base font-bold text-brand-text break-words">
                  {ex.target}
                </div>
                {ex.reading && (
                  <div className="text-xs font-semibold text-brand-primary">
                    คำอ่าน: {ex.reading}
                  </div>
                )}
                <div className="text-sm text-slate-700">{ex.meaningTh}</div>
                <div className="text-xs text-brand-muted">{ex.meaningEn}</div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => playExample(ex.target, idx, 0.95)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-3 py-2 text-xs font-bold text-white hover:bg-brand-primaryHover transition-colors"
                >
                  <Volume2 className={`h-3.5 w-3.5 ${speakingIdx === idx ? "animate-pulse" : ""}`} />
                  <span>ฟังเสียง</span>
                </button>
                <button
                  type="button"
                  onClick={() => playExample(ex.target, idx, 0.7)}
                  className="rounded-xl border border-brand-border bg-white px-2.5 py-2 font-mono text-xs font-bold text-brand-text hover:bg-brand-bg"
                  title="ฟังช้า 0.7x"
                >
                  0.7x
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 4: Common Mistakes */}
      <section className="lingora-card p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-brand-text">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <AlertTriangle className="h-4 w-4" />
          </span>
          <span>4. ข้อผิดพลาดที่พบบ่อย (Common Mistakes)</span>
        </div>

        <div className="grid md:grid-cols-2 gap-3.5">
          {topic.commonMistakes.map((m, i) => (
            <div
              key={i}
              className="rounded-2xl border border-brand-border bg-white p-4 space-y-2.5"
            >
              <div className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200/80 px-3 py-2 text-xs sm:text-sm text-rose-800">
                <XCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-500" />
                <span className="line-through decoration-rose-400">{m.wrong}</span>
              </div>
              <div className="flex items-start gap-2 rounded-xl bg-emerald-50 border border-emerald-200/80 px-3 py-2 text-xs sm:text-sm font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
                <span>{m.right}</span>
              </div>
              <div className="text-xs text-brand-muted pt-0.5">
                <strong className="text-brand-text">เหตุผล: </strong>
                {m.reasonTh}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 5: Interactive Exercises */}
      <section className="lingora-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-brand-text">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-pinkSoft text-brand-pink">
              <CheckCircle2 className="h-4 w-4" />
            </span>
            <span>5. แบบฝึกหัดพร้อมเฉลยและคำอธิบาย ({topic.exercises.length} ข้อ)</span>
          </div>
          {user ? (
            <HeartsIndicator variant="full" showTimer={true} />
          ) : (
            <Link
              href="/login"
              className="text-xs font-bold text-brand-primary hover:underline"
            >
              เข้าสู่ระบบเพื่อบันทึกคะแนน XP →
            </Link>
          )}
        </div>

        <div className="space-y-4">
          {topic.exercises.map((ex, idx) => {
            const fb = result?.feedback.find((f) => f.id === ex.id);
            const currentVal = answers[ex.id] || "";
            return (
              <div
                key={ex.id}
                className={`rounded-2xl border p-4 sm:p-5 space-y-3 transition-colors ${
                  fb
                    ? fb.isCorrect
                      ? "border-emerald-300 bg-emerald-50/40"
                      : "border-rose-300 bg-rose-50/40"
                    : "border-brand-border bg-brand-bg/35"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="text-xs font-mono font-bold text-brand-muted">
                      ข้อที่ {idx + 1} / {topic.exercises.length}
                    </div>
                    <div className="text-sm sm:text-base font-bold text-brand-text">
                      {ex.promptTh}
                    </div>
                    <div className="text-xs text-brand-muted">{ex.promptEn}</div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setHintsShown((prev) => ({ ...prev, [ex.id]: !prev[ex.id] }))
                    }
                    className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100"
                  >
                    <Lightbulb className="h-3 w-3" />
                    <span>{hintsShown[ex.id] ? "ซ่อนคำใบ้" : "ดูคำใบ้"}</span>
                  </button>
                </div>

                {hintsShown[ex.id] && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs text-amber-900">
                    💡 {ex.hintTh}
                  </div>
                )}

                {ex.kind === "mcq" && ex.options ? (
                  <div className="grid sm:grid-cols-2 gap-2">
                    {ex.options.map((opt) => {
                      const picked = currentVal === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            setAnswers((prev) => ({ ...prev, [ex.id]: opt }));
                            if (result) setResult(null);
                          }}
                          className={`rounded-xl border-2 px-3.5 py-2.5 text-left text-xs sm:text-sm font-semibold transition-all ${
                            picked
                              ? "border-brand-primary bg-brand-primarySoft text-brand-primary shadow-xs"
                              : "border-brand-border bg-white text-brand-text hover:border-brand-primary/40"
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <input
                    type="text"
                    value={currentVal}
                    onChange={(e) => {
                      setAnswers((prev) => ({ ...prev, [ex.id]: e.target.value }));
                      if (result) setResult(null);
                    }}
                    placeholder="พิมพ์คำตอบที่นี่..."
                    className="lingora-input max-w-md text-sm bg-white"
                  />
                )}

                {fb && (
                  <div
                    className={`rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm space-y-1 ${
                      fb.isCorrect
                        ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                        : "border-rose-200 bg-rose-50 text-rose-900"
                    }`}
                  >
                    <div className="font-bold flex items-center gap-1.5">
                      {fb.isCorrect ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          <span>ถูกต้อง!</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4 text-rose-600" />
                          <span>
                            ยังไม่ถูก — เฉลย: <span className="underline">{fb.correctAnswer}</span>
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-xs leading-relaxed opacity-95">{fb.explanationTh}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
            {errorMsg}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-brand-border pt-4">
          {result ? (
            <div className="flex flex-wrap items-center gap-3 text-sm font-bold">
              <span className="rounded-full bg-brand-mintSoft px-3.5 py-1.5 text-brand-mint">
                ได้คะแนน {result.score} / {result.maxScore} ({result.accuracyPct}%)
              </span>
              {result.earnedXp !== null && result.earnedXp > 0 && (
                <span className="rounded-full bg-amber-50 border border-amber-200 px-3.5 py-1.5 font-mono text-amber-800">
                  +{result.earnedXp} XP บันทึกเข้าบัญชีแล้ว!
                </span>
              )}
              {result.guestMode && (
                <span className="text-xs font-semibold text-brand-muted">
                  (โหมดทดลอง — เข้าสู่ระบบเพื่อสะสม XP และติดตามความคืบหน้า)
                </span>
              )}
            </div>
          ) : (
            <span className="text-xs text-brand-muted">
              เลือกหรือพิมพ์คำตอบให้ครบทุกข้อ แล้วกดตรวจคำตอบเพื่อรับคำอธิบายและ XP
            </span>
          )}

          <button
            type="button"
            disabled={submitting}
            onClick={handleSubmitExercises}
            className="lingora-btn-primary py-2.5 px-6 text-sm"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>
              {user && heartsState.hearts <= 0
                ? "❤️ หัวใจหมดแล้ว (รอรับคืน)"
                : result
                ? "ตรวจคำตอบอีกครั้ง"
                : "ส่งคำตอบและดูเฉลย"}
            </span>
          </button>
        </div>
      </section>
    </motion.div>
  );
}
