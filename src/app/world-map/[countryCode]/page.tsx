"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  GraduationCap,
  Headphones,
  Loader2,
  Lock,
  MessageSquare,
  PenTool,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import { AppShell } from "@/components/ui/AppShell";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { WorldModulePlayer } from "@/components/world-map/WorldModulePlayer";
import {
  syncProgressToFirestore,
  tryRestoreSessionFromFirebase,
} from "@/lib/firebase/auth";
import {
  WORLD_DIFFICULTIES,
  type WorldCountryTrack,
  type WorldDifficulty,
  type WorldMedalTier,
  type WorldModule,
  type WorldModuleProgressRow,
  type WorldModuleType,
} from "@/lib/world-map/types";
import type { UserProfile } from "@/types/lingora";

const MODULE_META: Record<
  WorldModuleType,
  { icon: typeof BookOpen; color: string; bg: string }
> = {
  vocabulary: { icon: Sparkles, color: "text-brand-primary", bg: "bg-brand-primarySoft" },
  grammar: { icon: BookOpen, color: "text-brand-secondary", bg: "bg-brand-secondarySoft" },
  conversation: { icon: MessageSquare, color: "text-brand-pink", bg: "bg-brand-pinkSoft" },
  listening: { icon: Headphones, color: "text-brand-mint", bg: "bg-brand-mintSoft" },
  reading: { icon: GraduationCap, color: "text-[#B97A09]", bg: "bg-brand-amberSoft" },
  writing: { icon: PenTool, color: "text-brand-pink", bg: "bg-brand-pinkSoft" },
  final_exam: { icon: Trophy, color: "text-[#B97A09]", bg: "bg-brand-amberSoft" },
};

