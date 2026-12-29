"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Search, Shield, ShieldAlert, ShieldCheck, Sparkles, Trash2 } from "lucide-react";
import { AdventureCurriculumManager } from "@/components/admin/AdventureCurriculumManager";
import { ListeningStudioManager } from "@/components/admin/ListeningStudioManager";
import { SubscriptionPaymentsManager } from "@/components/admin/SubscriptionPaymentsManager";
import { AppShell } from "@/components/ui/AppShell";
import { isSuperAdminEmail } from "@/lib/auth/super-admin";
import {
  ensureSuperAdminAndResolveFirebaseState,
  syncUserRoleInFirestore,
} from "@/lib/firebase/auth";
import { useI18n } from "@/lib/i18n/translations";
import type { CefrLevel, LearningCategory, UserProfile } from "@/types/lingora";

type AdminTab = "overview" | "adventure" | "listening-studio" | "subscriptions" | "users" | "curriculum" | "reports" | "leaderboard";

interface AdminUserRow {
  id: string;
  email: string;
  full_name: string;
  auth_provider?: string;
  firebase_uid?: string | null;
  role: "learner" | "admin";
  isAdmin?: boolean;
  active_cefr_level: string;
  total_xp: number;
  weekly_xp?: number;
  current_streak?: number;
  subscription_tier: "free" | "pro";
  is_suspended: number;
  language_name: string | null;
  language_code?: string | null;
  cefr_lessons_completed?: number;
  adventure_stages_completed?: number;
  adventure_xp?: number;
  adventure_breakdown?: Array<{
    languageCode: string;
    stagesCount: number;
    xpEarned: number;
  }>;
}

interface AdminReport {
  id: string;
  reporter_name: string;
  reporter_email: string;
  target_type: string;
  target_id: string;
  reason: string;
  details: string;
  status: "open" | "reviewing" | "resolved" | "dismissed";
  created_at: string;
}

