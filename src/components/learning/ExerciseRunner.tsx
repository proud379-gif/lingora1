"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Coffee,
  Flame,
  Headphones,
  Lightbulb,
  Link2,
  Loader2,
  MessageCircleHeart,
  Mic,
  MicOff,
  MoveHorizontal,
  PenTool,
  RotateCcw,
  Sparkles,
  TrainFront,
  Volume2,
  VolumeX,
  XCircle,
  Zap,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { CelebrationBurst } from "@/components/ui/magic";
import { HeartsIndicator } from "@/components/gamification/HeartsIndicator";
import { useHearts } from "@/components/gamification/HeartsProvider";
import type { HeartsState } from "@/lib/gamification/hearts";
import {
  isSoundEnabled,
  playCompleteSound,
  playCorrectSound,
  playTapSound,
  playWrongSound,
  setSoundEnabled,
} from "@/lib/gamification/sound";
import { useI18n, type TranslationKey } from "@/lib/i18n/translations";
import { speakText as speakWithFallback, stopSpeech } from "@/lib/audio/tts";
import type {
  ExerciseItem,
  ExerciseType,
  PronunciationAnalysis,
  UserProfile,
} from "@/types/lingora";

export interface LessonCompletionSummary {
  earnedXp: number;
  comboBonusXp?: number;
  accuracyPct: number;
  streak: number;
  unlockedAchievements: string[];
  newlyCompletedMissions?: Array<{ key: string; title: string; xp_reward: number }>;
  completedLessonIds?: string[];
  speakingAvgScore?: number | null;
  quickQuizAccuracyPct?: number | null;
  user?: UserProfile;
}

interface ExerciseRunnerProps {
  lessonId: string;
  speechLocale: string;
  exercises: ExerciseItem[];
  onLessonCompleted: (summary: LessonCompletionSummary) => void;
}

interface CheckResult {
  isCorrect: boolean;
  similarity: number;
  pointsEarned: number;
  maxPoints: number;
  correctAnswer: string;
  hint?: string;
  explanation: string;
  pronunciation?: PronunciationAnalysis | null;
  heartLost?: boolean;
  heartsState?: HeartsState;
}

const MATCH_PAIR_STYLES = [
  { badge: "bg-brand-primary text-white", card: "border-brand-primary/50 bg-brand-primarySoft" },
  { badge: "bg-brand-mint text-white", card: "border-brand-mint/50 bg-brand-mintSoft" },
  { badge: "bg-brand-secondary text-white", card: "border-brand-secondary/50 bg-brand-secondarySoft" },
  { badge: "bg-brand-pink text-white", card: "border-brand-pink/50 bg-brand-pinkSoft" },
];

function getVisualConceptBadge(meaning: string) {
  const lower = meaning.toLowerCase();
  if (lower.includes("coffee") || lower.includes("café") || lower.includes("tea") || lower.includes("cup")) {
    return { Icon: Coffee, bg: "bg-brand-amberSoft text-[#D97706]" };
  }
  if (
    lower.includes("station") ||
    lower.includes("subway") ||
    lower.includes("train") ||
    lower.includes("bus") ||
    lower.includes("library") ||
    lower.includes("city")
  ) {
    return { Icon: TrainFront, bg: "bg-brand-primarySoft text-brand-primary" };
  }
  if (
    lower.includes("schedule") ||
    lower.includes("appointment") ||
    lower.includes("meeting") ||
    lower.includes("tomorrow") ||
    lower.includes("reschedule") ||
    lower.includes("plan")
  ) {
    return { Icon: Calendar, bg: "bg-brand-secondarySoft text-brand-secondary" };
  }
  if (
    lower.includes("hello") ||
    lower.includes("excuse me") ||
    lower.includes("nice to meet") ||
    lower.includes("please") ||
    lower.includes("clarify")
  ) {
    return { Icon: MessageCircleHeart, bg: "bg-brand-pinkSoft text-brand-pink" };
  }
  if (
    lower.includes("agree") ||
    lower.includes("collaborate") ||
    lower.includes("confirm") ||
    lower.includes("prepare") ||
    lower.includes("arrange")
  ) {
    return { Icon: Sparkles, bg: "bg-brand-mintSoft text-brand-mint" };
  }
  return { Icon: BookOpen, bg: "bg-brand-primarySoft text-brand-primary" };
}

function getExerciseBadgeMeta(type: ExerciseType): {
  variant: "blue" | "violet" | "mint" | "amber" | "pink";
  Icon: typeof Zap;
} {
  switch (type) {
    case "pronunciation":
      return { variant: "pink", Icon: Mic };
    case "sentence_ordering":
      return { variant: "violet", Icon: MoveHorizontal };
    case "word_matching":
      return { variant: "mint", Icon: Link2 };
    case "listening_comprehension":
      return { variant: "blue", Icon: Headphones };
    case "fill_blank":
      return { variant: "amber", Icon: PenTool };
    case "quick_quiz":
      return { variant: "amber", Icon: Zap };
    default:
      return { variant: "blue", Icon: BookOpen };
  }
}