export default function WorldCountryPage() {
  const params = useParams<{ countryCode: string }>();
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [track, setTrack] = useState<WorldCountryTrack | null>(null);
  const [progress, setProgress] = useState<WorldModuleProgressRow[]>([]);
  const [medals, setMedals] = useState<WorldMedalTier[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Record<string, unknown>>>({});
  const [difficulty, setDifficulty] = useState<WorldDifficulty>("intermediate");
  const [recommendedDiff, setRecommendedDiff] = useState<WorldDifficulty>("intermediate");
  const [activeModule, setActiveModule] = useState<WorldModule | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadCountry = useCallback(
    async (isCancelled: () => boolean = () => false) => {
      const code = String(params.countryCode || "").trim().toLowerCase();
      if (!code) {
        if (!isCancelled()) {
          setError("ไม่พบรหัสประเทศที่เลือก");
          setTrack(null);
        }
        return;
      }
      let res = await fetch(`/api/world-map/${encodeURIComponent(code)}`, {
        cache: "no-store",
      });
      if (isCancelled()) return;
      if (res.status === 401) {
        const restored = await tryRestoreSessionFromFirebase();
        if (isCancelled()) return;
        if (restored) {
          res = await fetch(`/api/world-map/${encodeURIComponent(code)}`, {
            cache: "no-store",
          });
          if (isCancelled()) return;
        }
      }
      if (res.status === 401) {
        router.replace(`/login?next=${encodeURIComponent(`/world-map/${code}`)}`);
        return;
      }
      const json = await res.json();
      if (isCancelled()) return;
      if (!res.ok || !json.track) {
        setTrack(null);
        setError(json.error || "ไม่พบข้อมูลประเทศนี้");
        return;
      }
      setError("");
      setUser(json.user);
      setTrack(json.track);
      setProgress(json.progress || []);
      setMedals(json.medals || []);
      setDrafts(json.drafts || {});
      const rec = (json.recommendedDifficulty || "intermediate") as WorldDifficulty;
      setRecommendedDiff(rec);
      setDifficulty(rec);
    },
    [params.countryCode, router]
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    setTrack(null);
    setProgress([]);
    setMedals([]);
    setDrafts({});
    setActiveModule(null);

    loadCountry(() => cancelled).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [loadCountry]);

  async function handleCompleteModule(payload: {
    moduleId: string;
    score: number;
    maxScore: number;
    accuracyPct: number;
    difficulty: WorldDifficulty;
  }) {
    if (!track) throw new Error("Missing track");
    const res = await fetch("/api/world-map/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        countryCode: track.code,
        moduleId: payload.moduleId,
        difficulty: payload.difficulty,
        score: payload.score,
        maxScore: payload.maxScore,
        accuracyPct: payload.accuracyPct,
        minutesSpent: 8,
      }),
    });
    const json = await res.json();
    if (res.ok && json.user) {
      setUser(json.user);
      setProgress(json.progress || []);
      setMedals(json.medals || []);
      syncProgressToFirestore(json.user).catch(() => {});
    }
    return {
      earnedXp: Number(json.earnedXp || 0),
      newlyEarnedMedals: (json.newlyEarnedMedals || []) as WorldMedalTier[],
      isRepeat: Boolean(json.isRepeat),
    };
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-bg flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand-primary" />
      </div>
    );
  }

  if (error || !user || !track) {
    return (
      <div className="min-h-screen bg-brand-bg flex items-center justify-center p-4">
        <div className="lingora-card max-w-md p-6 text-center space-y-3">
          <p className="text-sm text-brand-danger">{error || "Country not found"}</p>
          <Link href="/world-map" className="lingora-btn-primary text-xs">
            กลับไปหน้า World Map
          </Link>
        </div>
      </div>
    );
  }

  const completedMap = new Map(progress.map((r) => [r.module_id, r]));
  const completedCount = track.modules.filter((m) => completedMap.has(m.id)).length;
  const pct = Math.round((completedCount / Math.max(1, track.modules.length)) * 100);
  const examRow = progress.find((r) => r.module_type === "final_exam");

  return (
    <AppShell user={user} activeLanguageName={`${track.countryNameEn} (${track.cityHub})`}>
      <div className="space-y-6">
        {activeModule ? (
          <WorldModulePlayer
            track={track}
            module={activeModule}
            difficulty={difficulty}
            savedDraft={drafts[activeModule.id]}
            onClose={() => {
              setActiveModule(null);
              loadCountry();
            }}
            onCompleted={handleCompleteModule}
          />
        ) : (
          <>
            {/* Country Hero Banner */}
            <div className="lingora-card overflow-hidden shadow-elevated">
              <div className="grid grid-cols-5 h-1.5">
                <div className="bg-brand-primary" />
                <div className="bg-brand-secondary" />
                <div className="bg-brand-mint" />
                <div className="bg-brand-amber" />
                <div className="bg-brand-pink" />
              </div>
              <div className="p-6 sm:p-8 space-y-5">
                <Link
                  href="/world-map"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-muted hover:text-brand-primary"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>กลับไปหน้าแผนที่โลก (World Map)</span>
                </Link>

                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  <div className="flex items-start gap-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-brand-border bg-brand-bg text-4xl shadow-sm">
                      {track.flag}
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="violet" className="font-mono">
                          {track.cefrRange}
                        </Badge>
                        <span className="text-xs font-semibold text-brand-muted">
                          {track.cityHub} · {track.regionLabel}
                        </span>
                      </div>
                      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-brand-text">
                        {track.countryNameTh} ({track.countryNameEn})
                      </h1>
                      <p className="text-sm text-brand-muted max-w-2xl">{track.taglineTh}</p>
                    </div>
                  </div>

                  <div className="flex flex-col items-start lg:items-end gap-2 shrink-0">
                    <div className="text-xs font-semibold text-brand-muted">
                      ความคืบหน้า: <strong className="text-brand-text">{completedCount}/{track.modules.length}</strong> ({pct}%)
                    </div>
                    <Progress value={pct} className="w-52 h-2.5" indicatorClassName="bg-brand-primary" />
                    <div className="flex flex-wrap gap-1.5">
                      {(["bronze", "silver", "gold", "diamond"] as WorldMedalTier[]).map((tier) => {
                        const earned = medals.includes(tier);
                        return (
                          <span
                            key={tier}
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase border ${
                              earned
                                ? "border-brand-amber/40 bg-brand-amberSoft text-[#9A6B00]"
                                : "border-brand-border bg-brand-bg text-brand-muted opacity-55"
                            }`}
                          >
                            <Award className="h-3 w-3" /> {tier}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Cultural Insight Box */}
                <div className="rounded-2xl border border-brand-primary/15 bg-brand-primarySoft/45 px-4 py-3 text-xs sm:text-sm text-brand-text">
                  <strong className="text-brand-primary">💡 มุมมองวัฒนธรรมและการใช้ภาษา: </strong>
                  {track.culturalNoteTh}
                </div>
              </div>
            </div>

            {/* Adaptive Difficulty Selector */}
            <div className="lingora-card p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-muted">
                  <Zap className="h-3.5 w-3.5 text-brand-primary" />
                  <span>เลือกระดับความยากของบทเรียน (ระบบแนะนำ: {recommendedDiff.replace("_", " ")})</span>
                </div>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                {WORLD_DIFFICULTIES.map((d) => {
                  const active = difficulty === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setDifficulty(d.id)}
                      className={`rounded-xl border-2 p-3 text-left transition-all ${
                        active
                          ? `${d.colorClass} shadow-sm`
                          : "border-brand-border bg-white text-brand-text hover:bg-brand-bg"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold">{d.label}</span>
                        <span className="font-mono text-[10px] font-bold">{d.xpMultiplier}x XP</span>
                      </div>
                      <div className="text-[11px] opacity-85 mt-0.5">{d.labelTh} ({d.cefr})</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid lg:grid-cols-12 gap-6">
              {/* 7-Step Sequential Learning Path */}
              <div className="lg:col-span-8 space-y-3">
                <h2 className="text-base font-bold text-brand-text">
                  เส้นทางบทเรียนขั้นสูง 7 ลำดับ (Sequential Mastery Path)
                </h2>
                {track.modules.map((mod, idx) => {
                  const meta = MODULE_META[mod.type] || MODULE_META.vocabulary;
                  const Icon = meta.icon;
                  const row = completedMap.get(mod.id);
                  const isDone = Boolean(row);
                  const prevDone = idx === 0 || completedMap.has(track.modules[idx - 1].id);
                  // Keep modules clickable when previous is done OR for teaching preview; badge clearly marks recommended order
                  const isFinalLocked = mod.type === "final_exam" && completedCount < 3;

                  return (
                    <div
                      key={mod.id}
                      className={`lingora-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
                        isDone ? "border-l-4 border-l-brand-mint" : prevDone ? "border-l-4 border-l-brand-primary" : "opacity-90"
                      }`}
                    >
                      <div className="flex items-start gap-4">
                        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${meta.bg} ${meta.color}`}>
                          {isDone ? (
                            <CheckCircle2 className="h-5 w-5 text-brand-mint" />
                          ) : isFinalLocked ? (
                            <Lock className="h-5 w-5 text-brand-muted" />
                          ) : (
                            <Icon className="h-5 w-5" />
                          )}
                        </div>
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-mono font-bold text-brand-muted">
                              STEP {mod.order}/7
                            </span>
                            <Badge variant="neutral" className="text-[10px]">
                              {mod.titleEn}
                            </Badge>
                            {isDone && (
                              <Badge variant="mint" className="text-[10px]">
                                ผ่านแล้ว · {row?.accuracy_pct}%
                              </Badge>
                            )}
                            {drafts[mod.id] && !isDone && (
                              <Badge variant="amber" className="text-[10px]">
                                มีฉบับร่างค้างไว้
                              </Badge>
                            )}
                          </div>
                          <h3 className="text-sm sm:text-base font-bold text-brand-text">
                            {mod.titleTh}
                          </h3>
                          <p className="text-xs text-brand-muted">{mod.subtitleTh}</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                        <div className="text-right text-xs">
                          <div className="font-mono font-bold text-brand-primary">
                            +{mod.xpReward} XP
                          </div>
                          <div className="inline-flex items-center gap-1 text-brand-muted">
                            <Clock className="h-3 w-3" /> {mod.estimatedMinutes}m
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={isFinalLocked}
                          onClick={() => setActiveModule(mod)}
                          className={`py-2 px-4 text-xs ${
                            isFinalLocked
                              ? "rounded-xl border border-brand-border bg-brand-bg text-brand-muted cursor-not-allowed"
                              : isDone
                              ? "lingora-btn-secondary"
                              : "lingora-btn-primary"
                          }`}
                        >
                          <span>
                            {isFinalLocked
                              ? "ปลดล็อกเมื่อผ่าน 3 บทเรียน"
                              : isDone
                              ? "ทบทวนอีกครั้ง"
                              : "เข้าเรียน"}
                          </span>
                          {!isFinalLocked && <ArrowRight className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Right Column: Country Missions Board */}
              <div className="lg:col-span-4 space-y-4">
                <div className="lingora-card p-5 space-y-4">
                  <div className="flex items-center gap-2 text-sm font-bold text-brand-text">
                    <Trophy className="h-4 w-4 text-[#D97706]" />
                    <span>ภารกิจประจำประเทศ (Missions)</span>
                  </div>
                  <div className="space-y-3">
                    {track.missions.map((mission) => {
                      let achieved = false;
                      if (mission.requirementType === "complete_count") {
                        achieved = completedCount >= Number(mission.targetValue);
                      } else if (mission.requirementType === "complete_module") {
                        achieved = completedMap.has(String(mission.targetValue));
                      } else if (mission.requirementType === "exam_score") {
                        achieved = Boolean(examRow && examRow.accuracy_pct >= Number(mission.targetValue));
                      } else if (mission.requirementType === "medal") {
                        achieved = medals.includes(mission.targetValue as WorldMedalTier);
                      }

                      return (
                        <div
                          key={mission.id}
                          className={`rounded-xl border p-3.5 space-y-1 ${
                            achieved
                              ? "border-brand-mint/40 bg-brand-mintSoft/50"
                              : "border-brand-border bg-brand-bg/40"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-bold text-brand-text">
                              {mission.titleTh}
                            </span>
                            {achieved ? (
                              <CheckCircle2 className="h-4 w-4 text-brand-mint shrink-0" />
                            ) : (
                              <Badge variant="amber" className="font-mono text-[10px] shrink-0">
                                +{mission.xpBonus} XP
                              </Badge>
                            )}
                          </div>
                          <div className="text-[11px] text-brand-muted">{mission.titleEn}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
