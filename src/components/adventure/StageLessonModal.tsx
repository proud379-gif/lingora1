"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Cloud,
  Crown,
  Gamepad2,
  Lightbulb,
  Loader2,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from "lucide-react";
import { CelebrationBurst } from "@/components/ui/magic";
import { HeartsIndicator } from "@/components/gamification/HeartsIndicator";
import { useHearts } from "@/components/gamification/HeartsProvider";
import type { AdventureLanguageTrack, AdventureStage, AdventureVocabItem } from "@/lib/adventure/paths";
import {
  isSoundEnabled,
  playCompleteSound,
  playCorrectSound,
  playTapSound,
  playWrongSound,
  setSoundEnabled,
} from "@/lib/gamification/sound";
import { useI18n } from "@/lib/i18n/translations";
import { speakText as speakWithFallback, stopSpeech } from "@/lib/audio/tts";

type GameRound =
  | {
      kind: "listen_choose";
      titleTh: string;
      titleEn: string;
      target: AdventureVocabItem;
      options: AdventureVocabItem[];
    }
  | {
      kind: "meaning_choose";
      titleTh: string;
      titleEn: string;
      target: AdventureVocabItem;
      options: AdventureVocabItem[];
    }
  | {
      kind: "vocab_match";
      titleTh: string;
      titleEn: string;
      items: AdventureVocabItem[];
      shuffledRight: AdventureVocabItem[];
    }
  | {
      kind: "word_order";
      titleTh: string;
      titleEn: string;
      target: AdventureVocabItem;
      bankTokens: string[];
    };

interface StageLessonModalProps {
  track: AdventureLanguageTrack;
  stage: AdventureStage;
  stageIndex: number;
  alreadyCompleted: boolean;
  onClose: () => void;
  onStageCompleted: (result: {
    stageId: string;
    stageIndex: number;
    xpEarned: number;
    accuracyPct: number;
  }) => Promise<{ firebaseSynced?: boolean }>;
}

const MATCH_STYLES = [
  "border-[#1CB0F6] bg-[#E8F7FF] text-[#0C6E9E]",
  "border-[#58CC02] bg-[#EEFCE3] text-[#3A8400]",
  "border-[#EC4899] bg-[#FDF0F6] text-[#B8256B]",
];