export function ExerciseRunner({
  lessonId,
  speechLocale,
  exercises,
  onLessonCompleted,
}: ExerciseRunnerProps) {
  const { t } = useI18n();
  const { heartsState, applyServerHearts, openOutOfHeartsModal } = useHearts();
  const flatSteps = useMemo(
    () =>
      exercises.flatMap((ex) =>
        ex.questions.map((q) => ({
          exercise: ex,
          question: q,
        }))
      ),
    [exercises]
  );

  const [stepIdx, setStepIdx] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState("");
  const [textInput, setTextInput] = useState("");
  const [orderedTokenIndices, setOrderedTokenIndices] = useState<number[]>([]);
  const [matchingSelectedLeft, setMatchingSelectedLeft] = useState<string | null>(null);
  const [matchingPairs, setMatchingPairs] = useState<Record<string, string>>({});
  const [recording, setRecording] = useState(false);
  const [micLevels, setMicLevels] = useState<number[]>(Array(12).fill(18));
  const [isSpeakingAudio, setIsSpeakingAudio] = useState(false);
  const [spokenTranscript, setSpokenTranscript] = useState("");
  const [speechNotice, setSpeechNotice] = useState("");
  const [hintRevealed, setHintRevealed] = useState(false);
  const [transcriptPeek, setTranscriptPeek] = useState(false);
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<CheckResult | null>(null);
  const [attemptedStep, setAttemptedStep] = useState(false);
  const [totalScore, setTotalScore] = useState(0);
  const [maxPossibleScore, setMaxPossibleScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [xpPopKey, setXpPopKey] = useState(0);
  const [lastXpPop, setLastXpPop] = useState(0);
  const [burstActive, setBurstActive] = useState(false);
  const [soundOn, setSoundOn] = useState(true);

  const [speakingScores, setSpeakingScores] = useState<number[]>([]);
  const [quizCorrectCount, setQuizCorrectCount] = useState(0);
  const [quizTotalCount, setQuizTotalCount] = useState(0);

  const micStreamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    setSoundOn(isSoundEnabled());
    return () => {
      cleanupAudioMonitors();
      stopSpeech();
    };
  }, []);

  function cleanupAudioMonitors() {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((tr) => tr.stop());
      micStreamRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  }

  const current = flatSteps[stepIdx];

  const shuffledRightMatches = useMemo(() => {
    if (!current || current.exercise.exercise_type !== "word_matching") return [];
    const rights = current.question.answers
      .map((a) => a.match_pair || "")
      .filter(Boolean);
    return [...rights].sort((a, b) => a.localeCompare(b));
  }, [current]);

  const bankTokens = useMemo(() => {
    if (!current || current.exercise.exercise_type !== "sentence_ordering") return [];
    const tokens = current.question.answers.map((a) => a.label);
    const reversed = [...tokens].sort((a, b) => b.localeCompare(a));
    // Guarantee non-trivial order when tokens length > 1
    if (tokens.length > 1 && reversed.join(" ") === tokens.join(" ")) {
      return [...tokens.slice(1), tokens[0]];
    }
    return reversed;
  }, [current]);

  const leftOrderMap = useMemo(() => {
    const map: Record<string, number> = {};
    if (!current) return map;
    current.question.answers.forEach((a, i) => {
      map[a.label] = i;
    });
    return map;
  }, [current]);

  const fillBlankParts = useMemo(() => {
    if (!current || current.exercise.exercise_type !== "fill_blank") return null;
    if (!current.question.prompt.includes("___")) return null;
    return current.question.prompt.split("___");
  }, [current]);

  if (!current) {
    return (
      <div className="lingora-card p-6 text-sm text-brand-muted">
        {t("ex.noExercises")}
      </div>
    );
  }

  const { exercise, question } = current;
  const exType = exercise.exercise_type;
  const badgeMeta = getExerciseBadgeMeta(exType);
  const BadgeIcon = badgeMeta.Icon;

  function toggleSound() {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
    if (next) playTapSound();
  }

  function playAudio(text: string, rate = 0.95) {
    if (!text) return;
    void speakWithFallback(text, {
      lang: speechLocale || "en-US",
      rate,
      onStart: () => setIsSpeakingAudio(true),
      onEnd: () => setIsSpeakingAudio(false),
      onError: () => setIsSpeakingAudio(false),
    });
  }

  async function startMicVisualizer() {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 32;
      source.connect(analyser);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const update = () => {
        analyser.getByteFrequencyData(dataArray);
        const bars = Array.from({ length: 12 }, (_, idx) => {
          const val = dataArray[idx % dataArray.length] ?? 0;
          return Math.max(16, Math.min(100, Math.round((val / 255) * 100) + 16));
        });
        setMicLevels(bars);
        rafRef.current = requestAnimationFrame(update);
      };
      rafRef.current = requestAnimationFrame(update);
    } catch {
      // Ignore audio level failure when SpeechRecognition handles or permissions declined
    }
  }

  function stopSpeechRecognition() {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore stop error
    }
    setRecording(false);
    setMicLevels(Array(12).fill(18));
    cleanupAudioMonitors();
  }

  function startSpeechRecognition() {
    if (recording) {
      stopSpeechRecognition();
      return;
    }

    setSpeechNotice("");
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setSpeechNotice(
        t("ex.micUnavailable")
      );
      return;
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const recognition: any = new SpeechRec();
      recognitionRef.current = recognition;
      recognition.lang = speechLocale || "en-US";
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setRecording(true);
        startMicVisualizer();
      };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      recognition.onresult = (event: any) => {
        const transcript = Array.from(event.results || [])
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          .map((res: any) => res?.[0]?.transcript || "")
          .join(" ")
          .trim();
        if (transcript) {
          setSpokenTranscript(transcript);
          setTextInput(transcript);
        }
      };
      recognition.onerror = () => {
        setRecording(false);
        setMicLevels(Array(12).fill(18));
        cleanupAudioMonitors();
        setSpeechNotice(t("ex.micDenied"));
      };
      recognition.onend = () => {
        setRecording(false);
        setMicLevels(Array(12).fill(18));
        cleanupAudioMonitors();
      };
      recognition.start();
    } catch {
      setRecording(false);
      cleanupAudioMonitors();
      setSpeechNotice(t("ex.micInitError"));
    }
  }

  function resetStepInputs(keepAttempted = false) {
    stopSpeechRecognition();
    setSelectedChoice("");
    setTextInput("");
    setOrderedTokenIndices([]);
    setMatchingSelectedLeft(null);
    setMatchingPairs({});
    setSpokenTranscript("");
    setSpeechNotice("");
    setFeedback(null);
    setBurstActive(false);
    if (!keepAttempted) {
      setAttemptedStep(false);
      setHintRevealed(false);
      setTranscriptPeek(false);
    }
  }

  function buildResponsePayload(): unknown {
    if (exType === "word_matching") return matchingPairs;
    if (exType === "sentence_ordering") {
      return orderedTokenIndices.map((idx) => bankTokens[idx]);
    }
    if (exType === "translation" || exType === "pronunciation") return textInput;
    return selectedChoice;
  }

  function isInputReady(): boolean {
    if (exType === "word_matching") {
      return Object.keys(matchingPairs).length === question.answers.length;
    }
    if (exType === "sentence_ordering") {
      return orderedTokenIndices.length === bankTokens.length;
    }
    if (exType === "translation" || exType === "pronunciation") {
      return textInput.trim().length > 0;
    }
    return selectedChoice.length > 0;
  }

  async function handleCheck(overrideResponse?: unknown) {
    if (heartsState.hearts <= 0) {
      openOutOfHeartsModal();
      return;
    }
    stopSpeechRecognition();
    setChecking(true);
    try {
      const res = await fetch("/api/exercises/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({
          questionId: question.id,
          response: overrideResponse !== undefined ? overrideResponse : buildResponsePayload(),
        }),
      });
      const data = (await res.json()) as CheckResult & { code?: string; error?: string };
      if (res.status === 403 && data.code === "OUT_OF_HEARTS" && data.heartsState) {
        applyServerHearts(data.heartsState, { autoOpenModal: true });
        return;
      }
      if (res.ok) {
        if (data.heartsState) {
          applyServerHearts(data.heartsState, {
            heartLost: Boolean(data.heartLost),
            autoOpenModal: !data.isCorrect && data.heartsState.hearts <= 0,
          });
        }
        setFeedback(data);

        if (!attemptedStep) {
          setTotalScore((s) => s + data.pointsEarned);
          setMaxPossibleScore((m) => m + data.maxPoints);
          setAttemptedStep(true);

          if (exType === "pronunciation" && data.pronunciation) {
            setSpeakingScores((prev) => [...prev, data.pronunciation!.score]);
          }
          if (exType === "quick_quiz") {
            setQuizTotalCount((c) => c + 1);
            if (data.isCorrect) setQuizCorrectCount((c) => c + 1);
          }
        }

        if (data.isCorrect) {
          const nextCombo = !attemptedStep ? combo + 1 : Math.max(1, combo);
          if (!attemptedStep) {
            setCombo(nextCombo);
            setMaxCombo((m) => Math.max(m, nextCombo));
          }
          setLastXpPop(!attemptedStep ? data.pointsEarned : 0);
          setXpPopKey((k) => k + 1);
          setBurstActive(true);
          playCorrectSound(nextCombo);
        } else {
          if (!attemptedStep) {
            setCombo(0);
          }
          playWrongSound();
        }
      }
    } finally {
      setChecking(false);
    }
  }

  async function handleAdvance() {
    if (stepIdx + 1 < flatSteps.length) {
      setStepIdx((i) => i + 1);
      resetStepInputs(false);
      return;
    }

    setSaving(true);
    const comboBonusXp = maxCombo >= 2 ? Math.min(20, maxCombo * 5) : 0;
    try {
      const res = await fetch(`/api/lessons/${lessonId}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          score: totalScore,
          maxScore: Math.max(1, maxPossibleScore),
          exercisesCompleted: flatSteps.length,
          minutesSpent: Math.max(5, flatSteps.length * 2),
          comboBonusXp,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        playCompleteSound();
        const speakingAvg =
          speakingScores.length > 0
            ? Math.round(speakingScores.reduce((a, b) => a + b, 0) / speakingScores.length)
            : null;
        const quizAcc =
          quizTotalCount > 0 ? Math.round((quizCorrectCount / quizTotalCount) * 100) : null;
        onLessonCompleted({
          earnedXp: data.earnedXp,
          comboBonusXp: data.comboBonusXp ?? comboBonusXp,
          accuracyPct: data.accuracyPct,
          streak: data.streak,
          unlockedAchievements: data.unlockedAchievements || [],
          newlyCompletedMissions: data.newlyCompletedMissions || [],
          completedLessonIds: data.completedLessonIds || [],
          speakingAvgScore: speakingAvg,
          quickQuizAccuracyPct: quizAcc,
          user: data.user,
        });
      }
    } finally {
      setSaving(false);
    }
  }

  // Word ordering Drag-and-Drop helpers
  function moveBankTokenToSentence(bankIdx: number, insertPos?: number) {
    if (feedback) return;
    playTapSound();
    setOrderedTokenIndices((prev) => {
      if (prev.includes(bankIdx)) return prev;
      if (insertPos === undefined || insertPos >= prev.length) return [...prev, bankIdx];
      const next = [...prev];
      next.splice(insertPos, 0, bankIdx);
      return next;
    });
  }

  function reorderSentenceToken(fromPos: number, toPos: number) {
    if (feedback || fromPos === toPos) return;
    playTapSound();
    setOrderedTokenIndices((prev) => {
      const next = [...prev];
      const [item] = next.splice(fromPos, 1);
      next.splice(toPos, 0, item);
      return next;
    });
  }

  const isQuickQuiz = exType === "quick_quiz";

  return (
    <div className="lingora-card overflow-hidden">
      {/* Vibrant 5-Color Top Studio Accent */}
      <div className="grid grid-cols-5 h-1.5">
        <div className="bg-brand-primary" />
        <div className="bg-brand-secondary" />
        <div className="bg-brand-mint" />
        <div className="bg-brand-amber" />
        <div className="bg-brand-pink" />
      </div>

      {/* Top HUD & Segmented Step Bar */}
      <div className="border-b border-brand-border bg-brand-bg/50 px-5 sm:px-6 py-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            <Badge variant={badgeMeta.variant} className="gap-1.5 px-2.5 py-1 text-[11px] font-bold">
              <BadgeIcon className="h-3.5 w-3.5" />
              <span>{t(`ex.type.${exType}` as TranslationKey)}</span>
            </Badge>
            <h3 className="text-sm font-bold text-brand-text">{exercise.title}</h3>
          </div>

          <div className="flex items-center gap-2">
            {combo >= 2 && (
              <motion.span
                initial={{ scale: 0.75, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="inline-flex items-center gap-1 rounded-full bg-brand-amberSoft px-2.5 py-1 font-mono text-xs font-bold text-[#B45309] border border-brand-amber/30"
              >
                <Flame className="h-3.5 w-3.5 text-[#D97706]" />
                {combo}x {t("ex.combo")}
              </motion.span>
            )}

            <div className="relative inline-flex items-center gap-1 rounded-full bg-brand-primarySoft px-3 py-1 font-mono text-xs font-bold text-brand-primary">
              <Zap className="h-3.5 w-3.5" />
              <span>{totalScore} XP</span>
              <AnimatePresence>
                {xpPopKey > 0 && lastXpPop > 0 && (
                  <motion.span
                    key={xpPopKey}
                    initial={{ opacity: 1, y: 0, scale: 0.9 }}
                    animate={{ opacity: 0, y: -22, scale: 1.1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.9, ease: "easeOut" }}
                    className="pointer-events-none absolute -top-3 right-0 font-mono text-xs font-extrabold text-brand-mint"
                  >
                    +{lastXpPop}
                  </motion.span>
                )}
              </AnimatePresence>
            </div>

            <HeartsIndicator variant="full" showTimer={true} />
            <button
              type="button"
              onClick={toggleSound}
              title={soundOn ? t("ex.soundOn") : t("ex.soundOff")}
              aria-label={soundOn ? t("ex.soundOn") : t("ex.soundOff")}
              className="rounded-lg border border-brand-border bg-white p-1.5 text-brand-muted hover:text-brand-text transition-colors"
            >
              {soundOn ? <Volume2 className="h-4 w-4 text-brand-primary" /> : <VolumeX className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Segmented Step Tracker */}
        <div className="flex items-center gap-2">
          <div className="flex-1 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${flatSteps.length}, minmax(0, 1fr))` }}>
            {flatSteps.map((s, idx) => {
              const isDone = idx < stepIdx || (idx === stepIdx && feedback?.isCorrect);
              const isCurrent = idx === stepIdx;
              const isQuizStep = s.exercise.exercise_type === "quick_quiz";
              return (
                <div
                  key={s.question.id}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    isDone
                      ? "bg-brand-mint"
                      : isCurrent
                      ? isQuizStep
                        ? "bg-gradient-to-r from-brand-amber to-brand-pink"
                        : "bg-brand-primary"
                      : isQuizStep
                      ? "bg-brand-amber/35"
                      : "bg-brand-border"
                  }`}
                />
              );
            })}
          </div>
          <span className="font-mono text-xs font-semibold text-brand-muted shrink-0">
            {t("ex.step")} {stepIdx + 1}/{flatSteps.length}
          </span>
        </div>
      </div>

      {/* Main Interactive Body */}
      <div className="p-5 sm:p-6 space-y-5">
        {isQuickQuiz && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-brand-amber/40 bg-gradient-to-r from-brand-amberSoft via-brand-pinkSoft/60 to-brand-secondarySoft/60 px-4 py-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#B45309]">
              <Zap className="h-4 w-4 text-brand-pink" />
              <span>{t("ex.quickQuizBanner")}</span>
            </div>
            <span className="font-mono text-[11px] font-bold text-brand-secondary">+{question.points} XP</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium text-brand-muted">{exercise.instructions}</p>
          {question.hint && !feedback && (
            <button
              type="button"
              onClick={() => {
                playTapSound();
                setHintRevealed((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-brand-amber/40 bg-brand-amberSoft/70 px-2.5 py-1 text-xs font-semibold text-[#B45309] hover:bg-brand-amberSoft transition-colors"
            >
              <Lightbulb className="h-3.5 w-3.5" />
              <span>{hintRevealed ? t("ex.hideHint") : t("ex.needHint")}</span>
            </button>
          )}
        </div>

        {/* Toggleable Hint Before Answer */}
        <AnimatePresence>
          {hintRevealed && question.hint && !feedback && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="rounded-xl border border-brand-amber/40 bg-brand-amberSoft/55 px-4 py-3 text-xs text-[#92400E] flex items-center gap-2"
            >
              <Lightbulb className="h-4 w-4 shrink-0 text-[#D97706]" />
              <span>
                <strong className="font-semibold">{t("ex.hint")}:</strong> {question.hint}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Passage for Reading Comprehension */}
        {question.passage_text && (
          <div className="rounded-xl border border-brand-border bg-brand-bg/70 p-4 text-sm leading-relaxed text-brand-text">
            {question.passage_text}
          </div>
        )}

        {/* Audio Studio Card (for Listening / Speaking / Quick Quiz / Sentences with Audio) */}
        {question.audio_text && (
          <div className="rounded-xl border border-brand-border bg-brand-bg/50 p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => playAudio(question.audio_text, 0.95)}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-primary px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95 transition"
              >
                <Volume2 className="h-4 w-4" />
                <span>{t("ex.playAudio")}</span>
              </button>
              <button
                type="button"
                onClick={() => playAudio(question.audio_text, 0.7)}
                className="lingora-btn-secondary py-2 px-3 text-xs"
              >
                <span>{t("ex.slowAudio")}</span>
              </button>
              {isSpeakingAudio && (
                <div className="flex items-end gap-0.5 h-5 px-2" aria-label="Playing audio">
                  {[45, 85, 65, 95, 55].map((h, idx) => (
                    <motion.span
                      key={idx}
                      animate={{ height: ["35%", `${h}%`, "35%"] }}
                      transition={{ duration: 0.5, repeat: Infinity, delay: idx * 0.08 }}
                      className="w-1 rounded-full bg-brand-primary"
                    />
                  ))}
                </div>
              )}
            </div>

            {exType === "listening_comprehension" && (
              <button
                type="button"
                onClick={() => setTranscriptPeek((v) => !v)}
                className="text-xs font-semibold text-brand-primary hover:underline"
              >
                {transcriptPeek ? t("ex.hideTranscript") : t("ex.showTranscript")}
              </button>
            )}
          </div>
        )}

        {exType === "listening_comprehension" && transcriptPeek && question.audio_text && (
          <div className="rounded-xl border border-brand-primary/25 bg-brand-primarySoft/60 px-4 py-2.5 text-sm font-medium text-brand-text">
            “{question.audio_text}”
          </div>
        )}

        {/* Question Prompt (For fill_blank with ___, render interactive inline slot below instead of raw ___) */}
        {!(exType === "fill_blank" && fillBlankParts) && (
          <div className="text-base sm:text-lg font-bold text-brand-text leading-snug">
            {question.prompt}
          </div>
        )}

        {/* MODE: FILL IN THE BLANK (Interactive inline drop slot + word chips) */}
        {exType === "fill_blank" && (
          <div className="space-y-4">
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const dropped = e.dataTransfer.getData("text/lingora-blank");
                if (dropped && !feedback) {
                  playTapSound();
                  setSelectedChoice(dropped);
                }
              }}
              className="rounded-2xl border border-brand-border bg-brand-bg/60 p-5 text-base sm:text-lg font-semibold leading-relaxed text-brand-text"
            >
              {fillBlankParts ? (
                <span>
                  {fillBlankParts[0]}
                  <button
                    type="button"
                    disabled={Boolean(feedback) || !selectedChoice}
                    onClick={() => {
                      if (!feedback && selectedChoice) {
                        playTapSound();
                        setSelectedChoice("");
                      }
                    }}
                    className={`mx-1.5 inline-flex min-w-[92px] items-center justify-center rounded-xl border-2 px-3 py-1 text-sm font-bold align-baseline transition-all ${
                      selectedChoice
                        ? "border-brand-primary bg-brand-primarySoft text-brand-primary"
                        : "border-dashed border-brand-primary/50 bg-white text-brand-muted"
                    }`}
                  >
                    {selectedChoice || "______"}
                  </button>
                  {fillBlankParts.slice(1).join("___")}
                </span>
              ) : (
                question.prompt
              )}
            </div>

            <p className="text-xs text-brand-muted">{t("ex.fillSlotHint")}</p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {question.answers.map((ans) => {
                const selected = selectedChoice === ans.value;
                return (
                  <button
                    key={ans.id}
                    type="button"
                    draggable={!feedback}
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/lingora-blank", ans.value);
                    }}
                    disabled={Boolean(feedback)}
                    onClick={() => {
                      playTapSound();
                      setSelectedChoice(ans.value);
                    }}
                    className={`rounded-xl border-2 px-4 py-3 text-center text-sm font-bold transition-all ${
                      selected
                        ? "border-brand-primary bg-brand-primary text-white shadow-sm"
                        : "border-brand-border bg-white text-brand-text hover:border-brand-primary/50 hover:bg-brand-bg"
                    }`}
                  >
                    {ans.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* MODE: MULTIPLE CHOICE / LISTENING / TRUE-FALSE / READING / QUICK QUIZ */}
        {(exType === "multiple_choice" ||
          exType === "listening_comprehension" ||
          exType === "true_false" ||
          exType === "reading_comprehension" ||
          exType === "quick_quiz") && (
          <div className="grid gap-2.5">
            {question.answers.map((ans, idx) => {
              const selected = selectedChoice === ans.value;
              const letters = ["A", "B", "C", "D"];
              return (
                <motion.button
                  key={ans.id}
                  type="button"
                  whileTap={!feedback ? { scale: 0.99 } : undefined}
                  disabled={Boolean(feedback)}
                  onClick={() => {
                    playTapSound();
                    setSelectedChoice(ans.value);
                  }}
                  className={`flex items-center gap-3 w-full rounded-xl border-2 p-3.5 sm:p-4 text-left text-sm font-semibold transition-all ${
                    selected
                      ? isQuickQuiz
                        ? "border-brand-secondary bg-brand-secondarySoft/70 text-brand-text shadow-sm"
                        : "border-brand-primary bg-brand-primarySoft/70 text-brand-text shadow-sm"
                      : "border-brand-border bg-white text-brand-text hover:border-brand-primary/40 hover:bg-brand-bg/60"
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                      selected
                        ? isQuickQuiz
                          ? "bg-brand-secondary text-white"
                          : "bg-brand-primary text-white"
                        : "bg-brand-bg text-brand-muted"
                    }`}
                  >
                    {letters[idx] ?? idx + 1}
                  </span>
                  <span className="flex-1">{ans.label}</span>
                </motion.button>
              );
            })}
          </div>
        )}

        {/* MODE: VOCABULARY & VISUAL CONCEPT MATCHING */}
        {exType === "word_matching" && (
          <div className="space-y-4">
            <p className="text-xs text-brand-muted">{t("ex.pairHint")}</p>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-brand-muted">
                  {t("ex.expressions")}
                </div>
                {question.answers.map((ans, idx) => {
                  const paired = matchingPairs[ans.label];
                  const active = matchingSelectedLeft === ans.label;
                  const style = MATCH_PAIR_STYLES[idx % MATCH_PAIR_STYLES.length];
                  return (
                    <div
                      key={ans.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        if (feedback) return;
                        playTapSound();
                        if (paired) {
                          setMatchingPairs((prev) => {
                            const copy = { ...prev };
                            delete copy[ans.label];
                            return copy;
                          });
                        }
                        setMatchingSelectedLeft(ans.label);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          if (!feedback) setMatchingSelectedLeft(ans.label);
                        }
                      }}
                      className={`w-full rounded-xl border-2 p-3 text-left text-sm transition-all cursor-pointer flex items-center justify-between gap-2 ${
                        active
                          ? "border-brand-primary bg-brand-primarySoft font-semibold shadow-sm"
                          : paired
                          ? style.card
                          : "border-brand-border bg-white hover:border-brand-primary/40"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold ${
                            paired || active ? style.badge : "bg-brand-bg text-brand-muted"
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="font-semibold text-brand-text break-words">{ans.label}</div>
                          {paired && (
                            <div className="mt-0.5 text-xs font-semibold text-brand-mint break-words">
                              → {paired}
                            </div>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          playAudio(ans.label, 0.92);
                        }}
                        aria-label={`Listen to ${ans.label}`}
                        className="rounded-lg border border-brand-border bg-white p-1.5 text-brand-primary hover:bg-brand-bg shrink-0"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-brand-muted">
                  {t("ex.visualMeanings")}
                </div>
                {shuffledRightMatches.map((rightText) => {
                  const pairedEntry = Object.entries(matchingPairs).find(([, val]) => val === rightText);
                  const pairedLeftLabel = pairedEntry?.[0];
                  const pairIdx =
                    pairedLeftLabel !== undefined ? leftOrderMap[pairedLeftLabel] ?? 0 : -1;
                  const style =
                    pairIdx >= 0 ? MATCH_PAIR_STYLES[pairIdx % MATCH_PAIR_STYLES.length] : null;
                  const concept = getVisualConceptBadge(rightText);
                  const ConceptIcon = concept.Icon;

                  return (
                    <button
                      key={rightText}
                      type="button"
                      disabled={Boolean(feedback) || (!matchingSelectedLeft && !pairedLeftLabel)}
                      onClick={() => {
                        if (feedback) return;
                        playTapSound();
                        if (pairedLeftLabel && !matchingSelectedLeft) {
                          setMatchingPairs((prev) => {
                            const copy = { ...prev };
                            delete copy[pairedLeftLabel];
                            return copy;
                          });
                          return;
                        }
                        if (!matchingSelectedLeft) return;
                        setMatchingPairs((prev) => {
                          const next = { ...prev };
                          for (const [k, v] of Object.entries(next)) {
                            if (v === rightText) delete next[k];
                          }
                          next[matchingSelectedLeft] = rightText;
                          return next;
                        });
                        setMatchingSelectedLeft(null);
                      }}
                      className={`w-full rounded-xl border-2 p-3 text-left text-sm transition-all flex items-center justify-between gap-2.5 ${
                        style
                          ? style.card
                          : matchingSelectedLeft
                          ? "border-brand-primary/40 bg-white hover:border-brand-primary cursor-pointer"
                          : "border-brand-border bg-white/80 text-brand-text"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${concept.bg}`}
                        >
                          <ConceptIcon className="h-4 w-4" />
                        </span>
                        <span className="font-medium text-brand-text break-words">{rightText}</span>
                      </div>
                      {style && pairIdx >= 0 && (
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold ${style.badge}`}
                        >
                          {pairIdx + 1}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {!feedback && Object.keys(matchingPairs).length > 0 && (
              <button
                type="button"
                onClick={() => {
                  playTapSound();
                  setMatchingPairs({});
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-muted hover:text-brand-text"
              >
                <RotateCcw className="h-3.5 w-3.5" /> {t("ex.resetPairs")}
              </button>
            )}
          </div>
        )}

        {/* MODE: WORD ORDERING (True HTML5 Drag-and-Drop + Tap to Place/Reorder) */}
        {exType === "sentence_ordering" && (
          <div className="space-y-4">
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (feedback) return;
                const fromBank = e.dataTransfer.getData("text/lingora-bank-idx");
                const fromSentence = e.dataTransfer.getData("text/lingora-sentence-pos");
                if (fromBank !== "") {
                  moveBankTokenToSentence(Number(fromBank));
                } else if (fromSentence !== "") {
                  reorderSentenceToken(Number(fromSentence), orderedTokenIndices.length - 1);
                }
              }}
              className={`min-h-[68px] rounded-2xl border-2 border-dashed p-3.5 flex flex-wrap gap-2 items-center transition-colors ${
                orderedTokenIndices.length > 0
                  ? "border-brand-primary/45 bg-brand-primarySoft/40"
                  : "border-brand-border bg-brand-bg/60"
              }`}
            >
              {orderedTokenIndices.length === 0 ? (
                <span className="text-xs font-medium text-brand-muted">{t("ex.dragDropHint")}</span>
              ) : (
                orderedTokenIndices.map((bankIdx, posIdx) => (
                  <motion.button
                    layout
                    key={`placed-${bankIdx}`}
                    type="button"
                    draggable={!feedback}
                    onDragStart={(e) => {
                      const de = e as unknown as DragEvent;
                      de.dataTransfer?.setData("text/lingora-sentence-pos", String(posIdx));
                    }}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (feedback) return;
                      const fromBank = e.dataTransfer.getData("text/lingora-bank-idx");
                      const fromSentence = e.dataTransfer.getData("text/lingora-sentence-pos");
                      if (fromBank !== "") {
                        moveBankTokenToSentence(Number(fromBank), posIdx);
                      } else if (fromSentence !== "") {
                        reorderSentenceToken(Number(fromSentence), posIdx);
                      }
                    }}
                    disabled={Boolean(feedback)}
                    onClick={() => {
                      playTapSound();
                      setOrderedTokenIndices((prev) => prev.filter((_, i) => i !== posIdx));
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border-2 border-brand-primary bg-white px-3 py-1.5 text-sm font-bold text-brand-primary shadow-sm cursor-grab active:cursor-grabbing"
                  >
                    <span className="text-[10px] font-mono text-brand-muted">{posIdx + 1}.</span>
                    <span>{bankTokens[bankIdx]}</span>
                  </motion.button>
                ))
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {bankTokens.map((tok, bankIdx) => {
                const used = orderedTokenIndices.includes(bankIdx);
                return (
                  <button
                    key={`bank-${tok}-${bankIdx}`}
                    type="button"
                    draggable={!used && !feedback}
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/lingora-bank-idx", String(bankIdx));
                    }}
                    disabled={used || Boolean(feedback)}
                    onClick={() => moveBankTokenToSentence(bankIdx)}
                    className={`rounded-xl border-2 px-3.5 py-2 text-sm font-semibold transition-all ${
                      used
                        ? "border-dashed border-brand-border bg-brand-bg text-transparent select-none opacity-45"
                        : "border-brand-border bg-white text-brand-text hover:border-brand-primary hover:bg-brand-primarySoft/30 cursor-grab active:cursor-grabbing shadow-sm"
                    }`}
                  >
                    {tok}
                  </button>
                );
              })}
            </div>

            {!feedback && orderedTokenIndices.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  playTapSound();
                  setOrderedTokenIndices([]);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-muted hover:text-brand-text"
              >
                <RotateCcw className="h-3.5 w-3.5" /> {t("ex.clearOrder")}
              </button>
            )}
          </div>
        )}

        {/* MODE: TRANSLATION / WRITING */}
        {exType === "translation" && (
          <div>
            <textarea
              rows={3}
              disabled={Boolean(feedback)}
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder={t("ex.typePlaceholder")}
              className="lingora-input"
            />
          </div>
        )}

        {/* MODE: SPEAKING PRACTICE WITH LIVE MIC EQUALIZER & AI EVALUATION */}
        {exType === "pronunciation" && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-brand-border bg-brand-bg/50 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={Boolean(feedback)}
                  onClick={startSpeechRecognition}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all shadow-sm ${
                    recording
                      ? "bg-brand-danger text-white animate-pulse"
                      : "bg-gradient-to-r from-brand-pink to-brand-secondary text-white hover:opacity-95"
                  }`}
                >
                  {recording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  <span>{recording ? t("ex.stopRecording") : t("ex.recordSpeech")}</span>
                </button>

                {!feedback && (
                  <button
                    type="button"
                    disabled={checking}
                    onClick={() => handleCheck("__manual_spoken_verified__")}
                    className="text-xs font-semibold text-brand-primary hover:underline"
                  >
                    {t("ex.confirmSpoken")}
                  </button>
                )}
              </div>

              {/* Live Microphone Equalizer */}
              <div className="flex items-center gap-3 rounded-xl bg-white border border-brand-border px-3.5 py-2.5">
                <div className="flex items-end gap-1 h-7">
                  {micLevels.map((lvl, idx) => (
                    <span
                      key={idx}
                      style={{ height: `${lvl}%` }}
                      className={`w-1.5 rounded-full transition-all duration-75 ${
                        recording ? "bg-brand-pink" : "bg-brand-border"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-xs text-brand-muted">
                  {recording
                    ? t("ex.listeningMic")
                    : spokenTranscript
                    ? spokenTranscript
                    : speechNotice || question.hint}
                </span>
              </div>

              <input
                type="text"
                disabled={Boolean(feedback)}
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder={t("ex.typeSpokenPlaceholder")}
                className="lingora-input"
              />
            </div>

            {/* AI Pronunciation Score & Word-by-Word Heatmap Breakdown */}
            {feedback?.pronunciation && (
              <div className="rounded-2xl border border-brand-border bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-brand-muted">
                    {t("ex.aiScore")}
                  </span>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        feedback.pronunciation.tier === "native"
                          ? "mint"
                          : feedback.pronunciation.tier === "good"
                          ? "blue"
                          : "amber"
                      }
                    >
                      {feedback.pronunciation.tier === "native"
                        ? t("ex.tierNative")
                        : feedback.pronunciation.tier === "good"
                        ? t("ex.tierGood")
                        : t("ex.tierPractice")}
                    </Badge>
                    <span className="font-mono text-lg font-extrabold text-brand-text">
                      {feedback.pronunciation.score}%
                    </span>
                  </div>
                </div>

                <div className="h-2.5 w-full rounded-full bg-brand-bg overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      feedback.pronunciation.score >= 85
                        ? "bg-brand-mint"
                        : feedback.pronunciation.score >= 60
                        ? "bg-brand-primary"
                        : "bg-brand-amber"
                    }`}
                    style={{ width: `${feedback.pronunciation.score}%` }}
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {feedback.pronunciation.matchedTokens.map((tok, i) => (
                    <span
                      key={`${tok.token}-${i}`}
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold border ${
                        tok.status === "exact"
                          ? "border-brand-mint/40 bg-brand-mintSoft text-brand-mint"
                          : tok.status === "close"
                          ? "border-brand-amber/45 bg-brand-amberSoft text-[#B45309]"
                          : "border-brand-danger/35 bg-brand-danger/10 text-brand-danger"
                      }`}
                    >
                      {tok.token}
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-brand-muted">
                  <span>{feedback.pronunciation.tip}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-brand-mint font-semibold">● {t("ex.tokenLegendExact")}</span>
                    <span className="text-[#B45309] font-semibold">● {t("ex.tokenLegendClose")}</span>
                    <span className="text-brand-danger font-semibold">● {t("ex.tokenLegendMissed")}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Immediate Feedback Panel with Celebration Burst & Wrong-Answer Hint */}
        <AnimatePresence>
          {feedback && (
            <motion.div
              key={feedback.isCorrect ? "fb-correct" : "fb-wrong"}
              initial={feedback.isCorrect ? { opacity: 0, scale: 0.96 } : { opacity: 0, x: -6 }}
              animate={feedback.isCorrect ? { opacity: 1, scale: 1 } : { opacity: 1, x: [0, -5, 5, -3, 0] }}
              transition={{ duration: 0.3 }}
              className={`relative rounded-2xl border-2 p-4 space-y-2 ${
                feedback.isCorrect
                  ? "border-brand-mint/45 bg-brand-mintSoft/70"
                  : "border-brand-amber/50 bg-brand-amberSoft/60"
              }`}
            >
              <div className="relative flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold">
                  {feedback.isCorrect ? (
                    <>
                      <CheckCircle2 className="h-5 w-5 text-brand-mint" />
                      <span className="text-brand-mint">
                        {t("ex.correct")} (+{feedback.pointsEarned} XP)
                      </span>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-5 w-5 text-brand-danger" />
                      <span className="text-brand-danger">{t("ex.reviewNeeded")}</span>
                    </>
                  )}
                </div>
                <div className="flex items-center justify-center">
                  <CelebrationBurst active={burstActive && feedback.isCorrect} />
                </div>
              </div>

              {!feedback.isCorrect && (
                <div className="space-y-1.5 pt-1 text-xs">
                  {(feedback.hint || question.hint) && (
                    <div className="rounded-lg bg-white/80 border border-brand-amber/30 px-3 py-2 text-[#92400E]">
                      <strong>{t("ex.hint")}:</strong> {feedback.hint || question.hint}
                    </div>
                  )}
                  {feedback.correctAnswer && (
                    <p className="font-semibold text-brand-text">
                      {t("ex.expectedAnswer")}:{" "}
                      <span className="text-brand-primary">{feedback.correctAnswer}</span>
                    </p>
                  )}
                </div>
              )}

              <p className="text-xs text-brand-text/90 leading-relaxed">
                <strong className="font-semibold">{t("ex.explanation")}:</strong> {feedback.explanation}
              </p>

              {!feedback.isCorrect && (
                <button
                  type="button"
                  onClick={() => {
                    if (heartsState.hearts <= 0) {
                      openOutOfHeartsModal();
                      return;
                    }
                    resetStepInputs(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-brand-border bg-white px-3 py-1.5 text-xs font-bold text-brand-primary hover:bg-brand-bg transition-colors"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{heartsState.hearts <= 0 ? "รอรับหัวใจคืน" : t("ex.tryAgain")}</span>
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Footer Actions */}
        <div className="flex items-center justify-between border-t border-brand-border pt-4">
          <div className="font-mono text-xs text-brand-muted">
            {t("ex.score")}: <span className="font-bold text-brand-text">{totalScore}</span> XP
          </div>

          {!feedback ? (
            <button
              type="button"
              disabled={!isInputReady() || checking}
              onClick={() => {
                if (heartsState.hearts <= 0) {
                  openOutOfHeartsModal();
                  return;
                }
                void handleCheck();
              }}
              className="lingora-btn-primary"
            >
              {checking && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {heartsState.hearts <= 0 ? "❤️ หัวใจหมดแล้ว" : t("ex.checkAnswer")}
              </span>
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={handleAdvance}
              className="lingora-btn-primary"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {stepIdx + 1 < flatSteps.length ? t("ex.nextExercise") : t("ex.completeLesson")}
              </span>
              {!saving && <ArrowRight className="h-4 w-4" />}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
