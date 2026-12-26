"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { BookOpen, Crown, Flame, Lock, ShieldCheck, Sparkles, Star, Zap } from "lucide-react";
import { StageLessonModal } from "@/components/adventure/StageLessonModal";
import {
  ADVENTURE_TRACKS,
  getAdventureTrack,
  type AdventureLanguageTrack,
  type AdventureStage,
  type AdventureUnit,
} from "@/lib/adventure/paths";
import {
  getLanguageProgress,
  getSavedAdventureLangCode,
  loadAdventureState,
  saveStageCompletionLocal,
  setSavedAdventureLangCode,
  type AdventureStoreState,
} from "@/lib/adventure/progress";
import { loadCustomTracksLocal, mergeAdventureTracks } from "@/lib/adventure/store";
import {
  loadAdventureProgressFromFirestore,
  loadCustomTracksFromFirestore,
  syncProgressToFirestore,
} from "@/lib/firebase/auth";
import { playTapSound, playWrongSound } from "@/lib/gamification/sound";
import { useI18n } from "@/lib/i18n/translations";
import type { UserProfile } from "@/types/lingora";

interface AdventureMapViewProps {
  user: UserProfile;
  initialLangCode?: string;
  compactHeader?: boolean;
  onUserUpdated?: (user: UserProfile) => void;
}

const UNIT_THEME_STYLES: Record<
  AdventureUnit["theme"],
  {
    banner: string;
    medallionActive: string;
    ringColor: string;
    pillText: string;
  }
> = {
  lime: {
    banner: "bg-brand-lime border-b-[6px] border-brand-limeDark text-white",
    medallionActive: "bg-brand-lime border-b-[6px] border-brand-limeDark text-white",
    ringColor: "ring-brand-lime/35",
    pillText: "text-[#3A8400]",
  },
  sky: {
    banner: "bg-brand-sky border-b-[6px] border-brand-skyDark text-white",
    medallionActive: "bg-brand-sky border-b-[6px] border-brand-skyDark text-white",
    ringColor: "ring-brand-sky/35",
    pillText: "text-[#0C6E9E]",
  },
  pink: {
    banner: "bg-brand-pink border-b-[6px] border-[#BE185D] text-white",
    medallionActive: "bg-brand-pink border-b-[6px] border-[#BE185D] text-white",
    ringColor: "ring-brand-pink/35",
    pillText: "text-[#B8256B]",
  },
  gold: {
    banner: "bg-brand-gold border-b-[6px] border-brand-goldDark text-[#422D00]",
    medallionActive: "bg-brand-gold border-b-[6px] border-brand-goldDark text-white",
    ringColor: "ring-brand-gold/40",
    pillText: "text-[#9A6B00]",
  },
  violet: {
    banner: "bg-brand-secondary border-b-[6px] border-[#5338C7] text-white",
    medallionActive: "bg-brand-secondary border-b-[6px] border-[#5338C7] text-white",
    ringColor: "ring-brand-secondary/35",
    pillText: "text-brand-secondary",
  },
};

const ZIGZAG_OFFSETS = [0, -54, 48, 0, -48, 54, 0, -44, 44];

function mergeProgressStores(
  ...stores: Array<AdventureStoreState | null | undefined>
): AdventureStoreState {
  const merged: AdventureStoreState = {};
  for (const store of stores) {
    if (!store) continue;
    for (const [code, prog] of Object.entries(store)) {
      if (!prog) continue;
      const existing = merged[code];
      const existingIds = existing?.completedStageIds || [];
      const incomingIds = Array.isArray(prog.completedStageIds) ? prog.completedStageIds : [];
      merged[code] = {
        xp: Math.max(Number(existing?.xp || 0), Number(prog.xp || 0)),
        completedStageIds: Array.from(new Set([...existingIds, ...incomingIds])),
        highestUnlockedStageIndex: Math.max(
          Number(existing?.highestUnlockedStageIndex || 0),
          Number(prog.highestUnlockedStageIndex || 0)
        ),
        lastPlayedAt: prog.lastPlayedAt || existing?.lastPlayedAt || null,
      };
    }
  }
  return merged;
}

