"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Check, Flame, Loader2, Trophy, UserPlus, Users, X } from "lucide-react";
import { AppShell } from "@/components/ui/AppShell";
import { useI18n } from "@/lib/i18n/translations";
import type { FriendshipRecord, UserProfile } from "@/types/lingora";

interface LeaderboardEntry {
  rank: number;
  id: string;
  full_name: string;
  active_cefr_level: string;
  total_xp: number;
  weekly_xp: number;
  current_streak: number;
  language_name: string;
  isCurrentUser: boolean;
}

export default function LeaderboardPage() {
  const router = useRouter();
  const { t } = useI18n();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [scope, setScope] = useState<"weekly" | "global" | "friends">("weekly");
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [notice, setNotice] = useState("");
  const [friendships, setFriendships] = useState<Array<FriendshipRecord & { direction: string }>>([]);
  const [suggested, setSuggested] = useState<Array<{ id: string; full_name: string; email: string; weekly_xp: number; active_cefr_level: string }>>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteFeedback, setInviteFeedback] = useState("");
  const [loading, setLoading] = useState(true);

  const loadFriends = useCallback(async () => {
    const res = await fetch("/api/friends");
    if (res.ok) {
      const data = await res.json();
      setFriendships(data.friendships || []);
      setSuggested(data.suggestedLearners || []);
    }
  }, []);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (!d.user) {
          router.replace("/login");
          return;
        }
        setUser(d.user);
        loadFriends();
      });
  }, [router, loadFriends]);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    setNotice("");
    fetch(`/api/leaderboard?scope=${scope}`)
      .then((r) => r.json())
      .then((d) => {
        setEntries(d.entries || []);
        if (d.notice) setNotice(d.notice);
      })
      .finally(() => setLoading(false));
  }, [user, scope]);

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

  async function respondFriendship(friendshipId: string, action: "accept" | "decline" | "remove") {
    const res = await fetch("/api/friends", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ friendshipId, action }),
    });
    if (res.ok) {
      loadFriends();
      if (scope === "friends") {
        const lb = await fetch("/api/leaderboard?scope=friends").then((r) => r.json());
        setEntries(lb.entries || []);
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

  return (
    <AppShell user={user}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-brand-primary">
              {t("lb.tag")}
            </span>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-brand-text">
              {t("lb.title")}
            </h1>
            <p className="mt-1 text-sm text-brand-muted">
              {t("lb.subtitle")}
            </p>
          </div>
          <div className="inline-flex rounded-lg border border-brand-border bg-white p-1">
            {(["weekly", "global", "friends"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setScope(tab)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
                  scope === tab
                    ? "bg-brand-primary text-white"
                    : "text-brand-muted hover:text-brand-text"
                }`}
              >
                {tab === "weekly" ? t("lb.weekly") : tab === "global" ? t("lb.global") : t("lb.friends")}
              </button>
            ))}
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          {/* Standings Table */}
          <div className="lg:col-span-8 lingora-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-brand-border px-6 py-4">
              <div className="flex items-center gap-2 text-sm font-bold text-brand-text">
                <Trophy className="h-4 w-4 text-brand-warning" />
                <span className="capitalize">
                  {scope === "weekly" ? t("lb.weekly") : scope === "global" ? t("lb.global") : t("lb.friends")} {t("lb.standingsSuffix")}
                </span>
              </div>
              <span className="text-xs text-brand-muted">
                {t("lb.visibility")} {user.privacy_show_on_leaderboard ? t("lb.public") : t("lb.private")}
              </span>
            </div>

            {notice ? (
              <div className="p-8 text-center text-sm text-brand-muted">{notice}</div>
            ) : loading ? (
              <div className="p-12 flex justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-brand-primary" />
              </div>
            ) : entries.length === 0 ? (
              <div className="p-8 text-center text-sm text-brand-muted">
                {t("lb.noEntries")}
              </div>
            ) : (
              <div className="divide-y divide-brand-border">
                {entries.map((entry) => (
                  <div
                    key={entry.id}
                    className={`flex items-center justify-between gap-4 px-6 py-4 ${
                      entry.isCurrentUser ? "bg-brand-primary/5" : ""
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <span
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-xl font-mono text-xs font-bold ${
                          entry.rank === 1
                            ? "bg-brand-amberSoft text-[#B97A09] border border-brand-amber/40"
                            : entry.rank === 2
                            ? "bg-brand-secondarySoft text-brand-secondary border border-brand-secondary/30"
                            : entry.rank === 3
                            ? "bg-brand-mintSoft text-brand-mint border border-brand-mint/30"
                            : "bg-brand-bg text-brand-muted"
                        }`}
                      >
                        #{entry.rank}
                      </span>
                      <div>
                        <div className="text-sm font-bold text-brand-text">
                          {entry.full_name}{" "}
                          {entry.isCurrentUser && (
                            <span className="ml-1 text-xs font-semibold text-brand-primary">{t("lb.youBadge")}</span>
                          )}
                        </div>
                        <div className="text-xs text-brand-muted">
                          {entry.language_name} · CEFR {entry.active_cefr_level}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-5 text-xs">
                      <span className="inline-flex items-center gap-1 font-mono text-brand-muted">
                        <Flame className="h-3.5 w-3.5 text-brand-warning" />
                        {entry.current_streak}{t("common.daysShort")}
                      </span>
                      <span className="font-mono text-sm font-bold text-brand-text">
                        {(scope === "global" ? entry.total_xp : entry.weekly_xp).toLocaleString()} XP
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Friends & Invitations */}
          <div className="lg:col-span-4 space-y-6">
            <div className="lingora-card p-5 space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-brand-text">
                <UserPlus className="h-4 w-4 text-brand-primary" />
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
                  placeholder="learner@lingora.app"
                  className="lingora-input"
                  required
                />
                <button type="submit" className="lingora-btn-primary w-full py-2 text-xs">
                  {t("lb.sendInvite")}
                </button>
              </form>
              {inviteFeedback && (
                <p className="text-xs font-medium text-brand-primary">{inviteFeedback}</p>
              )}
            </div>

            <div className="lingora-card p-5 space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-brand-text">
                <Users className="h-4 w-4 text-brand-secondary" />
                <span>{t("lb.connections")}</span>
              </div>

              {friendships.length === 0 ? (
                <p className="text-xs text-brand-muted">{t("lb.noConnections")}</p>
              ) : (
                <div className="space-y-3">
                  {friendships.map((f) => (
                    <div key={f.id} className="rounded-lg border border-brand-border p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-brand-text">
                          {f.peer?.full_name || "Learner"}
                        </span>
                        <span className="font-mono text-[11px] uppercase text-brand-muted">
                          {f.status}
                        </span>
                      </div>
                      {f.status === "pending" && f.direction === "incoming" && (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => respondFriendship(f.id, "accept")}
                            className="inline-flex items-center gap-1 rounded bg-brand-success px-2.5 py-1 text-[11px] font-semibold text-white"
                          >
                            <Check className="h-3 w-3" /> {t("lb.acceptBtn")}
                          </button>
                          <button
                            type="button"
                            onClick={() => respondFriendship(f.id, "decline")}
                            className="inline-flex items-center gap-1 rounded border border-brand-border px-2.5 py-1 text-[11px] font-semibold text-brand-text"
                          >
                            <X className="h-3 w-3" /> {t("lb.declineBtn")}
                          </button>
                        </div>
                      )}
                      {f.status === "accepted" && (
                        <div className="flex items-center justify-between text-[11px] text-brand-muted">
                          <span>{f.peer?.weekly_xp ?? 0} {t("lb.weeklyXpLabel")}</span>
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
                <div className="border-t border-brand-border pt-3 space-y-2">
                  <div className="text-xs font-semibold text-brand-muted">{t("lb.suggested")}</div>
                  {suggested.map((s) => (
                    <div key={s.id} className="flex items-center justify-between text-xs">
                      <div>
                        <div className="font-semibold text-brand-text">{s.full_name}</div>
                        <div className="text-[11px] text-brand-muted">CEFR {s.active_cefr_level}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => sendInvite(s.email)}
                        className="rounded border border-brand-border px-2.5 py-1 text-[11px] font-semibold text-brand-primary hover:bg-brand-bg"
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
    </AppShell>
  );
}