function deterministicShuffle<T>(arr: T[], seedOffset = 0): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = (i * 7 + seedOffset + 3) % (i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function buildOptionsIncluding(
  list: AdventureVocabItem[],
  target: AdventureVocabItem,
  seed: number
): AdventureVocabItem[] {
  const distractors = list.filter((item) => item.id !== target.id).slice(0, 3);
  return deterministicShuffle([target, ...distractors], seed);
}

export function StageLessonModal({
  track,
  stage,
  stageIndex,
  alreadyCompleted,
  onClose,
  onStageCompleted,
}: StageLessonModalProps) {
  const { t } = useI18n();
  const { heartsState, consumeHeart, openOutOfHeartsModal } = useHearts();
  const [phase, setPhase] = useState<"study" | "game" | "victory">("study");
  const [vocabIdx, setVocabIdx] = useState(0);
  const [seenVocabIds, setSeenVocabIds] = useState<string[]>(() =>
    stage.vocab[0] ? [stage.vocab[0].id] : []
  );
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [soundOn, setSoundOn] = useState(true);

  // Mini-game states
  const [roundIdx, setRoundIdx] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState("");
  const [matchSelectedLeftId, setMatchSelectedLeftId] = useState<string | null>(null);
  const [matchPairs, setMatchPairs] = useState<Record<string, string>>({});
  const [orderedTokens, setOrderedTokens] = useState<number[]>([]);
  const [roundFeedback, setRoundFeedback] = useState<{
    correct: boolean;
    hint: string;
    explanation: string;
  } | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [savingVictory, setSavingVictory] = useState(false);
  const [finalAccuracy, setFinalAccuracy] = useState(100);
  const [firebaseSynced, setFirebaseSynced] = useState(false);

  useEffect(() => {
    setSoundOn(isSoundEnabled());
    return () => {
      stopSpeech();
    };
  }, []);

  const gameRounds: GameRound[] = useMemo(() => {
    const list = stage.vocab;
    if (list.length === 0) return [];
    const pick1 = list[0];
    const pick2 = list[Math.min(1, list.length - 1)];
    const orderTarget =
      list.find((v, idx) => idx >= Math.min(2, list.length - 1) && v.tokens.length >= 2) ||
      list.find((v) => v.tokens.length >= 2) ||
      list[0];
    const reversedTokens =
      orderTarget.tokens.length > 1
        ? [...orderTarget.tokens.slice(1), orderTarget.tokens[0]]
        : [...orderTarget.tokens];

    const rounds: GameRound[] = [
      {
        kind: "listen_choose",
        titleTh: "ฟังเสียงแล้วเลือกความหมายที่ถูกต้อง",
        titleEn: "Listen carefully & pick the meaning",
        target: pick1,
        options: buildOptionsIncluding(list, pick1, 1),
      },
    ];

    if (list.length >= 2) {
      const matchSubset = list.slice(0, Math.min(3, list.length));
      rounds.push({
        kind: "vocab_match",
        titleTh: "จับคู่คำศัพท์กับความหมาย",
        titleEn: "Match each expression to its meaning",
        items: matchSubset,
        shuffledRight: deterministicShuffle(matchSubset, 2),
      });

      rounds.push({
        kind: "meaning_choose",
        titleTh: "ทายคำศัพท์จากความหมายและคำอ่าน",
        titleEn: "Choose the matching phrase",
        target: pick2,
        options: buildOptionsIncluding(list, pick2, 3),
      });
    }

    if (list.length >= 5) {
      const pick5 = list[4];
      rounds.push({
        kind: "listen_choose",
        titleTh: "ฟังเสียงรอบพิเศษจากคำศัพท์ใหม่",
        titleEn: "Bonus audio challenge from this stage",
        target: pick5,
        options: buildOptionsIncluding(list, pick5, 5),
      });
    }

    if (orderTarget.tokens.length >= 2) {
      rounds.push({
        kind: "word_order",
        titleTh: "เรียงคำให้เป็นประโยคที่สมบูรณ์",
        titleEn: "Arrange the words into a sentence",
        target: orderTarget,
        bankTokens: reversedTokens,
      });
    }

    return rounds;
  }, [stage.vocab]);

  const activeVocab = stage.vocab[vocabIdx];
  const activeRound = gameRounds[roundIdx];

  function speakText(text: string, rate = 0.95) {
    if (!text) return;
    void speakWithFallback(text, {
      lang: track.speechLocale,
      rate,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  }

  function goToVocabIndex(nextIdx: number) {
    const clamped = Math.max(0, Math.min(stage.vocab.length - 1, nextIdx));
    playTapSound();
    setVocabIdx(clamped);
    const nextItem = stage.vocab[clamped];
    if (nextItem) {
      setSeenVocabIds((prev) => (prev.includes(nextItem.id) ? prev : [...prev, nextItem.id]));
    }
  }

  function startMiniGame() {
    if (heartsState.hearts <= 0) {
      openOutOfHeartsModal();
      return;
    }
    playTapSound();
    setPhase("game");
    setRoundIdx(0);
    setSelectedOptionId("");
    setMatchSelectedLeftId(null);
    setMatchPairs({});
    setOrderedTokens([]);
    setRoundFeedback(null);
    setCorrectCount(0);
  }

  function isRoundReady(): boolean {
    if (!activeRound) return false;
    if (activeRound.kind === "listen_choose" || activeRound.kind === "meaning_choose") {
      return selectedOptionId.length > 0;
    }
    if (activeRound.kind === "vocab_match") {
      return Object.keys(matchPairs).length === activeRound.items.length;
    }
    return orderedTokens.length === activeRound.bankTokens.length;
  }

  async function handleCheckRound() {
    if (!activeRound || roundFeedback) return;
    if (heartsState.hearts <= 0) {
      openOutOfHeartsModal();
      return;
    }
    let isRight = false;
    let hint = "";
    let explanation = "";

    if (activeRound.kind === "listen_choose" || activeRound.kind === "meaning_choose") {
      isRight = selectedOptionId === activeRound.target.id;
      hint = `คำอ่าน: ${activeRound.target.phonetic}`;
      explanation = `${activeRound.target.term} = ${activeRound.target.meaningTh} (${activeRound.target.meaningEn})`;
    } else if (activeRound.kind === "vocab_match") {
      isRight = activeRound.items.every((item) => matchPairs[item.id] === item.id);
      hint = "สังเกตอีโมจิและลองกดปุ่มลำโพงข้างคำศัพท์เพื่อฟังเสียงประกอบ";
      explanation = activeRound.items
        .map((it) => `${it.term} → ${it.meaningTh}`)
        .join(" · ");
    } else if (activeRound.kind === "word_order") {
      const built = orderedTokens.map((i) => activeRound.bankTokens[i]).join(" ");
      const targetStr = activeRound.target.tokens.join(" ");
      isRight = built === targetStr;
      hint = `คำใบ้ความหมาย: "${activeRound.target.meaningTh}" — เริ่มที่ "${activeRound.target.tokens[0]}"`;
      explanation = `ประโยคที่ถูกต้อง: "${activeRound.target.tokens.join(" ")}" (${activeRound.target.exampleTh})`;
    }

    if (isRight) {
      setCorrectCount((c) => c + 1);
      playCorrectSound(correctCount + 1);
    } else {
      playWrongSound();
      void consumeHeart();
    }

    setRoundFeedback({ correct: isRight, hint, explanation });
  }

  async function handleNextRound() {
    if (roundIdx + 1 < gameRounds.length) {
      playTapSound();
      setRoundIdx((i) => i + 1);
      setSelectedOptionId("");
      setMatchSelectedLeftId(null);
      setMatchPairs({});
      setOrderedTokens([]);
      setRoundFeedback(null);
      return;
    }

    const totalRounds = Math.max(1, gameRounds.length);
    const accuracyPct = Math.round((correctCount / totalRounds) * 100);
    setFinalAccuracy(accuracyPct);
    setSavingVictory(true);
    try {
      const res = await onStageCompleted({
        stageId: stage.id,
        stageIndex,
        xpEarned: stage.xpReward,
        accuracyPct,
      });
      setFirebaseSynced(Boolean(res?.firebaseSynced));
      playCompleteSound();
      setPhase("victory");
    } finally {
      setSavingVictory(false);
    }
  }

  function handleRetryMatchOrOrder() {
    if (heartsState.hearts <= 0) {
      openOutOfHeartsModal();
      return;
    }
    playTapSound();
    setSelectedOptionId("");
    setMatchSelectedLeftId(null);
    setMatchPairs({});
    setOrderedTokens([]);
    setRoundFeedback(null);
  }

  const allVocabSeen = seenVocabIds.length >= stage.vocab.length;
  const progressPct =
    phase === "study"
      ? Math.round(((vocabIdx + 1) / Math.max(1, stage.vocab.length)) * 100)
      : phase === "game"
      ? Math.round(((roundIdx + 1) / Math.max(1, gameRounds.length)) * 100)
      : 100;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-brand-text/45 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={stage.titleTh}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        className="w-full max-w-2xl rounded-3xl border-2 border-brand-border bg-[#FAF9F6] shadow-2xl overflow-hidden my-auto"
      >
        {/* Top Vibrant Progress Bar Header */}
        <div className="bg-white border-b-2 border-brand-border px-5 py-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-2xl shrink-0">{track.flag}</span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center rounded-full bg-brand-amberSoft px-2.5 py-0.5 text-[11px] font-bold text-[#9A6B00]">
                    {phase === "study"
                      ? t("adventure.step1Pill")
                      : phase === "game"
                      ? t("adventure.step2Pill")
                      : t("adventure.victoryPill")}
                  </span>
                </div>
                <h2 className="text-sm sm:text-base font-extrabold text-brand-text truncate mt-0.5">
                  {stage.emoji} ด่านที่ {stage.stageNumber}: {stage.titleTh}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <HeartsIndicator variant="compact" showTimer={true} />
              <button
                type="button"
                onClick={() => {
                  const next = !soundOn;
                  setSoundOn(next);
                  setSoundEnabled(next);
                  if (next) playTapSound();
                }}
                aria-label="Toggle sound effects"
                className="rounded-xl border-2 border-brand-border bg-white p-2 text-brand-muted hover:text-brand-text"
              >
                {soundOn ? <Volume2 className="h-4 w-4 text-brand-sky" /> : <VolumeX className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="rounded-xl border-2 border-brand-border bg-white p-2 text-brand-muted hover:text-brand-text"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-3.5 rounded-full bg-brand-border/70 overflow-hidden p-0.5">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  phase === "study"
                    ? "bg-brand-sky"
                    : phase === "game"
                    ? "bg-brand-lime"
                    : "bg-brand-gold"
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="font-mono text-xs font-bold text-brand-muted">
              {phase === "study"
                ? `${vocabIdx + 1}/${stage.vocab.length}`
                : phase === "game"
                ? `${roundIdx + 1}/${gameRounds.length}`
                : "100%"}
            </span>
          </div>
        </div>

        {/* PHASE 1: EMPTY VOCABULARY GUARD FOR NEWLY ADDED ADMIN STAGES */}
        {phase === "study" && !activeVocab && (
          <div className="p-8 text-center space-y-4">
            <div className="text-4xl">🃏</div>
            <h3 className="text-lg font-extrabold text-brand-text">
              {t("adventure.emptyStageTitle")}
            </h3>
            <p className="text-xs text-brand-muted max-w-sm mx-auto">
              {t("adventure.emptyStageDesc")}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="lingora-btn-secondary text-xs"
            >
              {t("common.close")}
            </button>
          </div>
        )}

        {/* PHASE 1: PRE-GAME VOCABULARY & AUDIO WARMUP */}
        {phase === "study" && activeVocab && (
          <div className="p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between text-xs font-bold text-brand-muted">
              <span>{t("adventure.studyProgress", { seen: seenVocabIds.length, total: stage.vocab.length })}</span>
              <span className="font-mono text-brand-goldDark">+{stage.xpReward} XP</span>
            </div>

            {/* Interactive Vocabulary Flashcard */}
            <motion.div
              key={activeVocab.id}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              className="rounded-3xl border-2 border-brand-border border-b-[6px] bg-white p-6 text-center space-y-4 shadow-sm"
            >
              <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FFF7D6] text-4xl shadow-inner">
                {activeVocab.emoji}
              </div>

              <div>
                <div className="text-3xl sm:text-4xl font-black tracking-tight text-brand-text">
                  {activeVocab.term}
                </div>
                <div className="mt-1.5 inline-flex items-center rounded-full bg-brand-primarySoft px-3 py-1 font-mono text-xs font-bold text-brand-primary">
                  {t("adventure.phoneticPrefix")} {activeVocab.phonetic}
                </div>
              </div>

              <div className="rounded-2xl bg-[#FAF9F6] border-2 border-brand-border/80 px-4 py-3 space-y-1">
                <div className="text-lg font-extrabold text-brand-text">{activeVocab.meaningTh}</div>
                <div className="text-xs font-semibold text-brand-muted">{activeVocab.meaningEn}</div>
              </div>

              {/* Big Tactile Audio Buttons (Web Speech API) */}
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => speakText(activeVocab.term, 0.95)}
                  className="inline-flex items-center gap-2.5 rounded-2xl bg-brand-sky border-b-4 border-brand-skyDark px-5 py-3 text-sm font-extrabold text-white shadow-sm transition-all hover:brightness-105 active:border-b-0 active:translate-y-1"
                >
                  <Volume2 className="h-5 w-5" />
                  <span>{t("adventure.listenBtn")}</span>
                </button>

                <button
                  type="button"
                  onClick={() => speakText(activeVocab.term, 0.7)}
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#FFF4CC] border-2 border-brand-gold border-b-4 px-4 py-3 text-sm font-extrabold text-[#9A6B00] transition-all hover:bg-[#FFEBA3] active:border-b-2 active:translate-y-[2px]"
                >
                  <span role="img" aria-label="turtle">
                    🐢
                  </span>
                  <span>{t("adventure.slowBtn")}</span>
                </button>
              </div>

              {/* Soundwave Visualizer when speaking */}
              <div className="h-6 flex items-center justify-center">
                {isSpeaking ? (
                  <div className="flex items-end gap-1 h-5">
                    {[40, 90, 60, 100, 70, 85, 45].map((h, i) => (
                      <motion.span
                        key={i}
                        animate={{ height: ["30%", `${h}%`, "30%"] }}
                        transition={{ duration: 0.45, repeat: Infinity, delay: i * 0.07 }}
                        className="w-1.5 rounded-full bg-brand-sky"
                      />
                    ))}
                  </div>
                ) : (
                  <span className="text-[11px] font-medium text-brand-muted">
                    {t("adventure.accentPrefix")} {track.speechLocale}
                  </span>
                )}
              </div>

              {/* Short Example Sentence */}
              <div className="rounded-2xl border-2 border-dashed border-brand-border bg-brand-bg/50 p-3.5 text-left flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-brand-muted">
                    {t("adventure.exampleLabel")}
                  </div>
                  <div className="text-sm font-bold text-brand-text mt-0.5">{activeVocab.exampleTarget}</div>
                  <div className="text-xs text-brand-muted">
                    {activeVocab.exampleTh} · {activeVocab.exampleEn}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => speakText(activeVocab.exampleTarget, 0.9)}
                  aria-label="Listen to example sentence"
                  className="rounded-xl border-2 border-brand-border border-b-4 bg-white p-2.5 text-brand-sky hover:bg-brand-primarySoft active:translate-y-0.5 shrink-0"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>
            </motion.div>

            {/* Card Dot Navigator + Previous/Next/Launch Game CTA */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={vocabIdx === 0}
                  onClick={() => goToVocabIndex(vocabIdx - 1)}
                  className="lingora-btn-secondary py-2 px-3.5 text-xs"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>{t("adventure.prevWord")}</span>
                </button>
                <div className="flex items-center gap-1.5 px-2">
                  {stage.vocab.map((v, i) => {
                    const seen = seenVocabIds.includes(v.id);
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => goToVocabIndex(i)}
                        aria-label={`Word ${i + 1}`}
                        className={`h-2.5 rounded-full transition-all ${
                          i === vocabIdx
                            ? "w-6 bg-brand-sky"
                            : seen
                            ? "w-2.5 bg-brand-lime"
                            : "w-2.5 bg-brand-border"
                        }`}
                      />
                    );
                  })}
                </div>
                {vocabIdx + 1 < stage.vocab.length && (
                  <button
                    type="button"
                    onClick={() => goToVocabIndex(vocabIdx + 1)}
                    className="inline-flex items-center gap-1.5 rounded-2xl bg-brand-sky border-b-4 border-brand-skyDark px-4 py-2 text-xs font-extrabold text-white active:border-b-0 active:translate-y-1"
                  >
                    <span>{t("adventure.nextWord")}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>

              {(allVocabSeen || vocabIdx + 1 === stage.vocab.length || alreadyCompleted) && (
                <button
                  type="button"
                  onClick={startMiniGame}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-brand-lime border-b-4 border-brand-limeDark px-5 py-3 text-sm font-extrabold text-white shadow-sm hover:brightness-105 active:border-b-0 active:translate-y-1 transition-all"
                >
                  <Gamepad2 className="h-4 w-4" />
                  <span>{t("adventure.readyToPlay", { xp: stage.xpReward })}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* PHASE 2: INTERACTIVE MINI-GAME USING STUDIED VOCABULARY */}
        {phase === "game" && activeRound && (
          <div className="p-5 sm:p-6 space-y-5">
            <div className="space-y-1">
              <div className="text-xs font-bold uppercase tracking-wider text-brand-lime">
                {t("adventure.questionCounter", { current: roundIdx + 1, total: gameRounds.length })}
              </div>
              <h3 className="text-lg sm:text-xl font-extrabold text-brand-text">
                {activeRound.titleTh}
              </h3>
              <p className="text-xs text-brand-muted">{activeRound.titleEn}</p>
            </div>

            {/* Round 1: Listen & Choose Meaning */}
            {activeRound.kind === "listen_choose" && (
              <div className="space-y-4">
                <div className="rounded-2xl border-2 border-brand-border bg-white p-5 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => speakText(activeRound.target.term, 0.95)}
                    className="inline-flex items-center gap-2 rounded-2xl bg-brand-sky border-b-4 border-brand-skyDark px-5 py-3 text-sm font-extrabold text-white active:border-b-0 active:translate-y-1"
                  >
                    <Volume2 className="h-5 w-5" />
                    <span>{t("adventure.listenPromptBtn")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => speakText(activeRound.target.term, 0.7)}
                    className="inline-flex items-center gap-2 rounded-2xl bg-[#FFF4CC] border-2 border-brand-gold border-b-4 px-4 py-3 text-sm font-extrabold text-[#9A6B00] active:border-b-2 active:translate-y-[2px]"
                  >
                    <span>🐢</span>
                    <span>{t("adventure.listenSlowBtn")}</span>
                  </button>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  {activeRound.options.map((opt) => {
                    const selected = selectedOptionId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={Boolean(roundFeedback)}
                        onClick={() => {
                          playTapSound();
                          setSelectedOptionId(opt.id);
                        }}
                        className={`rounded-2xl border-2 border-b-4 p-4 text-left transition-all flex items-center gap-3 ${
                          selected
                            ? "border-brand-sky bg-[#E8F7FF] shadow-sm"
                            : "border-brand-border bg-white hover:border-brand-sky/50 active:translate-y-0.5"
                        }`}
                      >
                        <span className="text-2xl shrink-0">{opt.emoji}</span>
                        <div>
                          <div className="text-sm font-extrabold text-brand-text">{opt.meaningTh}</div>
                          <div className="text-xs text-brand-muted">{opt.meaningEn}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Round 2: Vocabulary Matching */}
            {activeRound.kind === "vocab_match" && (
              <div className="space-y-3">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="space-y-2.5">
                    {activeRound.items.map((item, idx) => {
                      const matchedRightId = matchPairs[item.id];
                      const activeLeft = matchSelectedLeftId === item.id;
                      const styleCls = MATCH_STYLES[idx % MATCH_STYLES.length];
                      return (
                        <div
                          key={item.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => {
                            if (roundFeedback) return;
                            playTapSound();
                            if (matchedRightId) {
                              setMatchPairs((prev) => {
                                const cp = { ...prev };
                                delete cp[item.id];
                                return cp;
                              });
                            }
                            setMatchSelectedLeftId(item.id);
                          }}
                          onKeyDown={(e) => {
                            if ((e.key === "Enter" || e.key === " ") && !roundFeedback) {
                              setMatchSelectedLeftId(item.id);
                            }
                          }}
                          className={`rounded-2xl border-2 border-b-4 p-3.5 cursor-pointer flex items-center justify-between gap-2 transition-all ${
                            activeLeft
                              ? "border-brand-sky bg-[#E8F7FF]"
                              : matchedRightId
                              ? styleCls
                              : "border-brand-border bg-white hover:border-brand-sky/50"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-extrabold">{item.term}</div>
                            <div className="text-[11px] opacity-75">{item.phonetic}</div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              speakText(item.term, 0.92);
                            }}
                            aria-label={`Listen to ${item.term}`}
                            className="rounded-xl border border-brand-border bg-white p-1.5 text-brand-sky shrink-0"
                          >
                            <Volume2 className="h-4 w-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <div className="space-y-2.5">
                    {activeRound.shuffledRight.map((rightItem) => {
                      const pairedEntry = Object.entries(matchPairs).find(([, val]) => val === rightItem.id);
                      const leftIdx = pairedEntry
                        ? activeRound.items.findIndex((i) => i.id === pairedEntry[0])
                        : -1;
                      const styleCls = leftIdx >= 0 ? MATCH_STYLES[leftIdx % MATCH_STYLES.length] : "";
                      return (
                        <button
                          key={rightItem.id}
                          type="button"
                          disabled={Boolean(roundFeedback) || !matchSelectedLeftId}
                          onClick={() => {
                            if (!matchSelectedLeftId || roundFeedback) return;
                            playTapSound();
                            setMatchPairs((prev) => {
                              const next = { ...prev };
                              for (const [k, v] of Object.entries(next)) {
                                if (v === rightItem.id) delete next[k];
                              }
                              next[matchSelectedLeftId] = rightItem.id;
                              return next;
                            });
                            setMatchSelectedLeftId(null);
                          }}
                          className={`w-full rounded-2xl border-2 border-b-4 p-3.5 text-left flex items-center gap-2.5 transition-all ${
                            leftIdx >= 0
                              ? styleCls
                              : matchSelectedLeftId
                              ? "border-brand-sky/40 bg-white hover:border-brand-sky cursor-pointer"
                              : "border-brand-border bg-white/80"
                          }`}
                        >
                          <span className="text-xl shrink-0">{rightItem.emoji}</span>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-brand-text">{rightItem.meaningTh}</div>
                            <div className="text-[11px] text-brand-muted">{rightItem.meaningEn}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Round 3: Choose Expression from Meaning */}
            {activeRound.kind === "meaning_choose" && (
              <div className="space-y-4">
                <div className="rounded-2xl border-2 border-brand-border bg-white p-5 text-center space-y-1">
                  <div className="text-3xl">{activeRound.target.emoji}</div>
                  <div className="text-xl font-extrabold text-brand-text">{activeRound.target.meaningTh}</div>
                  <div className="text-xs font-semibold text-brand-muted">{activeRound.target.meaningEn}</div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  {activeRound.options.map((opt) => {
                    const selected = selectedOptionId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={Boolean(roundFeedback)}
                        onClick={() => {
                          playTapSound();
                          setSelectedOptionId(opt.id);
                          speakText(opt.term, 0.95);
                        }}
                        className={`rounded-2xl border-2 border-b-4 p-4 text-left transition-all ${
                          selected
                            ? "border-brand-sky bg-[#E8F7FF]"
                            : "border-brand-border bg-white hover:border-brand-sky/50"
                        }`}
                      >
                        <div className="text-base font-extrabold text-brand-text">{opt.term}</div>
                        <div className="font-mono text-xs text-brand-muted mt-0.5">{opt.phonetic}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Round 4: Word Ordering into Sentence */}
            {activeRound.kind === "word_order" && (
              <div className="space-y-4">
                <div className="rounded-2xl border-2 border-brand-border bg-white px-4 py-3 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-brand-muted">{t("adventure.targetSentence")}</div>
                    <div className="text-sm font-extrabold text-brand-text">
                      {activeRound.target.emoji} {activeRound.target.exampleTh}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakText(activeRound.target.tokens.join(" "), 0.9)}
                    className="rounded-xl border-2 border-brand-border border-b-4 bg-white p-2 text-brand-sky"
                    aria-label="Listen target sentence"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>

                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (roundFeedback) return;
                    const idxStr = e.dataTransfer.getData("text/lingora-adv-tok");
                    if (idxStr !== "") {
                      const idx = Number(idxStr);
                      if (!orderedTokens.includes(idx)) {
                        playTapSound();
                        setOrderedTokens((prev) => [...prev, idx]);
                      }
                    }
                  }}
                  className="min-h-[68px] rounded-2xl border-2 border-dashed border-brand-sky/60 bg-white p-3 flex flex-wrap gap-2 items-center"
                >
                  {orderedTokens.length === 0 ? (
                    <span className="text-xs font-semibold text-brand-muted">
                      {t("adventure.dragTapOrder")}
                    </span>
                  ) : (
                    orderedTokens.map((bankIdx, pos) => (
                      <button
                        key={`placed-${bankIdx}`}
                        type="button"
                        disabled={Boolean(roundFeedback)}
                        onClick={() => {
                          playTapSound();
                          setOrderedTokens((prev) => prev.filter((_, i) => i !== pos));
                        }}
                        className="rounded-xl border-2 border-brand-sky border-b-4 bg-[#E8F7FF] px-3.5 py-2 text-sm font-extrabold text-[#0C6E9E]"
                      >
                        {activeRound.bankTokens[bankIdx]}
                      </button>
                    ))
                  )}
                </div>

                <div className="flex flex-wrap gap-2.5">
                  {activeRound.bankTokens.map((tok, bankIdx) => {
                    const used = orderedTokens.includes(bankIdx);
                    return (
                      <button
                        key={`${tok}-${bankIdx}`}
                        type="button"
                        draggable={!used && !roundFeedback}
                        onDragStart={(e) => e.dataTransfer.setData("text/lingora-adv-tok", String(bankIdx))}
                        disabled={used || Boolean(roundFeedback)}
                        onClick={() => {
                          playTapSound();
                          setOrderedTokens((prev) => [...prev, bankIdx]);
                        }}
                        className={`rounded-xl border-2 border-b-4 px-4 py-2 text-sm font-bold transition-all ${
                          used
                            ? "border-dashed border-brand-border bg-brand-bg text-transparent opacity-40"
                            : "border-brand-border bg-white text-brand-text hover:border-brand-sky active:translate-y-0.5"
                        }`}
                      >
                        {tok}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Instant Feedback & Hints */}
            <AnimatePresence>
              {roundFeedback && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`relative rounded-2xl border-2 p-4 space-y-1.5 ${
                    roundFeedback.correct
                      ? "border-brand-lime/50 bg-[#EEFCE3]"
                      : "border-brand-coral/40 bg-[#FFF1F1]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-extrabold text-sm">
                      {roundFeedback.correct ? (
                        <>
                          <CheckCircle2 className="h-5 w-5 text-brand-lime" />
                          <span className="text-[#3A8400]">{t("adventure.correctBanner")} 🎉</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-5 w-5 text-brand-coral" />
                          <span className="text-brand-coral">{t("adventure.wrongBanner")}</span>
                        </>
                      )}
                    </div>
                    <CelebrationBurst active={roundFeedback.correct} />
                  </div>

                  {!roundFeedback.correct && (
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#9A6B00] bg-[#FFF4CC] rounded-xl px-3 py-1.5">
                      <Lightbulb className="h-3.5 w-3.5 shrink-0" />
                      <span>{t("adventure.hintPrefix")} {roundFeedback.hint}</span>
                    </div>
                  )}

                  <p className="text-xs font-semibold text-brand-text">{roundFeedback.explanation}</p>

                  {!roundFeedback.correct && (
                    <button
                      type="button"
                      onClick={handleRetryMatchOrOrder}
                      className="inline-flex items-center gap-1 text-xs font-extrabold text-brand-sky hover:underline pt-1"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>{t("adventure.retryRound")}</span>
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Mini-Game Footer Action */}
            <div className="flex items-center justify-between pt-2 border-t-2 border-brand-border/60">
              <button
                type="button"
                onClick={() => setPhase("study")}
                className="text-xs font-bold text-brand-muted hover:text-brand-text"
              >
                ← {t("adventure.backToStudy")}
              </button>

              {!roundFeedback ? (
                <button
                  type="button"
                  disabled={!isRoundReady()}
                  onClick={handleCheckRound}
                  className="inline-flex items-center gap-2 rounded-2xl bg-brand-lime border-b-4 border-brand-limeDark px-6 py-3 text-sm font-extrabold text-white shadow-sm hover:brightness-105 active:border-b-0 active:translate-y-1 disabled:opacity-45"
                >
                  <span>{t("adventure.checkAnswer")}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={savingVictory}
                  onClick={handleNextRound}
                  className="inline-flex items-center gap-2 rounded-2xl bg-brand-sky border-b-4 border-brand-skyDark px-6 py-3 text-sm font-extrabold text-white shadow-sm hover:brightness-105 active:border-b-0 active:translate-y-1"
                >
                  {savingVictory && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{roundIdx + 1 < gameRounds.length ? t("adventure.nextRound") : t("adventure.finishStage")}</span>
                  {!savingVictory && <ArrowRight className="h-4 w-4" />}
                </button>
              )}
            </div>
          </div>
        )}

        {/* PHASE 3: VICTORY CELEBRATION */}
        {phase === "victory" && (
          <div className="p-8 text-center space-y-5 relative">
            <div className="relative flex justify-center">
              <CelebrationBurst active={true} className="top-8" />
              <motion.div
                initial={{ scale: 0.6, rotate: -10 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 260, damping: 16 }}
                className="flex h-24 w-24 items-center justify-center rounded-full bg-brand-gold border-b-[6px] border-brand-goldDark text-white shadow-lg"
              >
                <Crown className="h-12 w-12" />
              </motion.div>
            </div>

            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EEFCE3] px-3 py-1 text-xs font-extrabold text-[#3A8400]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{t("adventure.victoryStageLabel", { num: stage.stageNumber })}</span>
              </div>
              <h3 className="text-2xl font-black text-brand-text">{stage.titleTh}</h3>
              <p className="text-xs font-medium text-brand-muted">
                {t("adventure.victorySavedDesc", { lang: track.nameTh, flag: track.flag })}
              </p>
              {firebaseSynced && (
                <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-brand-primarySoft px-3 py-1 text-xs font-bold text-brand-primary">
                  <Cloud className="h-3.5 w-3.5" />
                  <span>{t("ex.firebaseSynced")}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4 max-w-xs mx-auto">
              <div className="rounded-2xl border-2 border-brand-gold bg-[#FFF9DC] p-3.5">
                <div className="text-xs font-bold text-[#9A6B00]">{t("adventure.xpEarnedLabel")}</div>
                <div className="font-mono text-2xl font-black text-[#D99B00] mt-0.5">
                  +{alreadyCompleted ? Math.max(5, Math.round(stage.xpReward * 0.4)) : stage.xpReward}
                </div>
              </div>
              <div className="rounded-2xl border-2 border-brand-lime bg-[#EEFCE3] p-3.5">
                <div className="text-xs font-bold text-[#3A8400]">{t("adventure.accuracyLabel")}</div>
                <div className="font-mono text-2xl font-black text-[#46A302] mt-0.5">
                  {finalAccuracy}%
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full max-w-xs mx-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-brand-lime border-b-4 border-brand-limeDark px-6 py-3.5 text-sm font-extrabold text-white shadow-sm hover:brightness-105 active:border-b-0 active:translate-y-1"
            >
              <span>{t("adventure.backToMap")}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
}
