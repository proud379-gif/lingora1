"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Award,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Loader2,
  Lock,
  Play,
  RotateCcw,
  Sparkles,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/ui/AppShell";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { GRAMMAR_LANGUAGES, type GrammarLanguageCode } from "@/lib/grammar/types";
import type { UserProfile } from "@/types/lingora";

interface PublicQuestion {
  id: string;
  skill: string;
  cefrLevel: string;
  promptTh: string;
  promptEn: string;
  contextPassage?: string;
  options: string[];
}

interface ExamSession {
  examId: string;
  languageCode: GrammarLanguageCode;
  levelCode: string;
  timeLimitSeconds: number;
  questions: PublicQuestion[];
}

interface GradedResult {
  attemptId: string;
  earnedXp: number;
  totalQuestions: number;
  correctCount: number;
  scorePct: number;
  durationSeconds: number;
  categoryBreakdown: Record<
    string,
    { labelTh: string; correct: number; total: number; accuracyPct: number }
  >;
  weakestCategories: Array<{
    skill: string;
    labelTh: string;
    accuracyPct: number;
    recommendationTh: string;
  }>;
  details: Array<{
    id: string;
    skill: string;
    promptTh: string;
    userAnswer: string;
    correctAnswer: string;
    isCorrect: boolean;
    explanationTh: string;
    explanationEn: string;
  }>;
}

interface ExamHistoryItem {
  id: string;
  languageCode: string;
  levelCode: string;
  totalQuestions: number;
  correctCount: number;
  scorePct: number;
  durationSeconds: number;
  weakestCategories: Array<{ labelTh: string; accuracyPct: number }>;
  createdAt: string;
}

