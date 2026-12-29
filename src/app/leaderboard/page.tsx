"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check,
  Flame,
  Loader2,
  Pencil,
  Star,
  Trophy,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { AppShell } from "@/components/ui/AppShell";
import { AvatarEditor } from "@/components/profile/AvatarEditor";
import { PremiumMemberBadge, UserAvatar } from "@/components/profile/UserAvatar";
import { getMedalOption } from "@/lib/subscription/plans";
import {
  ensureClientUserSession,
  syncProgressToFirestore,
} from "@/lib/firebase/auth";
import { useI18n } from "@/lib/i18n/translations";
import type { FriendshipRecord, UserProfile } from "@/types/lingora";

interface LeaderboardEntry {
  rank: number;
  id: string;
  full_name: string;
  avatar_url: string | null;
  active_frame?: string;
  active_frame_image?: string | null;
  active_medal?: string;
  active_plan_code?: string;
  active_cefr_level: string;
  total_xp: number;
  weekly_xp: number;
  current_streak: number;
  language_name: string;
  isCurrentUser: boolean;
}

interface SuggestedLearner {
  id: string;
  full_name: string;
  avatar_url?: string | null;
  email: string;
  weekly_xp: number;
  active_cefr_level: string;
}

function PlayerAvatar({
  name,
  avatarUrl,
  frameId,
  frameImageUrl,
  sizeClass = "h-10 w-10 text-xs",
  fallbackBg = "bg-[#E6E3FB] text-[#5B4BD6]",
  ringClass = "ring-2 ring-white",
}: {
  name: string;
  avatarUrl?: string | null;
  frameId?: string | null;
  frameImageUrl?: string | null;
  sizeClass?: string;
  fallbackBg?: string;
  ringClass?: string;
}) {
  return (
    <UserAvatar
      name={name}
      src={avatarUrl}
      frameId={frameId}
      frameImageUrl={frameImageUrl}
      sizeClass={sizeClass}
      fallbackClassName={fallbackBg}
      className={frameId && frameId !== "none" ? "shadow-sm" : `${ringClass} shadow-sm`}
    />
  );
}

interface PodiumColumnProps {
  position: 1 | 2 | 3;
  entry: LeaderboardEntry | undefined;
  score: number;
  youBadge: string;
  onEditSelf: () => void;
}

