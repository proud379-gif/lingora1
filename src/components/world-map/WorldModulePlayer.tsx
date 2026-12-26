"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Headphones,
  Lightbulb,
  Loader2,
  MessageSquare,
  PenTool,
  Save,
  Sparkles,
  Volume2,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { CelebrationBurst } from "@/components/ui/magic";
import {
  evaluateFreeScenarioResponse,
  evaluateWritingChallenge,
  getDifficultyMeta,
} from "@/lib/world-map/evaluate";
import type {
  WorldCountryTrack,
  WorldDifficulty,
  WorldMedalTier,
  WorldModule,
} from "@/lib/world-map/types";
import { playCompleteSound, playCorrectSound, playWrongSound } from "@/lib/gamification/sound";
import { speakText as speakWithFallback, stopSpeech } from "@/lib/audio/tts";

interface WorldModulePlayerProps {
  track: WorldCountryTrack;
  module: WorldModule;
  difficulty: WorldDifficulty;
  savedDraft?: Record<string, unknown>;
  onClose: () => void;
  onCompleted: (payload: {
    moduleId: string;
    score: number;
    maxScore: number;
    accuracyPct: number;
    difficulty: WorldDifficulty;
  }) => Promise<{
    earnedXp: number;
    newlyEarnedMedals: WorldMedalTier[];
    isRepeat: boolean;
  }>;
}