function formatTimer(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export default function ExamPrepPage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [lockedMessage, setLockedMessage] = useState("");
  const [loading, setLoading] = useState(true);

  const [selectedLang, setSelectedLang] = useState<GrammarLanguageCode>("en");
  const [selectedLevel, setSelectedLevel] = useState<string>("MIXED");
  const [questionCount, setQuestionCount] = useState<number>(8);

  const [history, setHistory] = useState<ExamHistoryItem[]>([]);
  const [activeExam, setActiveExam] = useState<ExamSession | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<GradedResult | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  const loadOverview = useCallback(async () => {
    const meRes = await fetch("/api/auth/me", { cache: "no-store" });
    const meData = await meRes.json().catch(() => ({}));
    if (!meData.user) {
      window.location.replace("/login?next=/exam-prep");
      return;
    }
    setUser(meData.user);

    const res = await fetch("/api/exam-prep", { cache: "no-store" });
    const json = await res.json().catch(() => ({}));
    if (res.status === 403 && json.code === "SUBSCRIPTION_REQUIRED") {
      setLockedMessage(
        json.error || "ห้องจำลองข้อสอบสำหรับสมาชิก Exam Preparation (99 บาท/เดือน) ขึ้นไป"
      );
      return;
    }
    setLockedMessage("");
    setHistory(Array.isArray(json.history) ? json.history : []);
  }, []);

  useEffect(() => {
    loadOverview().finally(() => setLoading(false));
  }, [loadOverview]);

  const submitExam = useCallback(async () => {
    if (!activeExam || submitting) return;
    setSubmitting(true);
    setErrorMsg("");
    try {
      const usedSeconds = Math.max(
        1,
        activeExam.timeLimitSeconds - Math.max(0, secondsLeft)
      );
      const res = await fetch("/api/exam-prep", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          languageCode: activeExam.languageCode,
          levelCode: activeExam.levelCode,
          durationSeconds: usedSeconds,
          questionIds: activeExam.questions.map((q) => q.id),
          answers,
        }),
      });
      const json = await res.json();
      if (res.status === 403) {
        setLockedMessage(json.error);
        setActiveExam(null);
        return;
      }
      if (!res.ok) {
        setErrorMsg(json.error || "ส่งข้อสอบไม่สำเร็จ");
        return;
      }
      if (json.user) setUser(json.user);
      setResult(json as GradedResult);
      setActiveExam(null);
      await loadOverview();
    } finally {
      setSubmitting(false);
    }
  }, [activeExam, answers, loadOverview, secondsLeft, submitting]);

  // Real-time countdown clock during exam simulation
  useEffect(() => {
    if (!activeExam) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          void submitExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeExam, submitExam]);

  async function startExam() {
    setErrorMsg("");
    setResult(null);
    setLoading(true);
    try {
      const res = await fetch(
        `/api/exam-prep?mode=start&lang=${selectedLang}&level=${selectedLevel}&count=${questionCount}`,
        { cache: "no-store" }
      );
      const json = await res.json();
      if (res.status === 403) {
        setLockedMessage(json.error);
        return;
      }
      if (!res.ok || !json.exam) {
        setErrorMsg(json.error || "ไม่สามารถสร้างชุดข้อสอบได้");
        return;
      }
      setAnswers({});
      setActiveExam(json.exam);
      setSecondsLeft(json.exam.timeLimitSeconds);
    } finally {
      setLoading(false);
    }
  }

  if (loading || !user) {
    return (
      <div className="min-h-[100dvh] bg-brand-bg flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand-primary" />
      </div>
    );
  }

  return (
    <AppShell user={user}>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-brand-primary">
              EXAM PREPARATION ROOM · 8 LANGUAGES
            </span>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-brand-text">
              ห้องจำลองข้อสอบภาษาและวิเคราะห์จุดอ่อน
            </h1>
            <p className="mt-1 text-sm text-brand-muted">
              ฝึกทำข้อสอบจับเวลาแบบสนามจริง พร้อมเฉลยละเอียด วิเคราะห์คะแนนรายทักษะ และประวัติย้อนหลัง
            </p>
          </div>
          {!lockedMessage && (
            <Badge variant="blue" className="font-mono text-xs">
              สอบแล้ว {history.length} ครั้ง
            </Badge>
          )}
        </div>

        {lockedMessage ? (
          <div className="lingora-card p-8 text-center space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-primarySoft text-brand-primary">
              <Lock className="h-8 w-8" />
            </div>
            <h2 className="text-xl font-bold text-brand-text">
              ปลดล็อกห้องจำลองข้อสอบ (Exam Preparation)
            </h2>
            <p className="text-sm text-brand-muted max-w-lg mx-auto">{lockedMessage}</p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link href="/pricing?plan=exam_prep" className="lingora-btn-primary text-sm">
                สมัคร Exam Preparation (99 บาท/เดือน)
              </Link>
              <Link href="/pricing?plan=ai_conversation" className="lingora-btn-secondary text-sm">
                หรือ AI Conversation (199 บาท — ครบทุกสิทธิ์)
              </Link>
            </div>
          </div>
        ) : activeExam ? (
          <div className="space-y-5">
            {/* Sticky Timed Exam Header */}
            <div className="sticky top-16 z-20 rounded-2xl border-2 border-brand-primary/30 bg-white/95 backdrop-blur-md px-5 py-3.5 shadow-md flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-sm font-bold text-brand-text">
                <ClipboardCheck className="h-5 w-5 text-brand-primary" />
                <span>
                  ข้อสอบจำลอง ({activeExam.languageCode.toUpperCase()} · {activeExam.levelCode})
                </span>
                <span className="font-mono text-xs text-brand-muted">
                  ตอบแล้ว {Object.keys(answers).length}/{activeExam.questions.length} ข้อ
                </span>
              </div>
              <div
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-mono text-sm font-black ${
                  secondsLeft <= 60
                    ? "bg-rose-100 text-rose-700 animate-pulse"
                    : "bg-brand-primarySoft text-brand-primary"
                }`}
              >
                <Clock className="h-4 w-4" />
                <span>{formatTimer(secondsLeft)}</span>
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
                {errorMsg}
              </div>
            )}

            <div className="space-y-4">
              {activeExam.questions.map((q, idx) => (
                <div key={q.id} className="lingora-card p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-brand-primary">
                      ข้อที่ {idx + 1} / {activeExam.questions.length} · CEFR {q.cefrLevel}
                    </span>
                    <Badge variant="neutral" className="text-[10px] uppercase">
                      {q.skill}
                    </Badge>
                  </div>

                  {q.contextPassage && (
                    <div className="rounded-xl border border-brand-border bg-brand-bg/70 p-3.5 text-xs sm:text-sm text-brand-text leading-relaxed whitespace-pre-line">
                      {q.contextPassage}
                    </div>
                  )}

                  <div className="space-y-0.5">
                    <div className="text-sm sm:text-base font-bold text-brand-text">
                      {q.promptTh}
                    </div>
                    <div className="text-xs text-brand-muted">{q.promptEn}</div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-2.5 pt-1">
                    {q.options.map((opt) => {
                      const picked = answers[q.id] === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                          className={`rounded-xl border-2 px-4 py-2.5 text-left text-xs sm:text-sm font-semibold transition-all ${
                            picked
                              ? "border-brand-primary bg-brand-primarySoft text-brand-primary"
                              : "border-brand-border bg-white text-brand-text hover:border-brand-primary/40"
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setActiveExam(null)}
                className="lingora-btn-secondary text-xs"
              >
                ออกจากการสอบ
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void submitExam()}
                className="lingora-btn-primary px-6 py-3 text-sm"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>ส่งกระดาษคำตอบและวิเคราะห์ผลสอบ</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Graded Results & Weakness Breakdown */}
            {result && (
              <div className="lingora-card p-6 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-brand-border pb-4">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-mintSoft px-3 py-0.5 text-xs font-bold text-brand-mint">
                      <Award className="h-3.5 w-3.5" />
                      ผลการสอบจำลอง (+{result.earnedXp} XP)
                    </span>
                    <h2 className="mt-2 text-2xl font-black text-brand-text">
                      ได้ {result.correctCount} / {result.totalQuestions} ข้อ ({result.scorePct}%)
                    </h2>
                    <p className="text-xs text-brand-muted">
                      ใช้เวลาทำข้อสอบ {formatTimer(result.durationSeconds)} นาที
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void startExam()}
                    className="lingora-btn-primary text-xs"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>ทำชุดใหม่</span>
                  </button>
                </div>

                {/* Category Score Breakdown */}
                <div className="grid sm:grid-cols-2 gap-4">
                  {Object.entries(result.categoryBreakdown).map(([skill, stat]) => (
                    <div
                      key={skill}
                      className="rounded-2xl border border-brand-border bg-brand-bg/40 p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-brand-text">{stat.labelTh}</span>
                        <span className="font-mono text-brand-primary">
                          {stat.correct}/{stat.total} ({stat.accuracyPct}%)
                        </span>
                      </div>
                      <Progress
                        value={stat.accuracyPct}
                        className="h-2"
                        indicatorClassName={
                          stat.accuracyPct >= 80
                            ? "bg-brand-mint"
                            : stat.accuracyPct >= 50
                            ? "bg-brand-amber"
                            : "bg-brand-pink"
                        }
                      />
                    </div>
                  ))}
                </div>

                {/* Weakest Areas Analysis */}
                {result.weakestCategories.length > 0 ? (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                      <span>การวิเคราะห์จุดอ่อนและคำแนะนำเฉพาะบุคคล</span>
                    </div>
                    <div className="space-y-2">
                      {result.weakestCategories.map((w) => (
                        <div key={w.skill} className="text-xs text-amber-950">
                          <strong>
                            • {w.labelTh} ({w.accuracyPct}%):
                          </strong>{" "}
                          {w.recommendationTh}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-bold text-emerald-800 flex items-center gap-2">
                    <Sparkles className="h-4 w-4" />
                    <span>ยอดเยี่ยม! ทุกหมวดทักษะของคุณมีความแม่นยำสูงเกิน 80%</span>
                  </div>
                )}

                {/* Detailed Explanations Per Question */}
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-brand-text">
                    เฉลยพร้อมคำอธิบายอย่างละเอียด ({result.details.length} ข้อ)
                  </h3>
                  {result.details.map((d, i) => (
                    <div
                      key={d.id}
                      className={`rounded-2xl border p-4 space-y-1.5 text-xs ${
                        d.isCorrect
                          ? "border-emerald-200 bg-emerald-50/50"
                          : "border-rose-200 bg-rose-50/50"
                      }`}
                    >
                      <div className="flex items-start gap-2 font-bold">
                        {d.isCorrect ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                        ) : (
                          <XCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                        )}
                        <span className="text-brand-text">
                          ข้อ {i + 1}. {d.promptTh}
                        </span>
                      </div>
                      <div className="pl-6 space-y-1">
                        <div>
                          คำตอบของคุณ:{" "}
                          <strong className={d.isCorrect ? "text-emerald-700" : "text-rose-700"}>
                            {d.userAnswer || "(ไม่ได้ตอบ)"}
                          </strong>{" "}
                          {!d.isCorrect && (
                            <>
                              · เฉลย: <strong className="text-brand-primary">{d.correctAnswer}</strong>
                            </>
                          )}
                        </div>
                        <p className="text-brand-muted leading-relaxed">{d.explanationTh}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Start New Exam Card */}
            <div className="lingora-card p-6 space-y-5">
              <h2 className="text-base font-bold text-brand-text">ตั้งค่าห้องจำลองข้อสอบ</h2>
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-brand-text mb-1.5">
                    ภาษาที่ต้องการสอบ
                  </label>
                  <select
                    value={selectedLang}
                    onChange={(e) => setSelectedLang(e.target.value as GrammarLanguageCode)}
                    className="lingora-input text-sm"
                  >
                    {GRAMMAR_LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.flag} {l.nativeName} ({l.name})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-brand-text mb-1.5">
                    ระดับความยาก (CEFR)
                  </label>
                  <select
                    value={selectedLevel}
                    onChange={(e) => setSelectedLevel(e.target.value)}
                    className="lingora-input text-sm"
                  >
                    <option value="MIXED">รวมทุกระดับ (A1–C2)</option>
                    <option value="A1">A1 — พื้นฐานเริ่มต้น</option>
                    <option value="A2">A2 — พื้นฐาน</option>
                    <option value="B1">B1 — ระดับกลาง</option>
                    <option value="B2">B2 — ระดับกลางสูง</option>
                    <option value="C1">C1 — ระดับสูง</option>
                    <option value="C2">C2 — ผู้เชี่ยวชาญ</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-brand-text mb-1.5">
                    จำนวนข้อและเวลา
                  </label>
                  <select
                    value={questionCount}
                    onChange={(e) => setQuestionCount(Number(e.target.value))}
                    className="lingora-input text-sm"
                  >
                    <option value={8}>8 ข้อ (จับเวลา 6 นาที)</option>
                    <option value={12}>12 ข้อ (จับเวลา 9 นาที)</option>
                    <option value={16}>16 ข้อ (จับเวลา 12 นาที)</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end">
                <button type="button" onClick={() => void startExam()} className="lingora-btn-primary text-sm">
                  <Play className="h-4 w-4" />
                  <span>เริ่มทำข้อสอบจับเวลา</span>
                </button>
              </div>
            </div>

            {/* Historical Exam Attempts */}
            <div className="lingora-card p-6 space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-brand-text">
                <BarChart3 className="h-4 w-4 text-brand-secondary" />
                <span>ประวัติผลสอบย้อนหลัง ({history.length} ครั้ง)</span>
              </div>
              {history.length === 0 ? (
                <p className="text-xs text-brand-muted">
                  ยังไม่มีประวัติการสอบ ลองเริ่มทำชุดทดสอบแรกด้านบนได้เลย!
                </p>
              ) : (
                <div className="divide-y divide-brand-border">
                  {history.map((item) => (
                    <div
                      key={item.id}
                      className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="font-bold text-brand-text">
                          {item.languageCode.toUpperCase()} · ระดับ {item.levelCode} ({item.correctCount}/{item.totalQuestions} ข้อ)
                        </div>
                        <div className="text-brand-muted">
                          เวลา {formatTimer(item.durationSeconds)} ·{" "}
                          {new Date(item.createdAt).toLocaleString("th-TH")}
                          {item.weakestCategories[0]
                            ? ` · จุดอ่อน: ${item.weakestCategories[0].labelTh} (${item.weakestCategories[0].accuracyPct}%)`
                            : ""}
                        </div>
                      </div>
                      <Badge
                        variant={item.scorePct >= 80 ? "mint" : item.scorePct >= 50 ? "amber" : "pink"}
                        className="font-mono"
                      >
                        {item.scorePct}%
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