export default function AdminPage() {
  const router = useRouter();
  const { t } = useI18n();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [tab, setTab] = useState<AdminTab>("overview");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState<"success" | "error">("success");

  // Overview
  const [stats, setStats] = useState<Record<string, number>>({});
  const [langDist, setLangDist] = useState<Array<{ name: string; code: string; learners: number }>>([]);

  // Users
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [userSearch, setUserSearch] = useState("");

  // Curriculum
  const [languages, setLanguages] = useState<Array<{ id: string; code: string; name: string; native_name: string; is_active: number }>>([]);
  const [levels, setLevels] = useState<Array<{ id: string; code: string; name: string; description: string }>>([]);
  const [lessons, setLessons] = useState<Array<{ id: string; title: string; language_name: string; level_code: string; category: string; is_published: number; is_premium: number }>>([]);
  const [vocabularyList, setVocabularyList] = useState<Array<{ id: string; term: string; translation: string; phonetic: string; level_code: string; language_name: string }>>([]);
  const [exercisesList, setExercisesList] = useState<Array<{ id: string; lesson_id: string; title: string; exercise_type: string; lesson_title: string; language_name: string }>>([]);
  const [vocabCount, setVocabCount] = useState(0);

  // Forms
  const [newLang, setNewLang] = useState({ code: "", name: "", nativeName: "", scriptName: "Latin", speechLocale: "it-IT" });
  const [newLesson, setNewLesson] = useState({
    languageId: "lang-en",
    levelCode: "A1" as CefrLevel,
    category: "vocabulary" as LearningCategory,
    title: "",
    summary: "",
    xpReward: 50,
    isPremium: false,
  });
  const [newVocab, setNewVocab] = useState({
    languageId: "lang-en",
    levelCode: "A1" as CefrLevel,
    term: "",
    phonetic: "",
    translation: "",
    exampleSentence: "",
    exampleTranslation: "",
  });
  const [newQuiz, setNewQuiz] = useState({
    lessonId: "lesson-en-1",
    title: "",
    exerciseType: "multiple_choice",
    prompt: "",
    correctAnswer: "",
    distractor1: "",
    distractor2: "",
    explanation: "",
  });

  // Reports
  const [reports, setReports] = useState<AdminReport[]>([]);

  // Settings
  const [lbSettings, setLbSettings] = useState({
    weeklyResetDay: "Monday",
    xpPerLessonBonus: 25,
    xpPerExercise: 10,
    streakMultiplierEnabled: true,
    globalBoardEnabled: true,
  });

  const loadAllAdminData = useCallback(async () => {
    const [ov, us, cur, rep, setRes] = await Promise.all([
      fetch("/api/admin/overview", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/admin/users", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/admin/curriculum", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/admin/reports", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/admin/settings", { cache: "no-store" }).then((r) => r.json()),
    ]);

    if (ov.stats) setStats(ov.stats);
    if (ov.languageDistribution) setLangDist(ov.languageDistribution);
    if (us.users) setUsers(us.users);
    if (cur.languages) setLanguages(cur.languages);
    if (cur.levels) setLevels(cur.levels);
    if (cur.lessons) {
      setLessons(cur.lessons);
      if (cur.lessons[0]) {
        setNewQuiz((q) => ({ ...q, lessonId: q.lessonId || cur.lessons[0].id }));
      }
    }
    if (cur.vocabulary) {
      setVocabularyList(cur.vocabulary);
      setVocabCount(cur.vocabulary.length);
    }
    if (cur.exercises) {
      setExercisesList(cur.exercises);
    }
    if (rep.reports) setReports(rep.reports);
    if (setRes.settings) {
      setLbSettings({
        weeklyResetDay: setRes.settings.weekly_reset_day,
        xpPerLessonBonus: setRes.settings.xp_per_lesson_bonus,
        xpPerExercise: setRes.settings.xp_per_exercise,
        streakMultiplierEnabled: Boolean(setRes.settings.streak_multiplier_enabled),
        globalBoardEnabled: Boolean(setRes.settings.global_board_enabled),
      });
    }
  }, []);

  useEffect(() => {
    let active = true;
    if (typeof window !== "undefined") {
      const urlTab = new URLSearchParams(window.location.search).get("tab");
      if (
        urlTab === "overview" ||
        urlTab === "adventure" ||
        urlTab === "listening-studio" ||
        urlTab === "subscriptions" ||
        urlTab === "users" ||
        urlTab === "curriculum" ||
        urlTab === "reports" ||
        urlTab === "leaderboard"
      ) {
        setTab(urlTab);
      }
    }

    async function verifyAdminAccess() {
      try {
        // Resolve BOTH backend SQLite session and latest Firebase/Firestore role before deciding access
        const [meRes, fbState] = await Promise.all([
          fetch("/api/auth/me", { cache: "no-store" })
            .then((r) => r.json())
            .catch(() => ({ user: null })),
          ensureSuperAdminAndResolveFirebaseState(),
        ]);

        if (!active) return;

        const resolvedUser: UserProfile | null = fbState.freshBackendUser || meRes?.user || null;
        if (!resolvedUser) {
          router.replace("/login?next=/admin");
          return;
        }

        const effectiveEmail = fbState.email || resolvedUser.email;
        const isSuperAdmin = isSuperAdminEmail(effectiveEmail);
        const isAdminAllowed =
          isSuperAdmin ||
          resolvedUser.role === "admin" ||
          resolvedUser.isAdmin === true ||
          fbState.firestoreIsAdmin;

        const hydratedUser: UserProfile = {
          ...resolvedUser,
          role: isAdminAllowed ? "admin" : resolvedUser.role,
          isAdmin: isAdminAllowed,
        };
        setUser(hydratedUser);

        if (!isAdminAllowed) {
          setForbidden(true);
          return;
        }

        setForbidden(false);
        await loadAllAdminData();
      } finally {
        if (active) setLoading(false);
      }
    }

    verifyAdminAccess();
    return () => {
      active = false;
    };
  }, [router, loadAllAdminData]);

  function selectTab(nextTab: AdminTab) {
    setTab(nextTab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", nextTab);
      window.history.replaceState({}, "", url.toString());
    }
  }

  function flashNotice(msg: string, type: "success" | "error" = "success") {
    setNoticeType(type);
    setNotice(msg);
    setTimeout(() => setNotice(""), 3500);
  }

  async function updateUser(
    payload: Record<string, unknown>,
    firebaseUid?: string | null
  ) {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      if (payload.role === "admin" || payload.role === "learner") {
        await syncUserRoleInFirestore(firebaseUid, payload.role);
      }
      flashNotice("User permissions updated.", "success");
      loadAllAdminData();
    } else {
      flashNotice(data.error || "Failed to update user permissions.", "error");
    }
  }

  async function createCurriculumItem(payload: Record<string, unknown>, successMsg: string) {
    const res = await fetch("/api/admin/curriculum", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok) {
      flashNotice(successMsg);
      loadAllAdminData();
      return true;
    }
    flashNotice(data.error || "Action failed.");
    return false;
  }

  async function patchCurriculum(payload: Record<string, unknown>, successMsg: string) {
    const res = await fetch("/api/admin/curriculum", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      flashNotice(successMsg, "success");
      loadAllAdminData();
    } else {
      flashNotice(data.error || "Update failed.", "error");
    }
  }

  async function deleteCurriculumItem(
    entity: "lesson" | "vocabulary" | "quiz",
    id: string,
    successMsg: string
  ) {
    const res = await fetch(
      `/api/admin/curriculum?entity=${encodeURIComponent(entity)}&id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      flashNotice(successMsg, "success");
      loadAllAdminData();
    } else {
      flashNotice(data.error || "Delete failed.", "error");
    }
  }

  async function updateReport(reportId: string, status: AdminReport["status"]) {
    const res = await fetch("/api/admin/reports", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reportId, status }),
    });
    if (res.ok) {
      flashNotice(`Report marked ${status}.`);
      loadAllAdminData();
    }
  }

  async function saveLeaderboardSettings(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(lbSettings),
    });
    if (res.ok) flashNotice("Leaderboard configuration saved.");
  }

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-brand-bg flex items-center justify-center p-6">
        <div className="lingora-card max-w-md w-full p-8 text-center space-y-3">
          <Loader2 className="h-7 w-7 animate-spin text-brand-primary mx-auto" />
          <h1 className="text-base font-bold text-brand-text">{t("admin.verifyingRole")}</h1>
          <p className="text-xs text-brand-muted">{t("admin.verifyingDesc")}</p>
        </div>
      </div>
    );
  }

  if (forbidden) {
    return (
      <AppShell user={user}>
        <div className="max-w-lg mx-auto mt-12 lingora-card p-8 text-center space-y-4">
          <ShieldAlert className="h-10 w-10 text-brand-danger mx-auto" />
          <h1 className="text-xl font-bold text-brand-text">{t("admin.accessRequiredTitle")}</h1>
          <p className="text-sm text-brand-muted">{t("admin.accessRequiredDesc")}</p>
          <p className="text-xs font-mono text-brand-muted bg-brand-bg rounded-lg px-3 py-2">
            {t("admin.signedInAs")} <span className="font-bold text-brand-text">{user.email}</span> ({user.role})
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link href="/dashboard" className="lingora-btn-primary">
              {t("admin.backDashboard")}
            </Link>
            <Link href="/login" className="lingora-btn-secondary">
              {t("admin.switchAccount")}
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell user={user}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-brand-primary">
              <ShieldCheck className="h-4 w-4" />
              <span>{t("admin.platformTag")}</span>
            </div>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-brand-text">
              {t("admin.title")}
            </h1>
          </div>

          {notice && (
            <div
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold ${
                noticeType === "error"
                  ? "border-brand-danger/30 bg-brand-danger/10 text-brand-danger"
                  : "border-brand-success/30 bg-brand-success/10 text-brand-success"
              }`}
            >
              {noticeType === "error" ? (
                <ShieldAlert className="h-4 w-4 shrink-0" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              )}
              <span>{notice}</span>
            </div>
          )}
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-brand-border pb-3">
          {(
            [
              { id: "overview", label: t("admin.tabOverview") },
              { id: "adventure", label: `🎮 ${t("admin.tabAdventure")}` },
              { id: "listening-studio", label: "🎧 Listening Studio" },
              { id: "subscriptions", label: "👑 สมาชิก & สลิป" },
              { id: "users", label: t("admin.tabUsers") },
              { id: "curriculum", label: t("admin.tabCurriculum") },
              { id: "reports", label: `${t("admin.tabReports")} (${reports.filter((r) => r.status === "open").length})` },
              { id: "leaderboard", label: t("admin.tabLeaderboard") },
            ] as const
          ).map((tItem) => (
            <button
              key={tItem.id}
              type="button"
              onClick={() => selectTab(tItem.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                tab === tItem.id
                  ? "bg-brand-primary text-white shadow-xs"
                  : "bg-white border border-brand-border text-brand-text hover:bg-brand-bg"
              }`}
            >
              {tItem.label}
            </button>
          ))}
        </div>

        {/* 1. OVERVIEW */}
        {tab === "overview" && (
          <div className="space-y-6">
            <div className="rounded-3xl border-2 border-brand-lime/50 bg-[#F4FDE8] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#3A8400]">
                  <Sparkles className="h-4 w-4" />
                  <span>ระบบจัดการหลักสูตรแผนที่ผจญภัย (7 Units x 8 ภาษา)</span>
                </div>
                <p className="text-xs text-brand-text">
                  เพิ่ม แก้ไข ลบ Unit ด่านย่อย และการ์ดคำศัพท์ พร้อมทดสอบฟังเสียง Import/Export JSON ได้ทันทีจากหน้า Admin CMS
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTab("adventure")}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-brand-lime border-b-4 border-brand-limeDark px-5 py-2.5 text-xs font-extrabold text-white shrink-0"
              >
                <span>เปิด Adventure CMS →</span>
              </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: "ผู้เรียนทั้งหมด (Total Users)", value: stats.usersCount ?? 0 },
                { label: "ด่านผจญภัยที่ผ่านแล้ว", value: stats.adventureStagesCompletedCount ?? 0 },
                { label: "ภาษาที่ปรับแต่งใน CMS", value: stats.customizedTracksCount ?? 0 },
                { label: "บทเรียน CEFR ที่ผ่านแล้ว", value: stats.completionsCount ?? 0 },
                { label: "Pro Subscribers", value: stats.activeProCount ?? 0 },
                { label: "Published CEFR Lessons", value: stats.lessonsCount ?? 0 },
                { label: "Vocabulary Entries", value: stats.vocabCount ?? vocabCount },
                { label: "Open Reports", value: stats.openReportsCount ?? 0 },
              ].map((stat) => (
                <div key={stat.label} className="lingora-card p-5">
                  <div className="text-xs text-brand-muted">{stat.label}</div>
                  <div className="mt-1.5 font-mono text-2xl font-bold text-brand-text">
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="lingora-card p-6 space-y-4">
              <h2 className="text-base font-bold text-brand-text">Active Learners by Language</h2>
              <div className="space-y-3">
                {langDist.map((row) => (
                  <div key={row.code} className="flex items-center justify-between text-sm">
                    <span className="font-medium text-brand-text">{row.name}</span>
                    <span className="font-mono text-xs font-semibold text-brand-primary">
                      {row.learners} learner(s)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 1B. ADVENTURE CURRICULUM MANAGER */}
        {tab === "adventure" && (
          <AdventureCurriculumManager
            onStatusNotice={flashNotice}
            onSavedCurriculum={loadAllAdminData}
          />
        )}

        {/* 1C. VOCABULARY LISTENING STUDIO MANAGER */}
        {tab === "listening-studio" && (
          <ListeningStudioManager onStatusNotice={flashNotice} />
        )}

        {/* 1D. SUBSCRIPTIONS & PAYMENT ORDERS */}
        {tab === "subscriptions" && (
          <SubscriptionPaymentsManager
            users={users}
            onStatusNotice={flashNotice}
            onUpdated={loadAllAdminData}
          />
        )}

        {/* 2. USERS & SUBSCRIPTIONS */}
        {tab === "users" && (
          <div className="space-y-4">
            <div className="lingora-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-brand-text">
                  ผู้เรียนทั้งหมด & สรุปคะแนน XP / ด่านที่ผ่าน ({users.length} บัญชี)
                </h2>
                <p className="text-xs text-brand-muted">
                  ดูยอด XP ความคืบหน้ารายภาษา สถิติบทเรียน CEFR และจัดการสิทธิ์บัญชีผู้ใช้
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="h-4 w-4 text-brand-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="ค้นหาชื่อหรืออีเมลผู้เรียน..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="lingora-input pl-9 text-xs"
                />
              </div>
            </div>

            <div className="lingora-card overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-brand-border bg-brand-bg/60 text-brand-muted uppercase">
                  <tr>
                    <th className="px-4 py-3">Learner & Auth</th>
                    <th className="px-4 py-3">Active Track</th>
                    <th className="px-4 py-3">Progress (Stages / Lessons)</th>
                    <th className="px-4 py-3">Total XP & Streak</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Plan</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border">
                  {users
                    .filter((u) => {
                      const q = userSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        u.full_name.toLowerCase().includes(q) ||
                        u.email.toLowerCase().includes(q)
                      );
                    })
                    .map((u) => (
                      <tr key={u.id}>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-brand-text">{u.full_name}</span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                u.auth_provider === "google"
                                  ? "bg-[#E8F7FF] text-[#0C6E9E]"
                                  : "bg-brand-bg text-brand-muted"
                              }`}
                            >
                              {u.auth_provider || "email"}
                            </span>
                          </div>
                          <div className="text-brand-muted">{u.email}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          {u.language_name || "—"} ({u.active_cefr_level})
                        </td>
                        <td className="px-4 py-3.5 space-y-1">
                          <div className="font-semibold text-brand-text">
                            🎮 {u.adventure_stages_completed ?? 0} ด่าน · 📖 {u.cefr_lessons_completed ?? 0} บทเรียน
                          </div>
                          {u.adventure_breakdown && u.adventure_breakdown.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {u.adventure_breakdown.map((b) => (
                                <span
                                  key={b.languageCode}
                                  className="rounded-md bg-[#FFF7D6] border border-brand-gold/40 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#9A6B00]"
                                >
                                  {b.languageCode.toUpperCase()}: {b.stagesCount}ด่าน ({b.xpEarned}XP)
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-mono font-bold text-brand-primary">{u.total_xp} XP</div>
                          <div className="text-[11px] text-brand-muted">
                            🔥 {u.current_streak ?? 0}d streak
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                u.role === "admin" || isSuperAdminEmail(u.email)
                                  ? "bg-brand-secondary/15 text-brand-secondary"
                                  : "bg-brand-bg text-brand-muted"
                              }`}
                            >
                              <Shield className="h-3 w-3" />
                              {isSuperAdminEmail(u.email) ? "super admin" : u.role}
                            </span>
                            {!isSuperAdminEmail(u.email) ? (
                              <button
                                type="button"
                                onClick={() =>
                                  updateUser(
                                    {
                                      userId: u.id,
                                      role: u.role === "admin" ? "learner" : "admin",
                                    },
                                    u.firebase_uid
                                  )
                                }
                                className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors ${
                                  u.role === "admin"
                                    ? "border-brand-border bg-white text-brand-text hover:bg-brand-bg"
                                    : "border-brand-primary/30 bg-brand-primary/10 text-brand-primary hover:bg-brand-primary/20"
                                }`}
                              >
                                {u.role === "admin" ? "→ learner" : "→ admin"}
                              </button>
                            ) : (
                              <span className="text-[10px] font-medium text-brand-muted">
                                Protected
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <select
                            value={u.subscription_tier}
                            onChange={(e) =>
                              updateUser({ userId: u.id, subscriptionTier: e.target.value })
                            }
                            className="rounded border border-brand-border bg-white px-2 py-1 text-xs"
                          >
                            <option value="free">free</option>
                            <option value="pro">pro</option>
                          </select>
                        </td>
                        <td className="px-4 py-3.5">
                          <button
                            type="button"
                            onClick={() =>
                              updateUser({ userId: u.id, isSuspended: !Boolean(u.is_suspended) })
                            }
                            className={`rounded px-2.5 py-1 font-semibold ${
                              u.is_suspended
                                ? "bg-brand-danger/10 text-brand-danger"
                                : "bg-brand-success/10 text-brand-success"
                            }`}
                          >
                            {u.is_suspended ? "Suspended" : "Active"}
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. CURRICULUM, LANGUAGES, LEVELS, VOCABULARY & QUIZZES */}
        {tab === "curriculum" && (
          <div className="space-y-6">
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Create Lesson */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await createCurriculumItem(
                    { entity: "lesson", ...newLesson },
                    "Lesson created and published."
                  );
                  if (ok) setNewLesson((s) => ({ ...s, title: "", summary: "" }));
                }}
                className="lingora-card p-5 space-y-3"
              >
                <h2 className="text-sm font-bold text-brand-text">Create New Lesson</h2>
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={newLesson.languageId}
                    onChange={(e) => setNewLesson({ ...newLesson, languageId: e.target.value })}
                    className="lingora-input"
                  >
                    {languages.map((l) => (
                      <option key={l.id} value={l.id}>{l.name}</option>
                    ))}
                  </select>
                  <select
                    value={newLesson.levelCode}
                    onChange={(e) => setNewLesson({ ...newLesson, levelCode: e.target.value as CefrLevel })}
                    className="lingora-input"
                  >
                    {["A1", "A2", "B1", "B2", "C1", "C2"].map((lv) => (
                      <option key={lv} value={lv}>{lv}</option>
                    ))}
                  </select>
                  <select
                    value={newLesson.category}
                    onChange={(e) => setNewLesson({ ...newLesson, category: e.target.value as LearningCategory })}
                    className="lingora-input"
                  >
                    {["vocabulary", "grammar", "listening", "speaking", "reading", "writing"].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  placeholder="Lesson title"
                  value={newLesson.title}
                  onChange={(e) => setNewLesson({ ...newLesson, title: e.target.value })}
                  className="lingora-input"
                  required
                />
                <textarea
                  rows={2}
                  placeholder="Lesson summary"
                  value={newLesson.summary}
                  onChange={(e) => setNewLesson({ ...newLesson, summary: e.target.value })}
                  className="lingora-input"
                  required
                />
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-xs text-brand-text">
                    <input
                      type="checkbox"
                      checked={newLesson.isPremium}
                      onChange={(e) => setNewLesson({ ...newLesson, isPremium: e.target.checked })}
                    />
                    <span>Pro tier only</span>
                  </label>
                  <button type="submit" className="lingora-btn-primary py-2 text-xs">
                    Publish Lesson
                  </button>
                </div>
              </form>

              {/* Create Quiz Exercise */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await createCurriculumItem(
                    { entity: "quiz", ...newQuiz },
                    "Quiz exercise attached to lesson."
                  );
                  if (ok) {
                    setNewQuiz((q) => ({
                      ...q,
                      title: "",
                      prompt: "",
                      correctAnswer: "",
                      distractor1: "",
                      distractor2: "",
                      explanation: "",
                    }));
                  }
                }}
                className="lingora-card p-5 space-y-3"
              >
                <h2 className="text-sm font-bold text-brand-text">Create Quiz Question</h2>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={newQuiz.lessonId}
                    onChange={(e) => setNewQuiz({ ...newQuiz, lessonId: e.target.value })}
                    className="lingora-input"
                  >
                    {lessons.map((ls) => (
                      <option key={ls.id} value={ls.id}>
                        {ls.language_name} {ls.level_code}: {ls.title}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newQuiz.exerciseType}
                    onChange={(e) => setNewQuiz({ ...newQuiz, exerciseType: e.target.value })}
                    className="lingora-input"
                  >
                    <option value="multiple_choice">Multiple choice</option>
                    <option value="fill_blank">Fill blank</option>
                    <option value="true_false">True or false</option>
                    <option value="translation">Translation</option>
                    <option value="quick_quiz">Quick Quiz</option>
                  </select>
                </div>
                <input
                  type="text"
                  placeholder="Exercise title"
                  value={newQuiz.title}
                  onChange={(e) => setNewQuiz({ ...newQuiz, title: e.target.value })}
                  className="lingora-input"
                  required
                />
                <input
                  type="text"
                  placeholder="Question prompt"
                  value={newQuiz.prompt}
                  onChange={(e) => setNewQuiz({ ...newQuiz, prompt: e.target.value })}
                  className="lingora-input"
                  required
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="Correct answer"
                    value={newQuiz.correctAnswer}
                    onChange={(e) => setNewQuiz({ ...newQuiz, correctAnswer: e.target.value })}
                    className="lingora-input"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Distractor 1"
                    value={newQuiz.distractor1}
                    onChange={(e) => setNewQuiz({ ...newQuiz, distractor1: e.target.value })}
                    className="lingora-input"
                  />
                  <input
                    type="text"
                    placeholder="Distractor 2"
                    value={newQuiz.distractor2}
                    onChange={(e) => setNewQuiz({ ...newQuiz, distractor2: e.target.value })}
                    className="lingora-input"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Feedback explanation"
                  value={newQuiz.explanation}
                  onChange={(e) => setNewQuiz({ ...newQuiz, explanation: e.target.value })}
                  className="lingora-input"
                  required
                />
                <div className="flex justify-end">
                  <button type="submit" className="lingora-btn-primary py-2 text-xs">
                    Add Quiz to Lesson
                  </button>
                </div>
              </form>

              {/* Add Vocabulary */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await createCurriculumItem(
                    { entity: "vocabulary", ...newVocab },
                    "Vocabulary item added."
                  );
                  if (ok) {
                    setNewVocab((v) => ({
                      ...v,
                      term: "",
                      phonetic: "",
                      translation: "",
                      exampleSentence: "",
                      exampleTranslation: "",
                    }));
                  }
                }}
                className="lingora-card p-5 space-y-3"
              >
                <h2 className="text-sm font-bold text-brand-text">Add Vocabulary Entry</h2>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={newVocab.languageId}
                    onChange={(e) => setNewVocab({ ...newVocab, languageId: e.target.value })}
                    className="lingora-input"
                  >
                    {languages.map((l) => (
                      <option key={l.id} value={l.id}>{l.name}</option>
                    ))}
                  </select>
                  <select
                    value={newVocab.levelCode}
                    onChange={(e) => setNewVocab({ ...newVocab, levelCode: e.target.value as CefrLevel })}
                    className="lingora-input"
                  >
                    {["A1", "A2", "B1", "B2", "C1", "C2"].map((lv) => (
                      <option key={lv} value={lv}>{lv}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Target word / phrase"
                    value={newVocab.term}
                    onChange={(e) => setNewVocab({ ...newVocab, term: e.target.value })}
                    className="lingora-input"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Phonetic / IPA"
                    value={newVocab.phonetic}
                    onChange={(e) => setNewVocab({ ...newVocab, phonetic: e.target.value })}
                    className="lingora-input"
                  />
                </div>
                <input
                  type="text"
                  placeholder="English translation"
                  value={newVocab.translation}
                  onChange={(e) => setNewVocab({ ...newVocab, translation: e.target.value })}
                  className="lingora-input"
                  required
                />
                <input
                  type="text"
                  placeholder="Example sentence"
                  value={newVocab.exampleSentence}
                  onChange={(e) => setNewVocab({ ...newVocab, exampleSentence: e.target.value })}
                  className="lingora-input"
                  required
                />
                <input
                  type="text"
                  placeholder="Example translation"
                  value={newVocab.exampleTranslation}
                  onChange={(e) => setNewVocab({ ...newVocab, exampleTranslation: e.target.value })}
                  className="lingora-input"
                  required
                />
                <div className="flex justify-end">
                  <button type="submit" className="lingora-btn-primary py-2 text-xs">
                    Save Vocabulary
                  </button>
                </div>
              </form>

              {/* Manage Languages & Levels */}
              <div className="lingora-card p-5 space-y-4">
                <h2 className="text-sm font-bold text-brand-text">Languages & CEFR Levels</h2>
                <div className="space-y-2">
                  {languages.map((l) => (
                    <div key={l.id} className="flex items-center justify-between text-xs border-b border-brand-border pb-2">
                      <span className="font-semibold text-brand-text">
                        {l.name} ({l.native_name})
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          patchCurriculum(
                            { entity: "language", id: l.id, isActive: !Boolean(l.is_active) },
                            `${l.name} visibility updated.`
                          )
                        }
                        className={`rounded px-2.5 py-1 font-semibold ${
                          l.is_active ? "bg-brand-success/10 text-brand-success" : "bg-brand-bg text-brand-muted"
                        }`}
                      >
                        {l.is_active ? "Active" : "Hidden"}
                      </button>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const ok = await createCurriculumItem(
                      { entity: "language", ...newLang },
                      "Language added."
                    );
                    if (ok) setNewLang({ code: "", name: "", nativeName: "", scriptName: "Latin", speechLocale: "it-IT" });
                  }}
                  className="grid grid-cols-2 gap-2 pt-2 border-t border-brand-border"
                >
                  <input
                    type="text"
                    placeholder="Code (e.g. it)"
                    value={newLang.code}
                    onChange={(e) => setNewLang({ ...newLang, code: e.target.value })}
                    className="lingora-input"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Name (e.g. Italian)"
                    value={newLang.name}
                    onChange={(e) => setNewLang({ ...newLang, name: e.target.value })}
                    className="lingora-input"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Native (e.g. Italiano)"
                    value={newLang.nativeName}
                    onChange={(e) => setNewLang({ ...newLang, nativeName: e.target.value })}
                    className="lingora-input"
                    required
                  />
                  <button type="submit" className="lingora-btn-secondary text-xs">
                    Add Language
                  </button>
                </form>

                <div className="pt-2 border-t border-brand-border space-y-1.5">
                  <div className="text-xs font-semibold text-brand-muted">CEFR Levels Configured</div>
                  <div className="flex flex-wrap gap-1.5">
                    {levels.map((lv) => (
                      <span key={lv.id} className="rounded bg-brand-bg px-2 py-1 font-mono text-[11px] font-semibold">
                        {lv.code}: {lv.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Lessons Moderation Table */}
            <div className="lingora-card overflow-x-auto">
              <div className="border-b border-brand-border px-5 py-3.5 text-sm font-bold text-brand-text">
                Manage Lessons ({lessons.length})
              </div>
              <table className="w-full text-left text-xs">
                <thead className="border-b border-brand-border bg-brand-bg/50 text-brand-muted uppercase">
                  <tr>
                    <th className="px-4 py-3">Lesson</th>
                    <th className="px-4 py-3">Language</th>
                    <th className="px-4 py-3">CEFR</th>
                    <th className="px-4 py-3">Tier</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border">
                  {lessons.slice(0, 40).map((ls) => (
                    <tr key={ls.id}>
                      <td className="px-4 py-3 font-semibold text-brand-text">{ls.title}</td>
                      <td className="px-4 py-3">{ls.language_name}</td>
                      <td className="px-4 py-3 font-mono">{ls.level_code}</td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() =>
                            patchCurriculum(
                              { entity: "lesson", id: ls.id, isPremium: !Boolean(ls.is_premium) },
                              "Lesson tier updated."
                            )
                          }
                          className="rounded border border-brand-border px-2 py-0.5 font-semibold"
                        >
                          {ls.is_premium ? "Pro" : "Free"}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() =>
                            patchCurriculum(
                              { entity: "lesson", id: ls.id, isPublished: !Boolean(ls.is_published) },
                              "Lesson publish state updated."
                            )
                          }
                          className={`rounded px-2 py-0.5 font-semibold ${
                            ls.is_published
                              ? "bg-brand-success/10 text-brand-success"
                              : "bg-brand-bg text-brand-muted"
                          }`}
                        >
                          {ls.is_published ? "Published" : "Draft"}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            deleteCurriculumItem("lesson", ls.id, "Lesson deleted.")
                          }
                          aria-label={`Delete ${ls.title}`}
                          className="inline-flex items-center gap-1 rounded px-2 py-1 text-brand-danger hover:bg-brand-danger/10 font-semibold"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>{t("common.delete")}</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Vocabulary & Quizzes Management */}
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="lingora-card overflow-x-auto">
                <div className="border-b border-brand-border px-5 py-3.5 text-sm font-bold text-brand-text">
                  Manage Vocabulary ({vocabularyList.length})
                </div>
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-brand-border bg-brand-bg/50 text-brand-muted uppercase">
                    <tr>
                      <th className="px-4 py-2.5">Term</th>
                      <th className="px-4 py-2.5">Meaning</th>
                      <th className="px-4 py-2.5">Lang / Lv</th>
                      <th className="px-4 py-2.5 text-right">Delete</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-border">
                    {vocabularyList.slice(0, 25).map((v) => (
                      <tr key={v.id}>
                        <td className="px-4 py-2.5 font-semibold text-brand-text">
                          {v.term}
                          {v.phonetic && (
                            <span className="block text-[10px] font-normal text-brand-muted">
                              {v.phonetic}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2.5">{v.translation}</td>
                        <td className="px-4 py-2.5 font-mono text-[11px]">
                          {v.language_name} · {v.level_code}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              deleteCurriculumItem("vocabulary", v.id, "Vocabulary deleted.")
                            }
                            aria-label={`Delete ${v.term}`}
                            className="inline-flex items-center rounded p-1 text-brand-danger hover:bg-brand-danger/10"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="lingora-card overflow-x-auto">
                <div className="border-b border-brand-border px-5 py-3.5 text-sm font-bold text-brand-text">
                  Manage Quizzes & Exercises ({exercisesList.length})
                </div>
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-brand-border bg-brand-bg/50 text-brand-muted uppercase">
                    <tr>
                      <th className="px-4 py-2.5">Exercise</th>
                      <th className="px-4 py-2.5">Lesson</th>
                      <th className="px-4 py-2.5">Type</th>
                      <th className="px-4 py-2.5 text-right">Delete</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-border">
                    {exercisesList.slice(0, 25).map((ex) => (
                      <tr key={ex.id}>
                        <td className="px-4 py-2.5 font-semibold text-brand-text">{ex.title}</td>
                        <td className="px-4 py-2.5 text-[11px] text-brand-muted">
                          {ex.language_name}: {ex.lesson_title}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-[10px]">
                          {ex.exercise_type}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              deleteCurriculumItem("quiz", ex.id, "Quiz exercise deleted.")
                            }
                            aria-label={`Delete ${ex.title}`}
                            className="inline-flex items-center rounded p-1 text-brand-danger hover:bg-brand-danger/10"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 4. REPORTS */}
        {tab === "reports" && (
          <div className="lingora-card divide-y divide-brand-border">
            {reports.length === 0 ? (
              <div className="p-8 text-center text-sm text-brand-muted">No reports submitted.</div>
            ) : (
              reports.map((rep) => (
                <div key={rep.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono uppercase font-semibold text-brand-primary">
                        {rep.target_type}:{rep.target_id}
                      </span>
                      <span className="rounded bg-brand-bg px-2 py-0.5 font-semibold uppercase">
                        {rep.status}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-brand-text">{rep.reason}</div>
                    <p className="text-xs text-brand-muted">{rep.details}</p>
                    <p className="text-[11px] text-brand-muted">
                      Submitted by {rep.reporter_name} ({rep.reporter_email})
                    </p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateReport(rep.id, "reviewing")}
                      className="lingora-btn-secondary py-1.5 px-3 text-xs"
                    >
                      Reviewing
                    </button>
                    <button
                      type="button"
                      onClick={() => updateReport(rep.id, "resolved")}
                      className="lingora-btn-primary py-1.5 px-3 text-xs"
                    >
                      Resolve
                    </button>
                    <button
                      type="button"
                      onClick={() => updateReport(rep.id, "dismissed")}
                      className="lingora-btn-secondary py-1.5 px-3 text-xs"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* 5. LEADERBOARD SETTINGS */}
        {tab === "leaderboard" && (
          <form onSubmit={saveLeaderboardSettings} className="lingora-card p-6 max-w-xl space-y-4">
            <h2 className="text-base font-bold text-brand-text">Leaderboard & XP Rules</h2>
            <div>
              <label className="block text-xs font-semibold text-brand-text mb-1.5">
                Weekly Reset Day
              </label>
              <select
                value={lbSettings.weeklyResetDay}
                onChange={(e) => setLbSettings({ ...lbSettings, weeklyResetDay: e.target.value })}
                className="lingora-input"
              >
                <option value="Monday">Monday</option>
                <option value="Sunday">Sunday</option>
                <option value="Friday">Friday</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-brand-text mb-1.5">
                  Lesson Completion Bonus XP
                </label>
                <input
                  type="number"
                  value={lbSettings.xpPerLessonBonus}
                  onChange={(e) =>
                    setLbSettings({ ...lbSettings, xpPerLessonBonus: Number(e.target.value) })
                  }
                  className="lingora-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-brand-text mb-1.5">
                  Base Exercise XP
                </label>
                <input
                  type="number"
                  value={lbSettings.xpPerExercise}
                  onChange={(e) =>
                    setLbSettings({ ...lbSettings, xpPerExercise: Number(e.target.value) })
                  }
                  className="lingora-input"
                />
              </div>
            </div>
            <label className="flex items-center justify-between text-xs text-brand-text">
              <span>Enable streak XP multiplier</span>
              <input
                type="checkbox"
                checked={lbSettings.streakMultiplierEnabled}
                onChange={(e) =>
                  setLbSettings({ ...lbSettings, streakMultiplierEnabled: e.target.checked })
                }
              />
            </label>
            <label className="flex items-center justify-between text-xs text-brand-text">
              <span>Enable global weekly leaderboard</span>
              <input
                type="checkbox"
                checked={lbSettings.globalBoardEnabled}
                onChange={(e) =>
                  setLbSettings({ ...lbSettings, globalBoardEnabled: e.target.checked })
                }
              />
            </label>
            <button type="submit" className="lingora-btn-primary">
              Save Leaderboard Configuration
            </button>
          </form>
        )}
      </div>
    </AppShell>
  );
}