export function WorldModulePlayer({
  track,
  module: mod,
  difficulty,
  savedDraft,
  onClose,
  onCompleted,
}: WorldModulePlayerProps) {
  const diffMeta = getDifficultyMeta(difficulty);
  const [phase, setPhase] = useState<"teach" | "practice" | "summary">("teach");
  const [speakingText, setSpeakingText] = useState<string | null>(null);
  const [audioRate, setAudioRate] = useState<number>(diffMeta.recommendedRate);
  const [showTranscript, setShowTranscript] = useState(difficulty === "intermediate");

  // Scenario Simulator states
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [scenarioPickedId, setScenarioPickedId] = useState<string>("");
  const [scenarioReplyText, setScenarioReplyText] = useState<string>(
    typeof savedDraft?.scenarioReply === "string" ? savedDraft.scenarioReply : ""
  );
  const [scenarioFreeEval, setScenarioFreeEval] = useState<ReturnType<
    typeof evaluateFreeScenarioResponse
  > | null>(null);
  const [scenarioScores, setScenarioScores] = useState<Record<string, number>>({});

  // Questions states
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [questionChecked, setQuestionChecked] = useState<Record<string, boolean>>({});
  const [revealedHints, setRevealedHints] = useState<Record<string, boolean>>({});

  // Writing state
  const [writingText, setWritingText] = useState<string>(
    typeof savedDraft?.writingText === "string" ? savedDraft.writingText : ""
  );
  const [writingEval, setWritingEval] = useState<ReturnType<
    typeof evaluateWritingChallenge
  > | null>(null);
  const [showModelSample, setShowModelSample] = useState(false);
  const [draftSavedNotice, setDraftSavedNotice] = useState(false);

  // Submission
  const [submitting, setSubmitting] = useState(false);
  const [completionInfo, setCompletionInfo] = useState<{
    accuracyPct: number;
    earnedXp: number;
    newlyEarnedMedals: WorldMedalTier[];
    isRepeat: boolean;
  } | null>(null);

  useEffect(() => {
    setAudioRate(diffMeta.recommendedRate);
    return () => {
      stopSpeech();
    };
  }, [diffMeta.recommendedRate]);

  function speak(text: string, rate = audioRate) {
    if (!text) return;
    void speakWithFallback(text, {
      lang: track.speechLocale,
      rate,
      onStart: () => setSpeakingText(text),
      onEnd: () => setSpeakingText(null),
      onError: () => setSpeakingText(null),
    });
  }

  function speakDialogue(lines: Array<{ text: string }>, rate = audioRate) {
    const full = lines.map((l) => l.text).join(" ");
    speak(full, rate);
  }

  async function saveDraft() {
    await fetch("/api/world-map/draft", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        countryCode: track.code,
        moduleId: mod.id,
        data: { writingText, scenarioReply: scenarioReplyText },
      }),
    }).catch(() => {});
    setDraftSavedNotice(true);
    setTimeout(() => setDraftSavedNotice(false), 2000);
  }

  function checkQuizQuestion(qId: string, correctAnswer: string) {
    const picked = answers[qId];
    if (!picked) return;
    setQuestionChecked((prev) => ({ ...prev, [qId]: true }));
    if (picked === correctAnswer) playCorrectSound();
    else playWrongSound();
  }

  function computeFinalAccuracy(): { score: number; maxScore: number; accuracyPct: number } {
    if (mod.type === "writing" && mod.writingTask) {
      const ev = evaluateWritingChallenge(writingText, mod.writingTask, track.code);
      return { score: ev.scorePct, maxScore: 100, accuracyPct: ev.scorePct };
    }

    let score = 0;
    let maxScore = 0;

    if (mod.scenarios && mod.scenarios.length > 0) {
      for (const sc of mod.scenarios) {
        maxScore += 35;
        score += Math.min(35, scenarioScores[sc.id] ?? 0);
      }
    }

    for (const q of mod.questions) {
      maxScore += q.points;
      if (answers[q.id] === q.correctAnswer) {
        score += q.points;
      }
    }

    if (maxScore === 0) return { score: 100, maxScore: 100, accuracyPct: 100 };
    return {
      score,
      maxScore,
      accuracyPct: Math.min(100, Math.round((score / maxScore) * 100)),
    };
  }

  async function handleSubmitCompletion() {
    setSubmitting(true);
    try {
      const result = computeFinalAccuracy();
      const resp = await onCompleted({
        moduleId: mod.id,
        score: result.score,
        maxScore: result.maxScore,
        accuracyPct: result.accuracyPct,
        difficulty,
      });
      setCompletionInfo({
        accuracyPct: result.accuracyPct,
        earnedXp: resp.earnedXp,
        newlyEarnedMedals: resp.newlyEarnedMedals,
        isRepeat: resp.isRepeat,
      });
      setPhase("summary");
      playCompleteSound();
    } finally {
      setSubmitting(false);
    }
  }

  const activeScenario = mod.scenarios?.[scenarioIdx];
  const allQuestionsChecked = mod.questions.every((q) => Boolean(questionChecked[q.id]));
  const canSubmitWriting = mod.type !== "writing" || Boolean(writingEval);
  const canSubmitPractice =
    mod.type === "writing"
      ? canSubmitWriting
      : mod.questions.length === 0 || allQuestionsChecked;

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="lingora-card overflow-hidden">
        <div className="grid grid-cols-5 h-1.5">
          <div className="bg-brand-primary" />
          <div className="bg-brand-secondary" />
          <div className="bg-brand-mint" />
          <div className="bg-brand-amber" />
          <div className="bg-brand-pink" />
        </div>
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-muted hover:text-brand-primary"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>กลับไปเส้นทางประเทศ {track.countryNameTh}</span>
            </button>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xl">{track.flag}</span>
              <h2 className="text-lg sm:text-xl font-bold text-brand-text">
                {mod.order}. {mod.titleTh}
              </h2>
              <Badge variant="violet" className="text-[11px] font-mono">
                {mod.titleEn}
              </Badge>
              <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${diffMeta.colorClass}`}>
                {diffMeta.label} ({diffMeta.xpMultiplier}x XP)
              </span>
            </div>
            <p className="text-xs text-brand-muted">{mod.overviewTh}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPhase("teach")}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                phase === "teach"
                  ? "bg-brand-primary text-white"
                  : "bg-brand-bg text-brand-text hover:bg-brand-primarySoft"
              }`}
            >
              1. บทเรียนและคำอธิบาย
            </button>
            <button
              type="button"
              onClick={() => setPhase("practice")}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                phase === "practice"
                  ? "bg-brand-secondary text-white"
                  : "bg-brand-bg text-brand-text hover:bg-brand-secondarySoft"
              }`}
            >
              2. ฝึกปฏิบัติ / ทดสอบ
            </button>
          </div>
        </div>
      </div>

      {/* PHASE 1: DEEP TEACHING FIRST */}
      {phase === "teach" && (
        <div className="space-y-5">
          {/* Vocabulary Teaching Deck */}
          {mod.vocabItems && mod.vocabItems.length > 0 && (
            <div className="grid md:grid-cols-2 gap-4">
              {mod.vocabItems.map((item) => (
                <div key={item.term} className="lingora-card p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Badge variant="blue" className="text-[10px] mb-1.5">
                        {item.register}
                      </Badge>
                      <h3 className="text-lg font-bold text-brand-text">{item.term}</h3>
                      <p className="font-mono text-xs text-brand-secondary">{item.reading}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => speak(item.term, 0.95)}
                      className="rounded-xl border border-brand-border bg-brand-bg p-2 text-brand-primary hover:bg-brand-primarySoft shrink-0"
                      aria-label={`Listen to ${item.term}`}
                    >
                      <Volume2 className={`h-4 w-4 ${speakingText === item.term ? "animate-pulse" : ""}`} />
                    </button>
                  </div>
                  <div className="rounded-xl bg-brand-bg/70 p-3 space-y-0.5">
                    <div className="text-sm font-bold text-brand-text">{item.meaningTh}</div>
                    <div className="text-xs text-brand-muted">{item.meaningEn}</div>
                  </div>
                  <div className="flex items-start gap-2 text-xs text-[#9A6B00] bg-brand-amberSoft/60 rounded-xl p-2.5">
                    <Lightbulb className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    <span>{item.nuanceNoteTh}</span>
                  </div>
                  <div className="border-t border-brand-border pt-2.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-brand-text">{item.exampleTarget}</span>
                      <button
                        type="button"
                        onClick={() => speak(item.exampleTarget, audioRate)}
                        className="text-brand-primary hover:underline text-[11px] shrink-0"
                      >
                        ฟังประโยค
                      </button>
                    </div>
                    <div className="text-xs text-brand-muted">{item.exampleMeaningTh}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Grammar Mastery Deep Teaching Cards */}
          {mod.grammarPoints && mod.grammarPoints.length > 0 && (
            <div className="space-y-4">
              {mod.grammarPoints.map((gp) => (
                <div key={gp.pattern} className="lingora-card p-6 space-y-4">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-2 rounded-lg bg-brand-secondarySoft px-3 py-1 font-mono text-xs font-bold text-brand-secondary">
                      {gp.pattern}
                    </div>
                    <h3 className="text-lg font-bold text-brand-text">{gp.nameTh}</h3>
                    <p className="text-xs text-brand-muted">{gp.nameEn}</p>
                  </div>
                  <p className="text-sm text-brand-text leading-relaxed">{gp.explanationTh}</p>
                  <div className="grid sm:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl border border-brand-danger/25 bg-brand-danger/5 p-3">
                      <div className="font-bold text-brand-danger mb-1">✗ ข้อผิดพลาดที่พบบ่อย</div>
                      <div className="font-medium text-brand-text">{gp.commonMistake}</div>
                    </div>
                    <div className="rounded-xl border border-brand-mint/35 bg-brand-mintSoft/55 p-3">
                      <div className="font-bold text-brand-mint mb-1">✓ รูปแบบเจ้าของภาษา</div>
                      <div className="font-medium text-brand-text">{gp.nativeCorrection}</div>
                    </div>
                  </div>
                  <div className="rounded-xl bg-brand-amberSoft/60 px-3.5 py-2.5 text-xs text-[#9A6B00] font-medium">
                    💡 {gp.contrastTipTh}
                  </div>
                  <div className="space-y-2">
                    {gp.examples.map((ex) => (
                      <div
                        key={ex.target}
                        className="flex items-start justify-between gap-3 rounded-xl border border-brand-border bg-brand-bg/40 p-3.5"
                      >
                        <div>
                          <div className="text-sm font-semibold text-brand-text">{ex.target}</div>
                          {ex.reading && (
                            <div className="font-mono text-[11px] text-brand-secondary">{ex.reading}</div>
                          )}
                          <div className="text-xs text-brand-muted mt-0.5">{ex.meaningTh}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => speak(ex.target, audioRate)}
                          className="rounded-lg border border-brand-border bg-white p-2 text-brand-primary shrink-0"
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Listening Coaching Card */}
          {mod.listeningDialogue && (
            <div className="lingora-card p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-primary">
                    <Headphones className="h-4 w-4" />
                    <span>{mod.listeningDialogue.contextTh}</span>
                  </div>
                  <h3 className="text-lg font-bold text-brand-text mt-1">
                    {mod.listeningDialogue.titleTh}
                  </h3>
                </div>
                <div className="flex items-center gap-1.5">
                  {[0.8, 1.0, 1.15].map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => setAudioRate(spd)}
                      className={`rounded-lg px-2.5 py-1 font-mono text-xs font-bold border ${
                        audioRate === spd
                          ? "border-brand-primary bg-brand-primary text-white"
                          : "border-brand-border bg-white text-brand-text"
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => speakDialogue(mod.listeningDialogue!.lines, audioRate)}
                  className="lingora-btn-primary text-xs"
                >
                  <Volume2 className="h-4 w-4" />
                  <span>เล่นบทสนทนาเต็ม ({audioRate}x)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowTranscript((v) => !v)}
                  className="lingora-btn-secondary text-xs"
                >
                  {showTranscript ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  <span>{showTranscript ? "ซ่อน Transcript" : "ดู Transcript ประกอบ"}</span>
                </button>
              </div>

              <div className="rounded-xl bg-brand-amberSoft/60 p-3.5 space-y-1 text-xs text-[#9A6B00]">
                <div className="font-bold">🎧 เทคนิคการฟังก่อนเริ่มทดสอบ:</div>
                {mod.listeningDialogue.coachingTipsTh.map((tip) => (
                  <div key={tip}>• {tip}</div>
                ))}
              </div>

              {showTranscript && (
                <div className="space-y-2.5 border-t border-brand-border pt-4">
                  {mod.listeningDialogue.lines.map((line, i) => (
                    <div
                      key={`${line.speaker}-${i}`}
                      className="rounded-xl border border-brand-border bg-brand-bg/50 p-3.5 flex items-start justify-between gap-3"
                    >
                      <div>
                        <div className="text-[11px] font-bold text-brand-primary">
                          {line.speaker} · {line.role}
                        </div>
                        <div className="text-sm font-semibold text-brand-text mt-0.5">{line.text}</div>
                        <div className="text-xs text-brand-muted mt-0.5">{line.meaningTh}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => speak(line.text, audioRate)}
                        className="rounded-lg bg-white border border-brand-border p-1.5 text-brand-primary shrink-0"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Reading Passage Card */}
          {mod.readingPassage && (
            <div className="lingora-card p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant="amber" className="text-[11px]">
                  {mod.readingPassage.sourceStyle} · ~{mod.readingPassage.estimatedReadMin} min
                </Badge>
                <button
                  type="button"
                  onClick={() => speak(mod.readingPassage!.paragraphs.join(" "), audioRate)}
                  className="lingora-btn-secondary py-1.5 text-xs"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>ฟังเสียงอ่านบทความ</span>
                </button>
              </div>
              <h3 className="text-xl font-bold text-brand-text">{mod.readingPassage.headline}</h3>
              <div className="space-y-3 text-sm sm:text-base leading-relaxed text-brand-text bg-brand-bg/50 rounded-2xl p-5 border border-brand-border">
                {mod.readingPassage.paragraphs.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
              <div className="grid sm:grid-cols-3 gap-2.5">
                {mod.readingPassage.glossary.map((g) => (
                  <div key={g.term} className="rounded-xl border border-brand-border bg-white p-3 text-xs">
                    <div className="font-bold text-brand-primary">{g.term}</div>
                    <div className="text-brand-muted mt-0.5">{g.meaningTh}</div>
                  </div>
                ))}
              </div>
              <div className="rounded-xl bg-brand-mintSoft/60 p-3.5 text-xs font-semibold text-brand-mint">
                สรุปใจความสำคัญ: {mod.readingPassage.summaryTakeawayTh}
              </div>
            </div>
          )}

          {/* Scenario Prep Overview */}
          {mod.scenarios && mod.scenarios.length > 0 && (
            <div className="lingora-card p-6 space-y-4">
              <div className="flex items-center gap-2 text-brand-secondary font-bold text-sm">
                <MessageSquare className="h-4 w-4" />
                <span>สถานการณ์จำลองที่คุณจะได้ฝึกในบทเรียนนี้ ({mod.scenarios.length} ฉาก)</span>
              </div>
              <div className="grid md:grid-cols-2 gap-3">
                {mod.scenarios.map((sc) => (
                  <div key={sc.id} className="rounded-2xl border border-brand-border bg-brand-bg/40 p-4 space-y-1.5">
                    <div className="text-xs font-bold text-brand-text">{sc.titleTh}</div>
                    <div className="text-[11px] text-brand-muted">{sc.settingTh}</div>
                    <div className="text-[11px] font-semibold text-brand-primary">เป้าหมาย: {sc.goalTh}</div>
                  </div>
                ))}
              </div>
              <p className="text-xs text-brand-muted">
                💡 คำแนะนำ: ในขั้นตอนถัดไป คุณสามารถเลือกคำตอบตามน้ำเสียง หรือพิมพ์ประโยคตอบกลับเองให้ระบบประเมินได้ทันที
              </p>
            </div>
          )}

          {/* Writing Guide Overview */}
          {mod.writingTask && (
            <div className="lingora-card p-6 space-y-4">
              <div className="flex items-center gap-2">
                <PenTool className="h-4 w-4 text-brand-pink" />
                <h3 className="text-lg font-bold text-brand-text">{mod.writingTask.titleTh}</h3>
                <Badge variant="pink">{mod.writingTask.registerLabel}</Badge>
              </div>
              <p className="text-sm text-brand-text">{mod.writingTask.scenarioTh}</p>
              <div className="space-y-1.5 text-xs">
                <div className="font-bold text-brand-muted">โครงสร้างที่แนะนำก่อนเริ่มเขียน:</div>
                {mod.writingTask.structureChecklistTh.map((item) => (
                  <div key={item} className="flex items-center gap-2 text-brand-text">
                    <CheckCircle2 className="h-3.5 w-3.5 text-brand-mint shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs font-semibold text-brand-muted">คำเชื่อม/สำนวนเป้าหมาย:</span>
                {mod.writingTask.requiredConnectors.map((c) => (
                  <span key={c} className="rounded-full bg-brand-primarySoft px-2.5 py-0.5 font-mono text-xs font-bold text-brand-primary">
                    {c}
                  </span>
                ))}
              </div>
            </div>
          )}

          {mod.type === "final_exam" && (
            <div className="lingora-card p-6 space-y-3 border-l-4 border-l-brand-amber">
              <div className="flex items-center gap-2 text-sm font-bold text-[#B97A09]">
                <Award className="h-5 w-5" />
                <span>เกณฑ์การสอบ Final Examination ประจำ {track.countryNameTh}</span>
              </div>
              <p className="text-sm text-brand-text">{mod.overviewTh}</p>
              <p className="text-xs text-brand-muted">
                ระดับความยากที่เลือก: <strong>{diffMeta.label}</strong> · เกณฑ์ผ่านแนะนำ: <strong>{diffMeta.passScore}%</strong> · รางวัล: <strong>+{Math.round(mod.xpReward * diffMeta.xpMultiplier)} XP</strong>
              </p>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setPhase("practice")}
              className="lingora-btn-primary px-6 py-3"
            >
              <span>เข้าใจบทเรียนแล้ว · เริ่มฝึกปฏิบัติและทดสอบ</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* PHASE 2: INTERACTIVE PRACTICE / SCENARIO SIMULATOR / WRITING / EXAM */}
      {phase === "practice" && (
        <div className="space-y-6">
          {/* Real-life Scenario Simulator */}
          {activeScenario && (
            <div className="lingora-card p-6 space-y-5 border-t-4 border-t-brand-secondary">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <Badge variant="violet" className="text-[11px] mb-1">
                    Scenario {scenarioIdx + 1} / {mod.scenarios!.length}
                  </Badge>
                  <h3 className="text-lg font-bold text-brand-text">{activeScenario.titleTh}</h3>
                  <p className="text-xs text-brand-muted">{activeScenario.settingTh}</p>
                </div>
                {mod.scenarios!.length > 1 && (
                  <div className="flex gap-1.5">
                    {mod.scenarios!.map((sc, i) => (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => {
                          setScenarioIdx(i);
                          setScenarioPickedId("");
                          setScenarioFreeEval(null);
                        }}
                        className={`rounded-lg px-2.5 py-1 text-xs font-bold border ${
                          i === scenarioIdx
                            ? "bg-brand-secondary text-white border-brand-secondary"
                            : "bg-white text-brand-text border-brand-border"
                        }`}
                      >
                        ฉาก {i + 1}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Partner Dialogue Bubble */}
              <div className="rounded-2xl border border-brand-border bg-brand-bg/70 p-4 flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-brand-secondary">
                    {activeScenario.partnerName} · {activeScenario.partnerRole}
                  </div>
                  <p className="text-base font-semibold text-brand-text">
                    “{activeScenario.partnerLine}”
                  </p>
                  <p className="text-xs text-brand-muted">{activeScenario.partnerMeaningTh}</p>
                  <p className="text-xs font-semibold text-brand-primary pt-1">
                    🎯 ภารกิจของคุณ: {activeScenario.goalTh}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => speak(activeScenario.partnerLine, audioRate)}
                  className="rounded-xl bg-white border border-brand-border p-2.5 text-brand-primary shrink-0"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>

              {/* Option A: Choice Cards */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-brand-muted">
                  ทางเลือกที่ 1: เลือกประโยคตอบกลับที่เหมาะสมที่สุด
                </div>
                {activeScenario.options.map((opt) => {
                  const picked = scenarioPickedId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setScenarioPickedId(opt.id);
                        setScenarioScores((prev) => ({
                          ...prev,
                          [activeScenario.id]: Math.max(prev[activeScenario.id] || 0, opt.points),
                        }));
                        if (opt.tone === "best") playCorrectSound();
                        else if (opt.tone === "awkward") playWrongSound();
                      }}
                      className={`w-full rounded-2xl border-2 p-4 text-left transition-all space-y-1.5 ${
                        picked
                          ? opt.tone === "best"
                            ? "border-brand-mint bg-brand-mintSoft/55"
                            : opt.tone === "acceptable"
                            ? "border-brand-amber bg-brand-amberSoft/55"
                            : "border-brand-danger bg-brand-danger/5"
                          : "border-brand-border bg-white hover:border-brand-primary/40"
                      }`}
                    >
                      <div className="text-sm font-semibold text-brand-text">{opt.text}</div>
                      {picked && (
                        <div className="text-xs font-medium text-brand-text pt-1 border-t border-brand-border/50">
                          {opt.tone === "best" ? "✅ ดีเยี่ยม: " : opt.tone === "acceptable" ? "⚠️ พอใช้ได้: " : "❌ ควรปรับ: "}
                          {opt.feedbackTh}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Option B: Free-text Reply Evaluator */}
              <div className="border-t border-brand-border pt-4 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-brand-muted">
                  ทางเลือกที่ 2: พิมพ์ประโยคตอบกลับด้วยตนเอง (Free Response)
                </div>
                <p className="text-xs text-brand-muted">{activeScenario.freeResponseGuide.promptHintTh}</p>
                <textarea
                  rows={3}
                  value={scenarioReplyText}
                  onChange={(e) => setScenarioReplyText(e.target.value)}
                  placeholder={`พิมพ์คำตอบเป็นภาษา${track.countryNameTh}...`}
                  className="lingora-input"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const ev = evaluateFreeScenarioResponse(
                        scenarioReplyText,
                        activeScenario.freeResponseGuide.keyPhrases,
                        track.code
                      );
                      setScenarioFreeEval(ev);
                      const mappedPoints = Math.round((ev.scorePct / 100) * 35);
                      setScenarioScores((prev) => ({
                        ...prev,
                        [activeScenario.id]: Math.max(prev[activeScenario.id] || 0, mappedPoints),
                      }));
                      if (ev.scorePct >= 70) playCorrectSound();
                    }}
                    className="lingora-btn-secondary text-xs"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-brand-secondary" />
                    <span>ตรวจประโยคของฉัน</span>
                  </button>
                  <button
                    type="button"
                    onClick={saveDraft}
                    className="lingora-btn-secondary text-xs"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>{draftSavedNotice ? "บันทึกฉบับร่างแล้ว ✓" : "บันทึกฉบับร่าง"}</span>
                  </button>
                </div>

                {scenarioFreeEval && (
                  <div className="rounded-xl border border-brand-primary/25 bg-brand-primarySoft/45 p-4 text-xs space-y-1.5">
                    <div className="font-bold text-brand-primary">
                      คะแนนการสื่อสาร: {scenarioFreeEval.scorePct}% — {scenarioFreeEval.feedbackTh}
                    </div>
                    <div className="text-brand-text">
                      <strong>ตัวอย่างประโยคเจ้าของภาษา:</strong> {activeScenario.freeResponseGuide.modelAnswer}
                    </div>
                    <div className="text-brand-muted">
                      {activeScenario.freeResponseGuide.modelExplanationTh}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Writing Challenge Editor */}
          {mod.writingTask && (
            <div className="lingora-card p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-bold text-brand-text">{mod.writingTask.titleTh}</h3>
                  <p className="text-xs text-brand-muted">{mod.writingTask.scenarioTh}</p>
                </div>
                <Badge variant="pink">{mod.writingTask.maxLengthHint}</Badge>
              </div>
              <textarea
                rows={6}
                value={writingText}
                onChange={(e) => setWritingText(e.target.value)}
                placeholder="เขียนข้อความหรืออีเมลของคุณที่นี่..."
                className="lingora-input text-sm leading-relaxed"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const ev = evaluateWritingChallenge(writingText, mod.writingTask!, track.code);
                    setWritingEval(ev);
                    if (ev.passed) playCorrectSound();
                    else playWrongSound();
                  }}
                  className="lingora-btn-primary text-xs"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>ประเมินงานเขียน</span>
                </button>
                <button
                  type="button"
                  onClick={saveDraft}
                  className="lingora-btn-secondary text-xs"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{draftSavedNotice ? "บันทึกฉบับร่างแล้ว ✓" : "บันทึกฉบับร่าง"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowModelSample((v) => !v)}
                  className="lingora-btn-secondary text-xs"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>{showModelSample ? "ซ่อนตัวอย่าง" : "ดูคำตอบตัวอย่าง"}</span>
                </button>
              </div>

              {writingEval && (
                <div
                  className={`rounded-2xl border p-4 space-y-2 text-xs ${
                    writingEval.passed
                      ? "border-brand-mint/40 bg-brand-mintSoft/55"
                      : "border-brand-amber/40 bg-brand-amberSoft/55"
                  }`}
                >
                  <div className="text-sm font-bold text-brand-text">
                    คะแนนโครงสร้างและคำเชื่อม: {writingEval.scorePct}%
                  </div>
                  <p className="text-brand-text">{writingEval.feedbackTh}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {mod.writingTask.requiredConnectors.map((c) => {
                      const matched = writingEval.matchedConnectors.includes(c);
                      return (
                        <span
                          key={c}
                          className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                            matched
                              ? "bg-brand-mint text-white"
                              : "bg-white text-brand-muted border border-brand-border"
                          }`}
                        >
                          {matched ? "✓ " : "○ "}
                          {c}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              {showModelSample && (
                <div className="rounded-2xl border border-brand-border bg-brand-bg/60 p-4 space-y-2 text-xs">
                  <div className="font-bold text-brand-primary">คำตอบตัวอย่างระดับสูง:</div>
                  <p className="text-sm text-brand-text leading-relaxed">{mod.writingTask.sampleAnswer}</p>
                  <p className="text-brand-muted">💡 {mod.writingTask.sampleNotesTh}</p>
                </div>
              )}
            </div>
          )}

          {/* Graded Quiz / Inference Questions */}
          {mod.questions.length > 0 && (
            <div className="space-y-4">
              {mod.questions.map((q, idx) => {
                const picked = answers[q.id];
                const checked = Boolean(questionChecked[q.id]);
                const isRight = checked && picked === q.correctAnswer;
                return (
                  <div key={q.id} className="lingora-card p-6 space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-[11px] font-bold text-brand-primary">
                          Q{idx + 1} · {q.points} pts
                        </span>
                        <h4 className="text-sm sm:text-base font-bold text-brand-text mt-0.5">
                          {q.promptTh}
                        </h4>
                        <p className="text-xs text-brand-muted">{q.promptEn}</p>
                      </div>
                      {difficulty !== "expert" && (
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedHints((p) => ({ ...p, [q.id]: !p[q.id] }))
                          }
                          className="text-xs font-semibold text-[#9A6B00] hover:underline shrink-0"
                        >
                          {revealedHints[q.id] ? "ซ่อนคำใบ้" : "💡 คำใบ้"}
                        </button>
                      )}
                    </div>

                    {revealedHints[q.id] && (
                      <div className="rounded-xl bg-brand-amberSoft/60 px-3 py-2 text-xs text-[#9A6B00]">
                        {q.hintTh}
                      </div>
                    )}

                    <div className="space-y-2">
                      {q.options.map((opt) => {
                        const selected = picked === opt;
                        const correctOpt = opt === q.correctAnswer;
                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={checked}
                            onClick={() => setAnswers((p) => ({ ...p, [q.id]: opt }))}
                            className={`w-full rounded-xl border-2 px-4 py-3 text-left text-sm font-medium transition-all ${
                              checked
                                ? correctOpt
                                  ? "border-brand-mint bg-brand-mintSoft/60 text-brand-text"
                                  : selected
                                  ? "border-brand-danger bg-brand-danger/5 text-brand-danger"
                                  : "border-brand-border bg-white opacity-60"
                                : selected
                                ? "border-brand-primary bg-brand-primarySoft/60 text-brand-primary"
                                : "border-brand-border bg-white hover:border-brand-primary/35"
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    {!checked ? (
                      <button
                        type="button"
                        disabled={!picked}
                        onClick={() => checkQuizQuestion(q.id, q.correctAnswer)}
                        className="lingora-btn-secondary text-xs disabled:opacity-45"
                      >
                        ตรวจคำตอบข้อนี้
                      </button>
                    ) : (
                      <div
                        className={`rounded-xl border p-3.5 text-xs space-y-1 ${
                          isRight
                            ? "border-brand-mint/40 bg-brand-mintSoft/55 text-brand-text"
                            : "border-brand-danger/30 bg-brand-danger/5 text-brand-text"
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-bold">
                          {isRight ? (
                            <>
                              <CheckCircle2 className="h-4 w-4 text-brand-mint" />
                              <span className="text-brand-mint">ถูกต้อง!</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="h-4 w-4 text-brand-danger" />
                              <span className="text-brand-danger">ยังไม่ถูก — คำตอบคือ: {q.correctAnswer}</span>
                            </>
                          )}
                        </div>
                        <p>{q.explanationTh}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setPhase("teach")}
              className="lingora-btn-secondary text-xs"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>กลับไปทบทวนคำอธิบาย</span>
            </button>

            <button
              type="button"
              disabled={!canSubmitPractice || submitting}
              onClick={handleSubmitCompletion}
              className="lingora-btn-primary px-6 py-3 disabled:opacity-45"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>บันทึกผลและรับ +{Math.round(mod.xpReward * diffMeta.xpMultiplier)} XP</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* PHASE 3: COMPLETION SUMMARY & MEDALS */}
      {phase === "summary" && completionInfo && (
        <div className="lingora-card relative overflow-hidden p-8 text-center space-y-5">
          <CelebrationBurst active={true} className="top-10" />
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-brand-amberSoft border-4 border-brand-amber text-[#D97706] shadow-md">
            <Award className="h-10 w-10" />
          </div>
          <div className="space-y-1">
            <h3 className="text-2xl font-bold text-brand-text">
              ผ่านบทเรียน {mod.titleTh} สำเร็จ!
            </h3>
            <p className="text-sm text-brand-muted">
              บันทึกความคืบหน้าและซิงค์ XP เข้ากับบัญชี Lingora ของคุณเรียบร้อยแล้ว
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-w-md mx-auto">
            <div className="rounded-xl border border-brand-primary/25 bg-brand-primarySoft/50 p-3">
              <div className="text-[11px] text-brand-muted">XP ที่ได้รับ</div>
              <div className="font-mono text-xl font-bold text-brand-primary">
                +{completionInfo.earnedXp}
              </div>
            </div>
            <div className="rounded-xl border border-brand-mint/25 bg-brand-mintSoft/50 p-3">
              <div className="text-[11px] text-brand-muted">ความแม่นยำ</div>
              <div className="font-mono text-xl font-bold text-brand-mint">
                {completionInfo.accuracyPct}%
              </div>
            </div>
            <div className="col-span-2 sm:col-span-1 rounded-xl border border-brand-secondary/25 bg-brand-secondarySoft/50 p-3">
              <div className="text-[11px] text-brand-muted">ระดับ</div>
              <div className="text-xs font-bold text-brand-secondary mt-1.5">
                {diffMeta.label}
              </div>
            </div>
          </div>

          {completionInfo.newlyEarnedMedals.length > 0 && (
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-amber/40 bg-brand-amberSoft px-4 py-2 text-xs font-bold text-[#9A6B00]">
              <Award className="h-4 w-4" />
              <span>
                ปลดล็อกเหรียญใหม่: {completionInfo.newlyEarnedMedals.map((m) => m.toUpperCase()).join(", ")}!
              </span>
            </div>
          )}

          <div>
            <button type="button" onClick={onClose} className="lingora-btn-primary px-7 py-3">
              <span>กลับไปยังเส้นทางประเทศ {track.countryNameTh}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