export function AdventureMapView({
  user,
  initialLangCode,
  compactHeader = false,
  onUserUpdated,
}: AdventureMapViewProps) {
  const { t } = useI18n();
  const userKey = user.id || "guest";
  const [tracks, setTracks] = useState<AdventureLanguageTrack[]>(() => ADVENTURE_TRACKS);
  const [selectedCode, setSelectedCode] = useState<string>(initialLangCode || "th");
  const [storeState, setStoreState] = useState<AdventureStoreState>({});
  const [activeModalStage, setActiveModalStage] = useState<{
    stage: AdventureStage;
    globalIndex: number;
  } | null>(null);
  const [lockNotice, setLockNotice] = useState<string>("");

  useEffect(() => {
    const localProgress = loadAdventureState(userKey);
    const localCustomTracks = loadCustomTracksLocal();
    setTracks(mergeAdventureTracks(ADVENTURE_TRACKS, localCustomTracks));
    setStoreState(localProgress);
    setSelectedCode(getSavedAdventureLangCode(userKey, initialLangCode || "th"));

    let cancelled = false;
    async function hydrateLiveData() {
      try {
        const [apiRes, fbCustomTracks, fbProgress] = await Promise.all([
          fetch("/api/adventure/curriculum", { cache: "no-store" }).then((r) => r.json()).catch(() => null),
          loadCustomTracksFromFirestore().catch(() => ({})),
          loadAdventureProgressFromFirestore().catch(() => null),
        ]);
        if (cancelled) return;

        const apiTracks: AdventureLanguageTrack[] = Array.isArray(apiRes?.tracks)
          ? apiRes.tracks
          : ADVENTURE_TRACKS;

        // Server SQLite tracks are authoritative when present; localStorage overrides only add non-synced custom edits
        const combinedTracks = mergeAdventureTracks(apiTracks, {
          ...localCustomTracks,
          ...fbCustomTracks,
          ...Object.fromEntries(
            apiTracks.filter((t) => t.isCustomized).map((t) => [t.code, t] as const)
          ),
        });
        setTracks(combinedTracks);

        const serverProgressRaw = (apiRes?.userProgressByLang || {}) as Record<
          string,
          { xp: number; completedStageIds: string[]; lastPlayedAt: string | null }
        >;
        const serverStore: AdventureStoreState = {};
        for (const [langCode, prog] of Object.entries(serverProgressRaw)) {
          serverStore[langCode] = {
            xp: Number(prog.xp || 0),
            completedStageIds: Array.isArray(prog.completedStageIds) ? prog.completedStageIds : [],
            highestUnlockedStageIndex: Array.isArray(prog.completedStageIds)
              ? prog.completedStageIds.length
              : 0,
            lastPlayedAt: prog.lastPlayedAt || null,
          };
        }

        setStoreState(mergeProgressStores(localProgress, serverStore, fbProgress));
      } catch {
        // Fallback already hydrated from defaults + localStorage
      }
    }

    hydrateLiveData();
    return () => {
      cancelled = true;
    };
  }, [userKey, initialLangCode]);

  const track = useMemo(() => getAdventureTrack(selectedCode, tracks), [selectedCode, tracks]);
  const langProgress = useMemo(
    () => getLanguageProgress(storeState, track.code),
    [storeState, track.code]
  );

  const flatStages = useMemo(() => track.units.flatMap((u) => u.stages), [track]);
  const completedSet = useMemo(
    () => new Set(langProgress.completedStageIds),
    [langProgress.completedStageIds]
  );

  // Derive unlock frontier cleanly from both highest completed index and saved unlock cursor
  const effectiveUnlockedIndex = useMemo(() => {
    let highestDoneIdx = -1;
    flatStages.forEach((st, idx) => {
      if (completedSet.has(st.id)) highestDoneIdx = idx;
    });
    return Math.max(langProgress.highestUnlockedStageIndex, highestDoneIdx + 1);
  }, [flatStages, completedSet, langProgress.highestUnlockedStageIndex]);

  const completedCount = flatStages.filter((st) => completedSet.has(st.id)).length;
  const totalStages = flatStages.length;

  function handleSelectLanguage(code: string) {
    playTapSound();
    setSelectedCode(code);
    setSavedAdventureLangCode(userKey, code);
    setLockNotice("");
  }

  async function handleStageCompleteFromModal(result: {
    stageId: string;
    stageIndex: number;
    xpEarned: number;
    accuracyPct: number;
  }) {
    const nextStore = saveStageCompletionLocal({
      userKey,
      langCode: track.code,
      stageId: result.stageId,
      stageIndex: result.stageIndex,
      xpEarned: result.xpEarned,
    });
    setStoreState(nextStore);

    let firebaseSynced = false;
    try {
      const apiRes = await fetch("/api/adventure/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          langCode: track.code,
          stageId: result.stageId,
          xpEarned: result.xpEarned,
          accuracyPct: result.accuracyPct,
          exercisesCompleted: 4,
          minutesSpent: 5,
        }),
      });
      const json = await apiRes.json();
      if (apiRes.ok && json.user) {
        onUserUpdated?.(json.user as UserProfile);
        firebaseSynced = await syncProgressToFirestore(json.user as UserProfile, {
          adventureProgress: nextStore,
          lastEarnedXp: json.earnedXp,
          lastAccuracyPct: result.accuracyPct,
        });
      }
    } catch {
      // localStorage already persisted per-language progress cleanly
    }

    return { firebaseSynced };
  }

  let runningStageIdx = 0;

  return (
    <div className="space-y-6">
      {/* Top Bright Multi-Language Flag Switcher Card */}
      <div className="rounded-3xl border-2 border-brand-border border-b-4 bg-white p-4 sm:p-5 space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF7D6] border border-brand-gold/50 px-3 py-0.5 text-[11px] font-extrabold text-[#9A6B00]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{t("adventure.pillTitle")}</span>
              </div>
              {user.role === "admin" && (
                <Link
                  href="/admin?tab=adventure"
                  className="inline-flex items-center gap-1 rounded-full bg-[#E8F7FF] border border-brand-sky/40 px-2.5 py-0.5 text-[11px] font-extrabold text-[#0C6E9E] hover:brightness-95"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>{t("adventure.manageCms")} →</span>
                </Link>
              )}
            </div>
            {!compactHeader && (
              <h2 className="mt-1.5 text-xl sm:text-2xl font-black text-brand-text">
                {track.flag} {track.nameTh} ({track.nameEn}) · {track.units.length} Units
              </h2>
            )}
          </div>

          {/* Per-Language Isolated Stats Pill */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-brand-gold bg-[#FFF9DC] px-3.5 py-1.5 text-xs font-extrabold text-[#9A6B00]">
              <Zap className="h-4 w-4 text-[#D99B00]" />
              <span>{track.code.toUpperCase()}:</span>
              <span className="font-mono text-sm">{langProgress.xp} XP</span>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-brand-lime/50 bg-[#EEFCE3] px-3.5 py-1.5 text-xs font-extrabold text-[#3A8400]">
              <Crown className="h-4 w-4 text-brand-goldDark" />
              <span>
                {completedCount}/{totalStages} {t("adventure.stagesUnit")}
              </span>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-brand-pink/35 bg-brand-pinkSoft px-3 py-1.5 text-xs font-extrabold text-brand-pink">
              <Flame className="h-4 w-4" />
              <span>{user.current_streak}d</span>
            </div>
          </div>
        </div>

        {/* Flag Buttons Strip */}
        <div className="flex flex-wrap gap-2">
          {tracks.map((lang) => {
            const isSelected = lang.code === track.code;
            const prog = getLanguageProgress(storeState, lang.code);
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => handleSelectLanguage(lang.code)}
                className={`inline-flex items-center gap-2 rounded-2xl border-2 border-b-4 px-3.5 py-2 text-xs font-extrabold transition-all active:border-b-2 active:translate-y-[2px] ${
                  isSelected
                    ? "border-brand-skyDark bg-brand-sky text-white shadow-sm"
                    : "border-brand-border bg-[#FAF9F6] text-brand-text hover:border-brand-sky/50 hover:bg-white"
                }`}
              >
                <span className="text-lg leading-none">{lang.flag}</span>
                <span>{lang.nameTh}</span>
                {prog.xp > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                      isSelected ? "bg-white/25 text-white" : "bg-[#FFF4CC] text-[#9A6B00]"
                    }`}
                  >
                    {prog.xp} XP
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {lockNotice && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border-2 border-brand-gold bg-[#FFF9DC] px-4 py-2.5 text-center text-xs font-extrabold text-[#9A6B00]"
        >
          🔒 {lockNotice}
        </motion.div>
      )}

      {/* Vertical Unit Banners & Zig-Zag Medallion Adventure Path */}
      <div className="space-y-10 pb-6">
        {track.units.map((unit) => {
          const theme = UNIT_THEME_STYLES[unit.theme] || UNIT_THEME_STYLES.lime;
          const unitCompleted = unit.stages.filter((st) => completedSet.has(st.id)).length;
          const firstLinkedLesson = unit.stages[0]?.linkedLessonId || `lesson-${track.code}-1`;

          return (
            <section key={unit.id} className="space-y-8">
              {/* 3D Colorful Horizontal Unit Banner */}
              <div
                className={`rounded-3xl p-5 sm:p-6 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${theme.banner}`}
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/95 text-3xl shadow-sm">
                    {unit.emoji}
                  </div>
                  <div className="space-y-0.5">
                    <div className="text-[11px] font-black uppercase tracking-widest opacity-85">
                      {track.flag} {track.nameTh} · {track.nameEn}
                    </div>
                    <h3 className="text-lg sm:text-xl font-black leading-tight">{unit.titleTh}</h3>
                    <p className="text-xs sm:text-sm font-semibold opacity-90">{unit.descTh}</p>
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                  <div className="inline-flex items-center gap-1.5 rounded-2xl bg-white/95 px-3.5 py-1.5 text-xs font-black shadow-sm">
                    <Crown className="h-4 w-4 text-[#D99B00]" />
                    <span className={theme.pillText}>
                      {unitCompleted}/{unit.stages.length}
                    </span>
                  </div>
                  <Link
                    href={`/learn/${firstLinkedLesson}`}
                    className="inline-flex items-center gap-1 rounded-xl bg-black/15 hover:bg-black/25 px-3 py-1 text-[11px] font-bold text-white transition-colors"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>{t("adventure.cefrFullLink")} →</span>
                  </Link>
                </div>
              </div>

              {/* Winding Vertical Circular Medallion Path */}
              {unit.stages.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-brand-border bg-white/75 p-6 text-center text-xs font-bold text-brand-muted">
                  {t("adventure.emptyUnitMsg")}
                </div>
              ) : (
                <div className="relative flex flex-col items-center gap-8 py-4 overflow-x-hidden">
                  {unit.stages.map((stage) => {
                    const stageGlobalIdx = runningStageIdx++;
                    const isCompleted = completedSet.has(stage.id);
                    const isActive = !isCompleted && stageGlobalIdx <= effectiveUnlockedIndex;
                    const isLocked = !isCompleted && stageGlobalIdx > effectiveUnlockedIndex;
                    const offsetPx = ZIGZAG_OFFSETS[stageGlobalIdx % ZIGZAG_OFFSETS.length];

                    return (
                      <div
                        key={stage.id}
                        style={{ transform: `translateX(${offsetPx}px)` }}
                        className="relative flex flex-col items-center transition-transform"
                      >
                        {/* Bouncing "START" Pill over the current active stage */}
                        {isActive && (
                          <div className="animate-lingora-float mb-2.5 z-10">
                            <div className="relative rounded-2xl border-2 border-brand-border bg-white px-4 py-1.5 text-xs font-black tracking-wide text-[#3A8400] shadow-md">
                              <span>{t("adventure.startPill")}</span>
                              <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 h-3 w-3 rotate-45 border-r-2 border-b-2 border-brand-border bg-white" />
                            </div>
                          </div>
                        )}

                        {/* Circular 3D Medallion Button */}
                        <motion.button
                          type="button"
                          whileHover={!isLocked ? { scale: 1.06 } : undefined}
                          whileTap={!isLocked ? { scale: 0.95 } : undefined}
                          onClick={() => {
                            if (isLocked) {
                              playWrongSound();
                              setLockNotice(
                                t("adventure.lockNotice", {
                                  num: stage.stageNumber,
                                  title: stage.titleTh,
                                  prev: stage.stageNumber - 1,
                                })
                              );
                              return;
                            }
                            setLockNotice("");
                            playTapSound();
                            setActiveModalStage({ stage, globalIndex: stageGlobalIdx });
                          }}
                          aria-label={`${stage.stageNumber}: ${stage.titleTh}`}
                          className={`relative flex h-24 w-24 items-center justify-center rounded-full text-3xl shadow-md transition-all active:translate-y-1.5 active:border-b-2 ${
                            isCompleted
                              ? "bg-brand-gold border-b-[7px] border-brand-goldDark text-white ring-4 ring-brand-gold/30"
                              : isActive
                              ? `${theme.medallionActive} ring-8 ${theme.ringColor}`
                              : "bg-[#E5E7EB] border-b-[7px] border-[#CBD5E1] text-[#9CA3AF] cursor-not-allowed"
                          }`}
                        >
                          {isActive && (
                            <span
                              aria-hidden="true"
                              className={`absolute inset-0 rounded-full animate-ping opacity-20 ${theme.medallionActive}`}
                            />
                          )}

                          {isCompleted ? (
                            <div className="flex flex-col items-center">
                              <Crown className="h-8 w-8 text-white drop-shadow-sm" />
                              <span className="mt-0.5 text-[10px] font-black tracking-wide">
                                ★ {t("adventure.completedPill")}
                              </span>
                            </div>
                          ) : isLocked ? (
                            <Lock className="h-7 w-7 text-[#9CA3AF]" />
                          ) : (
                            <div className="flex flex-col items-center">
                              <span className="text-3xl leading-none">{stage.emoji}</span>
                              <Star className="h-3.5 w-3.5 mt-1 fill-white/80 text-white" />
                            </div>
                          )}
                        </motion.button>

                        {/* Stage Title & +XP Pill */}
                        <div className="mt-2.5 text-center max-w-[190px]">
                          <div className="text-xs sm:text-sm font-extrabold text-brand-text leading-snug">
                            {stage.titleTh}
                          </div>
                          <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-white border border-brand-border px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-[#D99B00] shadow-xs">
                            <span>+{stage.xpReward} XP</span>
                            <span className="text-brand-muted font-normal">
                              · {stage.vocab.length} {t("adventure.wordsUnit")}
                            </span>
                            {isCompleted && <span className="text-brand-lime">✓</span>}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Pre-Game 2-Step Vocabulary Warmup + Mini-Game Modal */}
      {activeModalStage && (
        <StageLessonModal
          track={track}
          stage={activeModalStage.stage}
          stageIndex={activeModalStage.globalIndex}
          alreadyCompleted={completedSet.has(activeModalStage.stage.id)}
          onClose={() => setActiveModalStage(null)}
          onStageCompleted={handleStageCompleteFromModal}
        />
      )}
    </div>
  );
}