function PodiumColumn({ position, entry, score, youBadge, onEditSelf }: PodiumColumnProps) {
  const isFirst = position === 1;
  const pillarBg = isFirst ? "bg-[#7D6CF6]" : "bg-[#E8825A]";
  const capBg = isFirst ? "bg-[#A396FA]" : "bg-[#F2A382]";
  const pillarHeight = isFirst
    ? "h-[176px] sm:h-[222px]"
    : position === 2
    ? "h-[138px] sm:h-[168px]"
    : "h-[128px] sm:h-[154px]";
  const avatarSize = isFirst
    ? "h-[68px] w-[68px] sm:h-[84px] sm:w-[84px] text-xl sm:text-2xl"
    : "h-[58px] w-[58px] sm:h-[72px] sm:w-[72px] text-lg sm:text-xl";
  const fallbackBg = isFirst
    ? "bg-[#DFE4D5] text-[#374151]"
    : position === 2
    ? "bg-[#E5E7EB] text-[#374151]"
    : "bg-[#FDEBC2] text-[#78350F]";

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, delay: isFirst ? 0.05 : position === 2 ? 0.12 : 0.18 }}
      className="flex min-w-0 flex-1 max-w-[176px] flex-col items-center"
    >
      {/* Avatar & Name */}
      <div className="flex w-full flex-col items-center">
        {entry ? (
          <div className="relative">
            <PlayerAvatar
              name={entry.full_name}
              avatarUrl={entry.avatar_url}
              frameId={entry.active_frame}
              frameImageUrl={entry.active_frame_image}
              sizeClass={avatarSize}
              fallbackBg={fallbackBg}
              ringClass="ring-4 ring-white"
            />
            {entry.isCurrentUser && (
              <button
                type="button"
                onClick={onEditSelf}
                title="แก้ไขชื่อ & รูปโปรไฟล์"
                className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#7D6CF6] text-white shadow-sm transition hover:scale-110"
              >
                <Pencil className="h-3 w-3" />
              </button>
            )}
          </div>
        ) : (
          <div
            className={`${avatarSize} rounded-full border-2 border-dashed border-[#CBD5E1] bg-white/80 flex items-center justify-center text-[11px] font-semibold text-[#94A3B8]`}
          >
            ว่าง
          </div>
        )}

        <div className="mt-2.5 w-full px-1 text-center">
          <div
            className={`truncate text-xs sm:text-sm font-bold ${
              entry ? "text-[#1E2433]" : "text-[#94A3B8]"
            }`}
            title={entry?.full_name || "รอผู้เล่น"}
          >
            {entry && entry.active_medal && entry.active_medal !== "none"
              ? `${getMedalOption(entry.active_medal).emoji} `
              : ""}
            {entry ? entry.full_name : "รอผู้เล่น"}
          </div>
          {entry && (
            <div className="mt-0.5 flex flex-wrap items-center justify-center gap-1">
              <PremiumMemberBadge activePlanCode={entry.active_plan_code} compact />
              {entry.isCurrentUser && (
                <span className="inline-block rounded-full bg-[#7D6CF6]/10 px-2 py-0.5 text-[10px] font-bold text-[#6552E5]">
                  {youBadge}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Podium Pillar with overlapping Star + XP white badge */}
      <div
        className={`relative mt-9 w-full ${pillarHeight} rounded-t-[24px] sm:rounded-t-[28px] overflow-visible transition-all ${
          entry ? pillarBg : "bg-[#E2E8F0]/70"
        }`}
      >
        {/* Lighter beveled top cap (matches reference image) */}
        <div
          className={`absolute inset-x-0 top-0 h-4 sm:h-5 rounded-t-[24px] sm:rounded-t-[28px] ${
            entry ? capBg : "bg-[#E2E8F0]"
          }`}
        />

        {/* Overlapping white circular Star + Score badge */}
        <div className="absolute left-1/2 -top-7 sm:-top-[30px] -translate-x-1/2 z-10 flex h-[54px] w-[54px] sm:h-[60px] sm:w-[60px] flex-col items-center justify-center rounded-full bg-white shadow-[0_6px_18px_rgba(30,36,51,0.12)] ring-1 ring-black/[0.03]">
          <span
            className={`flex h-5 w-5 sm:h-6 sm:w-6 items-center justify-center rounded-full ${
              entry
                ? "bg-gradient-to-b from-[#FFCE4A] to-[#F59223] shadow-sm"
                : "bg-[#CBD5E1]"
            }`}
          >
            <Star className="h-3 w-3 sm:h-3.5 sm:w-3.5 fill-white text-white" />
          </span>
          <span
            className={`mt-0.5 font-mono text-[11px] sm:text-xs font-extrabold leading-none tabular-nums ${
              entry ? "text-[#1E2433]" : "text-[#94A3B8]"
            }`}
          >
            {entry ? score.toLocaleString() : "—"}
          </span>
        </div>

        {/* Big centered white rank numeral */}
        <div className="absolute inset-0 flex items-center justify-center pt-6">
          <span
            className={`text-[58px] sm:text-[82px] font-black leading-none select-none tracking-tight ${
              entry ? "text-white" : "text-white/90"
            }`}
          >
            {position}
          </span>
        </div>
      </div>
    </motion.div>
  );
}

export default function LeaderboardPage() {
  const router = useRouter();
  const { t } = useI18n();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [scope, setScope] = useState<"weekly" | "global" | "friends">("weekly");
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [notice, setNotice] = useState("");
  const [friendships, setFriendships] = useState<Array<FriendshipRecord & { direction: string; peer?: { id: string; full_name: string; avatar_url?: string | null; weekly_xp?: number } | null }>>([]);
  const [suggested, setSuggested] = useState<SuggestedLearner[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteFeedback, setInviteFeedback] = useState("");
  const [loading, setLoading] = useState(true);

  // Quick Profile Edit Modal state
  const [editOpen, setEditOpen] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [draftAvatar, setDraftAvatar] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [editError, setEditError] = useState("");
  const [editSuccess, setEditSuccess] = useState("");

  const loadFriends = useCallback(async () => {
    const res = await fetch("/api/friends", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setFriendships(data.friendships || []);
      setSuggested(data.suggestedLearners || []);
    }
  }, []);

  const loadLeaderboard = useCallback(
    async (activeScope: "weekly" | "global" | "friends") => {
      setLoading(true);
      setNotice("");
      try {
        const res = await fetch(`/api/leaderboard?scope=${activeScope}`, {
          cache: "no-store",
        });
        const d = await res.json();
        setEntries(d.entries || []);
        if (d.notice) setNotice(d.notice);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    ensureClientUserSession().then((resolvedUser) => {
      if (!resolvedUser) {
        router.replace("/login?next=/leaderboard");
        return;
      }
      setUser(resolvedUser);
      setDraftName(resolvedUser.full_name || "");
      setDraftAvatar(resolvedUser.avatar_url || null);
      loadFriends();
    });
  }, [router, loadFriends]);

  useEffect(() => {
    if (!user) return;
    loadLeaderboard(scope);
  }, [user, scope, loadLeaderboard]);

  function openEditModal() {
    if (!user) return;
    setDraftName(user.full_name || "");
    setDraftAvatar(user.avatar_url || null);
    setEditError("");
    setEditSuccess("");
    setEditOpen(true);
  }

  async function handleSaveQuickProfile(e: React.FormEvent) {
    e.preventDefault();
    const cleanedName = draftName.trim();
    if (cleanedName.length < 2) {
      setEditError("กรุณากรอกชื่ออย่างน้อย 2 ตัวอักษร");
      return;
    }
    setSavingProfile(true);
    setEditError("");
    setEditSuccess("");
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: cleanedName,
          avatarUrl: draftAvatar,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setEditError(json.error || "บันทึกข้อมูลไม่สำเร็จ");
        return;
      }
      if (json.user) {
        setUser(json.user);
        syncProgressToFirestore(json.user).catch(() => {});
        setEditSuccess("บันทึกชื่อและรูปโปรไฟล์เรียบร้อยแล้ว!");
        await Promise.all([loadLeaderboard(scope), loadFriends()]);
        setTimeout(() => {
          setEditOpen(false);
          setEditSuccess("");
        }, 650);
      }
    } catch {
      setEditError("เกิดข้อผิดพลาดในการเชื่อมต่อ กรุณาลองอีกครั้ง");
    } finally {
      setSavingProfile(false);
    }
  }

  async function sendInvite(emailToInvite: string) {
    setInviteFeedback("");
    const res = await fetch("/api/friends", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: emailToInvite }),
    });
    const data = await res.json();
    if (!res.ok) {
      setInviteFeedback(data.error || "Unable to send invitation.");
      return;
    }
    setInviteEmail("");
    setInviteFeedback(t("lb.inviteSent", { name: data.targetName }));
    loadFriends();
  }

  async function respondFriendship(
    friendshipId: string,
    action: "accept" | "decline" | "remove"
  ) {
    const res = await fetch("/api/friends", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ friendshipId, action }),
    });
    if (res.ok) {
      loadFriends();
      if (scope === "friends") {
        await loadLeaderboard("friends");
      }
    }
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-brand-bg flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand-primary" />
      </div>
    );
  }

  const getScore = (entry: LeaderboardEntry | undefined) =>
    entry ? (scope === "global" ? entry.total_xp : entry.weekly_xp) : 0;

  const first = entries[0];
  const second = entries[1];
  const third = entries[2];
  const restEntries = entries.slice(3);

  return (
    <AppShell user={user}>
      <div className="space-y-6 overflow-x-clip">
        {/* Header — wraps cleanly with zero horizontal overflow */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-brand-primary">
              {t("lb.tag")}
            </span>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-brand-text">
              {t("lb.title")}
            </h1>
            <p className="mt-1 text-sm text-brand-muted">
              {t("lb.subtitle")} · แสดงเฉพาะผู้เล่นจริงที่เข้ามาเรียนใน Lingora
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={openEditModal}
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border bg-white px-3.5 py-2 text-xs font-semibold text-brand-text shadow-sm transition hover:border-brand-primary/40 hover:bg-brand-primarySoft/60 hover:text-brand-primary"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>แก้ไขชื่อ &amp; รูปโปรไฟล์</span>
            </button>

            <div className="inline-flex flex-wrap rounded-xl border border-brand-border bg-white p-1 shadow-sm">
              {(["weekly", "global", "friends"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setScope(tab)}
                  className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    scope === tab
                      ? "bg-brand-primary text-white shadow-sm"
                      : "text-brand-muted hover:text-brand-text"
                  }`}
                >
                  {tab === "weekly"
                    ? t("lb.weekly")
                    : tab === "global"
                    ? t("lb.global")
                    : t("lb.friends")}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Podium + Ranked List */}
          <div className="min-w-0 lg:col-span-8 lingora-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-border px-5 sm:px-6 py-4">
              <div className="flex items-center gap-2 text-sm font-bold text-brand-text">
                <Trophy className="h-4 w-4 text-brand-warning shrink-0" />
                <span>
                  {scope === "weekly"
                    ? t("lb.weekly")
                    : scope === "global"
                    ? t("lb.global")
                    : t("lb.friends")}{" "}
                  {t("lb.standingsSuffix")}
                </span>
                <span className="rounded-full bg-brand-bg px-2 py-0.5 font-mono text-[11px] font-semibold text-brand-muted">
                  {entries.length} คน
                </span>
              </div>
              <span className="text-xs text-brand-muted">
                {t("lb.visibility")}{" "}
                {user.privacy_show_on_leaderboard ? t("lb.public") : t("lb.private")}
              </span>
            </div>

            {notice ? (
              <div className="p-8 text-center text-sm text-brand-muted">{notice}</div>
            ) : loading ? (
              <div className="p-16 flex justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-brand-primary" />
              </div>
            ) : entries.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <div className="text-sm font-semibold text-brand-text">
                  {t("lb.noEntries")}
                </div>
                <p className="text-xs text-brand-muted">
                  เริ่มทำบทเรียนเพื่อสะสม XP และขึ้นแท่นอันดับ 1 ของผู้เล่นจริง
                </p>
              </div>
            ) : (
              <div>
                {/* Top-3 Podium Stage (Matches user reference image) */}
                <div className="bg-[#F8F9FB] px-3 pt-8 sm:px-8 sm:pt-10 border-b border-brand-border/70">
                  <div className="mx-auto flex max-w-[540px] items-end justify-center gap-2.5 sm:gap-5">
                    <PodiumColumn
                      position={2}
                      entry={second}
                      score={getScore(second)}
                      youBadge={t("lb.youBadge")}
                      onEditSelf={openEditModal}
                    />
                    <PodiumColumn
                      position={1}
                      entry={first}
                      score={getScore(first)}
                      youBadge={t("lb.youBadge")}
                      onEditSelf={openEditModal}
                    />
                    <PodiumColumn
                      position={3}
                      entry={third}
                      score={getScore(third)}
                      youBadge={t("lb.youBadge")}
                      onEditSelf={openEditModal}
                    />
                  </div>
                </div>

                {/* Summary strip for Top 3 details (language, CEFR, streak) */}
                <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-brand-border bg-white border-b border-brand-border">
                  {[first, second, third].map((entry, idx) =>
                    entry ? (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between gap-2 px-4 py-2.5 text-xs"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-bold text-white ${
                              idx === 0 ? "bg-[#7D6CF6]" : "bg-[#E8825A]"
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <span className="truncate font-medium text-brand-muted">
                            {entry.language_name} · {entry.active_cefr_level}
                          </span>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 font-mono font-semibold text-[#B97A09]">
                          <Flame className="h-3.5 w-3.5 text-brand-warning" />
                          {entry.current_streak}
                          {t("common.daysShort")}
                        </span>
                      </div>
                    ) : null
                  )}
                </div>

                {/* Ranked list #4+ */}
                {restEntries.length > 0 && (
                  <div className="divide-y divide-brand-border bg-white">
                    {restEntries.map((entry) => (
                      <div
                        key={entry.id}
                        className={`flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 transition-colors ${
                          entry.isCurrentUser ? "bg-[#7D6CF6]/[0.06]" : "hover:bg-brand-bg/50"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-bg font-mono text-xs font-bold text-brand-muted">
                            #{entry.rank}
                          </span>
                          <PlayerAvatar
                            name={entry.full_name}
                            avatarUrl={entry.avatar_url}
                            frameId={entry.active_frame}
                            frameImageUrl={entry.active_frame_image}
                            sizeClass="h-10 w-10 text-xs"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 text-sm font-bold text-brand-text">
                              <span className="truncate">
                                {entry.active_medal && entry.active_medal !== "none"
                                  ? `${getMedalOption(entry.active_medal).emoji} `
                                  : ""}
                                {entry.full_name}
                              </span>
                              <PremiumMemberBadge activePlanCode={entry.active_plan_code} compact />
                              {entry.isCurrentUser && (
                                <span className="shrink-0 rounded-full bg-[#7D6CF6]/10 px-2 py-0.5 text-[10px] font-bold text-[#6552E5]">
                                  {t("lb.youBadge")}
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-brand-muted truncate">
                              {entry.language_name} · CEFR {entry.active_cefr_level}
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-3 sm:gap-5 text-xs">
                          <span className="hidden sm:inline-flex items-center gap-1 font-mono text-brand-muted">
                            <Flame className="h-3.5 w-3.5 text-brand-warning" />
                            {entry.current_streak}
                            {t("common.daysShort")}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-brand-amberSoft/70 px-2.5 py-1 font-mono text-xs font-bold text-[#B97A09]">
                            <Star className="h-3 w-3 fill-[#F59223] text-[#F59223]" />
                            {getScore(entry).toLocaleString()} XP
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {entries.length < 3 && (
                  <div className="bg-white px-6 py-4 text-center text-xs text-brand-muted">
                    ชวนเพื่อนมาสมัครและเริ่มเรียนด้วยกันเพื่อเติมเต็มโพเดียมอันดับ 1–3!
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Sidebar: Invite & Friends */}
          <div className="min-w-0 lg:col-span-4 space-y-6">
            <div className="lingora-card p-5 space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-brand-text">
                <UserPlus className="h-4 w-4 text-brand-primary shrink-0" />
                <span>{t("lb.inviteTitle")}</span>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (inviteEmail.trim()) sendInvite(inviteEmail.trim());
                }}
                className="space-y-2.5"
              >
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="friend@email.com"
                  className="lingora-input w-full min-w-0"
                  required
                />
                <button
                  type="submit"
                  className="lingora-btn-primary w-full py-2 text-xs"
                >
                  {t("lb.sendInvite")}
                </button>
              </form>
              {inviteFeedback && (
                <p className="text-xs font-medium text-brand-primary break-words">
                  {inviteFeedback}
                </p>
              )}
            </div>

            <div className="lingora-card p-5 space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-brand-text">
                <Users className="h-4 w-4 text-brand-secondary shrink-0" />
                <span>{t("lb.connections")}</span>
              </div>

              {friendships.length === 0 ? (
                <p className="text-xs text-brand-muted">{t("lb.noConnections")}</p>
              ) : (
                <div className="space-y-3">
                  {friendships.map((f) => (
                    <div
                      key={f.id}
                      className="rounded-xl border border-brand-border p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <PlayerAvatar
                            name={f.peer?.full_name || "Learner"}
                            avatarUrl={f.peer?.avatar_url}
                            sizeClass="h-8 w-8 text-[11px]"
                          />
                          <span className="truncate text-xs font-bold text-brand-text">
                            {f.peer?.full_name || "Learner"}
                          </span>
                        </div>
                        <span className="shrink-0 font-mono text-[10px] uppercase text-brand-muted">
                          {f.status}
                        </span>
                      </div>
                      {f.status === "pending" && f.direction === "incoming" && (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => respondFriendship(f.id, "accept")}
                            className="inline-flex items-center gap-1 rounded-lg bg-brand-success px-2.5 py-1 text-[11px] font-semibold text-white"
                          >
                            <Check className="h-3 w-3" /> {t("lb.acceptBtn")}
                          </button>
                          <button
                            type="button"
                            onClick={() => respondFriendship(f.id, "decline")}
                            className="inline-flex items-center gap-1 rounded-lg border border-brand-border px-2.5 py-1 text-[11px] font-semibold text-brand-text"
                          >
                            <X className="h-3 w-3" /> {t("lb.declineBtn")}
                          </button>
                        </div>
                      )}
                      {f.status === "accepted" && (
                        <div className="flex items-center justify-between text-[11px] text-brand-muted">
                          <span>
                            {f.peer?.weekly_xp ?? 0} {t("lb.weeklyXpLabel")}
                          </span>
                          <button
                            type="button"
                            onClick={() => respondFriendship(f.id, "remove")}
                            className="text-brand-danger hover:underline"
                          >
                            {t("lb.removeBtn")}
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {suggested.length > 0 && (
                <div className="border-t border-brand-border pt-3 space-y-2.5">
                  <div className="text-xs font-semibold text-brand-muted">
                    {t("lb.suggested")}
                  </div>
                  {suggested.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <PlayerAvatar
                          name={s.full_name}
                          avatarUrl={s.avatar_url}
                          sizeClass="h-8 w-8 text-[11px]"
                        />
                        <div className="min-w-0">
                          <div className="truncate font-semibold text-brand-text">
                            {s.full_name}
                          </div>
                          <div className="text-[11px] text-brand-muted">
                            CEFR {s.active_cefr_level} · {s.weekly_xp} XP
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => sendInvite(s.email)}
                        className="shrink-0 rounded-lg border border-brand-border px-2.5 py-1 text-[11px] font-semibold text-brand-primary hover:bg-brand-bg"
                      >
                        {t("lb.inviteBtn")}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Profile Name & Avatar Modal */}
      <AnimatePresence>
        {editOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-brand-text/40 backdrop-blur-[2px]"
              onClick={() => !savingProfile && setEditOpen(false)}
            />
            <motion.form
              onSubmit={handleSaveQuickProfile}
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.18 }}
              className="relative z-10 w-full max-w-md rounded-2xl border border-brand-border bg-white p-6 shadow-elevated space-y-5"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-brand-text">
                    แก้ไขชื่อ &amp; รูปโปรไฟล์
                  </h2>
                  <p className="text-xs text-brand-muted">
                    อัปเดตทันทีบนกระดานอันดับและแถบเมนู
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  disabled={savingProfile}
                  className="rounded-lg p-1.5 text-brand-muted hover:bg-brand-bg hover:text-brand-text"
                  aria-label="Close modal"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="rounded-2xl border border-brand-border bg-brand-bg/50 p-4">
                <AvatarEditor
                  name={draftName || user.full_name}
                  value={draftAvatar}
                  onChange={setDraftAvatar}
                  size="md"
                  compact
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-brand-text mb-1.5">
                  ชื่อที่แสดง (Display Name)
                </label>
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  minLength={2}
                  maxLength={80}
                  required
                  className="lingora-input w-full"
                  placeholder="กรอกชื่อที่ต้องการแสดง"
                />
              </div>

              {editError && (
                <p className="text-xs font-semibold text-brand-danger">
                  {editError}
                </p>
              )}
              {editSuccess && (
                <p className="text-xs font-semibold text-brand-success">
                  {editSuccess}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  disabled={savingProfile}
                  className="rounded-xl border border-brand-border bg-white px-4 py-2 text-xs font-semibold text-brand-text hover:bg-brand-bg"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="lingora-btn-primary px-5 py-2 text-xs"
                >
                  {savingProfile && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>บันทึกการเปลี่ยนแปลง</span>
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </AppShell>
  );
}
