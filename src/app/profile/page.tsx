"use client";

import { useEffect, useState } from "react";
import { Award, CheckCircle2, Flame, Globe, Loader2, Shield, Zap } from "lucide-react";
import { AppShell } from "@/components/ui/AppShell";
import { AvatarEditor } from "@/components/profile/AvatarEditor";
import { UserAvatar } from "@/components/profile/UserAvatar";
import { syncProgressToFirestore } from "@/lib/firebase/auth";
import {
  INTERFACE_LOCALE_OPTIONS,
  useI18n,
  type InterfaceLocale,
} from "@/lib/i18n/translations";
import type { Achievement, CefrLevel, Language, UserProfile } from "@/types/lingora";

interface ProfilePayload {
  user: UserProfile;
  activeLanguage: Language | null;
  languages: Language[];
  achievements: Achievement[];
  history: Array<{
    lesson_id: string;
    title: string;
    category: string;
    level_code: string;
    language_name: string;
    accuracy_pct: number;
    score: number;
    updated_at: string;
  }>;
  languageStats: Array<{
    id: string;
    name: string;
    native_name: string;
    completed_lessons: number;
  }>;
}

export default function ProfilePage() {
  const { locale, setLocale, t } = useI18n();
  const [data, setData] = useState<ProfilePayload | null>(null);
  const [fullName, setFullName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [activeLanguageId, setActiveLanguageId] = useState("");
  const [activeCefrLevel, setActiveCefrLevel] = useState<CefrLevel>("A1");
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(15);
  const [privacyPublicProfile, setPrivacyPublicProfile] = useState(true);
  const [privacyShowOnLeaderboard, setPrivacyShowOnLeaderboard] = useState(true);
  const [privacyAllowFriendRequests, setPrivacyAllowFriendRequests] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [avatarStatusMsg, setAvatarStatusMsg] = useState("");
  const [avatarErrorMsg, setAvatarErrorMsg] = useState("");
  const [savedMsg, setSavedMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);

    fetch("/api/profile", {
      cache: "no-store",
      credentials: "same-origin",
      signal: controller.signal,
    })
      .then(async (res) => {
        if (res.status === 401) {
          window.location.replace("/login");
          return null;
        }
        if (!res.ok) {
          throw new Error("โหลดข้อมูลโปรไฟล์ไม่สำเร็จ");
        }
        return (await res.json()) as ProfilePayload;
      })
      .then((payload) => {
        if (!payload) return;
        setData(payload);
        setFullName(payload.user.full_name);
        setAvatarUrl(payload.user.avatar_url || null);
        setActiveLanguageId(payload.user.active_language_id || "lang-en");
        setActiveCefrLevel(payload.user.active_cefr_level);
        setDailyGoalMinutes(payload.user.daily_goal_minutes);
        setPrivacyPublicProfile(payload.user.privacy_public_profile);
        setPrivacyShowOnLeaderboard(payload.user.privacy_show_on_leaderboard);
        setPrivacyAllowFriendRequests(payload.user.privacy_allow_friend_requests);
      })
      .catch((err) => {
        setErrorMsg(
          err instanceof Error && err.name === "AbortError"
            ? "การเชื่อมต่อใช้เวลานานเกินไป กรุณาลองโหลดหน้าใหม่"
            : err instanceof Error
            ? err.message
            : "โหลดข้อมูลโปรไฟล์ไม่สำเร็จ"
        );
      })
      .finally(() => {
        clearTimeout(timer);
        setLoading(false);
      });

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, []);

  async function handleAvatarChange(nextUrl: string | null) {
    setAvatarErrorMsg("");
    setAvatarStatusMsg("");
    setSavingAvatar(true);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        signal: controller.signal,
        body: JSON.stringify({ avatarUrl: nextUrl }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.user) {
        setAvatarErrorMsg(json.error || "บันทึกรูปโปรไฟล์ไม่สำเร็จ กรุณาลองอีกครั้ง");
        return;
      }
      setAvatarUrl(json.user.avatar_url || null);
      setData((prev) => (prev ? { ...prev, user: json.user } : prev));
      syncProgressToFirestore(json.user).catch(() => {});
      setAvatarStatusMsg(
        nextUrl ? "อัปเดตรูปโปรไฟล์เรียบร้อยแล้ว!" : "ลบรูปโปรไฟล์เรียบร้อยแล้ว"
      );
    } catch (err) {
      setAvatarErrorMsg(
        err instanceof Error && err.name === "AbortError"
          ? "การอัปโหลดใช้เวลานานเกินไป กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่"
          : "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์เพื่อบันทึกรูปได้ กรุณาลองอีกครั้ง"
      );
    } finally {
      clearTimeout(timer);
      setSavingAvatar(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg("");
    setErrorMsg("");
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({
          fullName: fullName.trim(),
          avatarUrl,
          activeLanguageId,
          activeCefrLevel,
          dailyGoalMinutes,
          preferredInterfaceLanguage: locale,
          privacyPublicProfile,
          privacyShowOnLeaderboard,
          privacyAllowFriendRequests,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(json.error || "บันทึกข้อมูลไม่สำเร็จ");
        return;
      }
      if (json.user && data) {
        setData({ ...data, user: json.user });
        setAvatarUrl(json.user.avatar_url || null);
        setFullName(json.user.full_name);
        syncProgressToFirestore(json.user).catch(() => {});
        setSavedMsg(t("profile.savedToast"));
      }
    } catch {
      setErrorMsg("เกิดข้อผิดพลาดในการเชื่อมต่อ กรุณาลองอีกครั้ง");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-[100dvh] bg-brand-bg flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand-primary" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-[100dvh] bg-brand-bg flex items-center justify-center p-4">
        <div className="lingora-card max-w-md w-full p-6 text-center space-y-3">
          <p className="text-sm text-brand-danger">
            {errorMsg || "ไม่สามารถโหลดข้อมูลโปรไฟล์ได้"}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="lingora-btn-primary text-xs"
          >
            ลองโหลดใหม่
          </button>
        </div>
      </div>
    );
  }

  const { user, languages, achievements, history, languageStats } = data;

  return (
    <AppShell user={user} activeLanguageName={data.activeLanguage?.name}>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <UserAvatar
            name={user.full_name}
            src={user.avatar_url}
            sizeClass="h-16 w-16 text-lg"
            className="border-2 border-white shadow-md ring-1 ring-brand-border"
            fallbackClassName="bg-brand-primary text-white"
          />
          <div>
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-brand-primary">
              {t("profile.tag")} · {user.auth_provider === "google" ? t("profile.googleAccount") : t("profile.emailAccount")}
            </span>
            <h1 className="mt-0.5 text-2xl sm:text-3xl font-bold tracking-tight text-brand-text">
              {user.full_name}
            </h1>
            <p className="mt-0.5 text-sm text-brand-muted">{user.email}</p>
          </div>
        </div>

        {/* Summary Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="lingora-card p-4">
            <div className="text-xs text-brand-muted">{t("profile.totalXp")}</div>
            <div className="mt-1 flex items-center gap-1.5 font-mono text-xl font-bold text-brand-text">
              <Zap className="h-4 w-4 text-brand-primary" />
              <span>{user.total_xp.toLocaleString()}</span>
            </div>
          </div>
          <div className="lingora-card p-4">
            <div className="text-xs text-brand-muted">{t("profile.streak")}</div>
            <div className="mt-1 flex items-center gap-1.5 font-mono text-xl font-bold text-brand-text">
              <Flame className="h-4 w-4 text-brand-warning" />
              <span>{user.current_streak} {t("dash.days")}</span>
            </div>
          </div>
          <div className="lingora-card p-4">
            <div className="text-xs text-brand-muted">{t("profile.activeLevel")}</div>
            <div className="mt-1 font-mono text-xl font-bold text-brand-secondary">
              {user.active_cefr_level}
            </div>
          </div>
          <div className="lingora-card p-4">
            <div className="text-xs text-brand-muted">{t("profile.subscription")}</div>
            <div className="mt-1 font-mono text-xl font-bold uppercase text-brand-text">
              {user.subscription_tier}
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          {/* Account & Privacy Settings Form */}
          <form onSubmit={handleSave} className="lg:col-span-6 lingora-card p-6 space-y-5">
            <h2 className="text-base font-bold text-brand-text">{t("profile.settingsTitle")}</h2>

            <div className="rounded-2xl border border-brand-border bg-brand-bg/50 p-4 space-y-2">
              <label className="block text-xs font-semibold text-brand-text">
                รูปโปรไฟล์ (Profile Picture)
              </label>
              <AvatarEditor
                name={fullName || user.full_name}
                value={avatarUrl}
                onChange={handleAvatarChange}
                saving={savingAvatar}
                statusMessage={avatarStatusMsg}
                externalError={avatarErrorMsg}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-text mb-1.5">{t("profile.fullName")}</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                minLength={2}
                maxLength={80}
                className="lingora-input"
                required
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-brand-text mb-1.5">
                <Globe className="h-3.5 w-3.5 text-brand-primary" />
                <span>{t("profile.interfaceLanguage")}</span>
              </label>
              <div className="flex flex-wrap gap-1.5">
                {INTERFACE_LOCALE_OPTIONS.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setLocale(opt.code as InterfaceLocale)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      locale === opt.code
                        ? "border-brand-primary bg-brand-primarySoft text-brand-primary"
                        : "border-brand-border bg-white text-brand-text hover:bg-brand-bg"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-brand-text mb-1.5">
                  {t("profile.activeLanguage")}
                </label>
                <select
                  value={activeLanguageId}
                  onChange={(e) => setActiveLanguageId(e.target.value)}
                  className="lingora-input"
                >
                  {languages.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name} ({l.native_name})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-brand-text mb-1.5">
                  {t("profile.cefrLevel")}
                </label>
                <select
                  value={activeCefrLevel}
                  onChange={(e) => setActiveCefrLevel(e.target.value as CefrLevel)}
                  className="lingora-input"
                >
                  {(["A1", "A2", "B1", "B2", "C1", "C2"] as CefrLevel[]).map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-text mb-1.5">
                {t("profile.dailyGoal")}
              </label>
              <input
                type="number"
                min={5}
                max={120}
                value={dailyGoalMinutes}
                onChange={(e) => setDailyGoalMinutes(Number(e.target.value))}
                className="lingora-input"
              />
            </div>

            <div className="border-t border-brand-border pt-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-muted">
                <Shield className="h-3.5 w-3.5" />
                <span>{t("profile.privacyTitle")}</span>
              </div>
              <label className="flex items-center justify-between text-xs text-brand-text cursor-pointer">
                <span>{t("profile.publicProfile")}</span>
                <input
                  type="checkbox"
                  checked={privacyPublicProfile}
                  onChange={(e) => setPrivacyPublicProfile(e.target.checked)}
                  className="h-4 w-4 rounded border-brand-border text-brand-primary"
                />
              </label>
              <label className="flex items-center justify-between text-xs text-brand-text cursor-pointer">
                <span>{t("profile.showLeaderboard")}</span>
                <input
                  type="checkbox"
                  checked={privacyShowOnLeaderboard}
                  onChange={(e) => setPrivacyShowOnLeaderboard(e.target.checked)}
                  className="h-4 w-4 rounded border-brand-border text-brand-primary"
                />
              </label>
              <label className="flex items-center justify-between text-xs text-brand-text cursor-pointer">
                <span>{t("profile.allowInvites")}</span>
                <input
                  type="checkbox"
                  checked={privacyAllowFriendRequests}
                  onChange={(e) => setPrivacyAllowFriendRequests(e.target.checked)}
                  className="h-4 w-4 rounded border-brand-border text-brand-primary"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              {errorMsg ? (
                <span className="text-xs font-semibold text-brand-danger">
                  {errorMsg}
                </span>
              ) : savedMsg ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-success">
                  <CheckCircle2 className="h-4 w-4" /> {savedMsg}
                </span>
              ) : (
                <span />
              )}
              <button type="submit" disabled={saving} className="lingora-btn-primary">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{t("profile.saveSettings")}</span>
              </button>
            </div>
          </form>

          {/* Languages, Achievements & History */}
          <div className="lg:col-span-6 space-y-6">
            <div className="lingora-card p-6 space-y-3">
              <h2 className="text-base font-bold text-brand-text">{t("profile.langProgress")}</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {languageStats.map((ls) => (
                  <div key={ls.id} className="rounded-lg border border-brand-border p-3">
                    <div className="text-xs font-bold text-brand-text">{ls.name}</div>
                    <div className="font-mono text-[11px] text-brand-muted mt-0.5">
                      {ls.completed_lessons} {t("profile.completedUnit")}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lingora-card p-6 space-y-3">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-brand-secondary" />
                <h2 className="text-base font-bold text-brand-text">{t("profile.achievements")}</h2>
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {achievements.map((ach) => {
                  const unlocked = Boolean(ach.unlocked_at);
                  return (
                    <div
                      key={ach.id}
                      className={`rounded-lg border p-3 ${
                        unlocked
                          ? "border-brand-success/40 bg-brand-success/5"
                          : "border-brand-border bg-brand-bg/40 opacity-65"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-brand-text">{ach.title}</span>
                        <span className="font-mono text-[10px] font-semibold text-brand-primary">
                          {ach.badge_code}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-brand-muted">{ach.description}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lingora-card p-6 space-y-3">
              <h2 className="text-base font-bold text-brand-text">{t("profile.history")}</h2>
              {history.length === 0 ? (
                <p className="text-xs text-brand-muted">{t("profile.noHistory")}</p>
              ) : (
                <div className="divide-y divide-brand-border">
                  {history.slice(0, 6).map((h) => (
                    <div key={`${h.lesson_id}-${h.updated_at}`} className="py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-semibold text-brand-text">{h.title}</div>
                        <div className="text-brand-muted">
                          {h.language_name} · {h.level_code}
                        </div>
                      </div>
                      <span className="font-mono font-semibold text-brand-success">
                        {h.accuracy_pct}%
                      </span>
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
