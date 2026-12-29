"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  Bell,
  BookOpen,
  Bot,
  CheckCheck,
  ClipboardCheck,
  CreditCard,
  Flame,
  Globe2,
  Headphones,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trophy,
  User as UserIcon,
  X,
  Zap,
} from "lucide-react";
import { LingoraLogo } from "./Logo";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Badge } from "./badge";
import { UserAvatar, PremiumMemberBadge } from "@/components/profile/UserAvatar";
import { HeartsIndicator } from "@/components/gamification/HeartsIndicator";
import { getPlanDisplayName } from "@/lib/subscription/plans";
import { useI18n } from "@/lib/i18n/translations";
import { signOutFirebaseClient } from "@/lib/firebase/auth";
import { isSuperAdminEmail } from "@/lib/auth/super-admin";
import type { UserProfile } from "@/types/lingora";

interface AppNotification {
  id: string;
  kind: string;
  title: string;
  body: string;
  is_read: boolean;
  created_at: string;
}

interface AppShellProps {
  user: UserProfile;
  activeLanguageName?: string;
  children: React.ReactNode;
}

export function AppShell({ user, activeLanguageName, children }: AppShellProps) {
  const pathname = usePathname();
  const { t } = useI18n();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    fetch("/api/notifications", {
      cache: "no-store",
      credentials: "same-origin",
      signal: controller.signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setNotifications(Array.isArray(data.notifications) ? data.notifications : []);
        setUnreadCount(Number(data.unreadCount || 0));
      })
      .catch(() => {});
    return () => {
      active = false;
      controller.abort();
    };
  }, [user.id]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  async function markAllNotificationsRead() {
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    }).catch(() => {});
  }

  function localizeNotification(n: AppNotification) {
    if (n.kind === "welcome") {
      return {
        title: t("notif.welcomeTitle"),
        body: t("notif.welcomeBody"),
      };
    }
    if (n.kind === "achievement") {
      return {
        title: `${t("notif.achievementTitle")} · ${n.title.replace(/^Milestone unlocked:\s*/i, "")}`,
        body: n.body,
      };
    }
    if (n.kind === "friend_request" || n.kind === "friend_accepted") {
      return {
        title: t("notif.friendTitle"),
        body: n.body,
      };
    }
    return { title: n.title, body: n.body };
  }

  const navItems = [
    { href: "/dashboard", label: t("nav.dashboard"), icon: LayoutDashboard, accent: "text-brand-primary" },
    { href: "/learn", label: t("nav.curriculum"), icon: BookOpen, accent: "text-brand-secondary" },
    { href: "/world-map", label: t("nav.worldMap"), icon: Globe2, accent: "text-[#D97706]" },
    { href: "/listening-studio", label: t("nav.listeningStudio"), icon: Headphones, accent: "text-brand-pink" },
    { href: "/grammar", label: t("nav.grammarLibrary"), icon: Library, accent: "text-brand-secondary" },
    { href: "/exam-prep", label: "Exam Prep", icon: ClipboardCheck, accent: "text-brand-primary" },
    { href: "/ai-conversation", label: "AI Tutor Chat", icon: Bot, accent: "text-brand-secondary" },
    { href: "/frame-studio", label: "AI Frame Studio", icon: Sparkles, accent: "text-amber-500" },
    { href: "/vocabulary", label: t("nav.vocabulary"), icon: RotateCcw, accent: "text-brand-mint" },
    { href: "/leaderboard", label: t("nav.leaderboard"), icon: Trophy, accent: "text-[#D97706]" },
    { href: "/pricing", label: t("nav.subscription"), icon: CreditCard, accent: "text-brand-pink" },
    { href: "/profile", label: t("nav.profile"), icon: UserIcon, accent: "text-brand-primary" },
  ];

  const showAdminNav =
    user.role === "admin" || user.isAdmin === true || isSuperAdminEmail(user.email);
  if (showAdminNav) {
    navItems.push({ href: "/admin", label: t("nav.admin"), icon: ShieldCheck, accent: "text-brand-secondary" });
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await Promise.all([
        signOutFirebaseClient(),
        fetch("/api/auth/logout", {
          method: "POST",
          credentials: "same-origin",
          cache: "no-store",
        }),
      ]);
      try {
        window.sessionStorage.removeItem("lingora_google_redirect_pending");
      } catch {
        // Ignore storage errors
      }
      window.location.replace("/login");
    } finally {
      setLoggingOut(false);
    }
  }

  const isActive = (href: string) =>
    pathname === href || (href !== "/dashboard" && pathname.startsWith(href));

  return (
    <div className="min-h-[100dvh] bg-brand-bg lg:flex overflow-x-clip">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-brand-border bg-white">
        <div className="grid grid-cols-5 h-1">
          <div className="bg-brand-primary" />
          <div className="bg-brand-secondary" />
          <div className="bg-brand-mint" />
          <div className="bg-brand-amber" />
          <div className="bg-brand-pink" />
        </div>
        <div className="flex h-[60px] items-center justify-between px-5 border-b border-brand-border">
          <LingoraLogo href="/dashboard" />
          <Badge variant="violet" className="font-mono">
            {user.active_cefr_level}
          </Badge>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "text-brand-primary font-semibold"
                    : "text-brand-muted hover:bg-brand-bg hover:text-brand-text"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-active-pill"
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-brand-primarySoft border border-brand-primary/15"
                  />
                )}
                <Icon className={`relative z-10 h-4 w-4 shrink-0 ${active ? item.accent : ""}`} />
                <span className="relative z-10">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-brand-border p-4 space-y-3">
          <div className="rounded-xl border border-brand-border bg-brand-bg/70 p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-brand-muted">{t("nav.activeTrack")}</span>
              <span className="font-bold text-brand-text">
                {activeLanguageName || "English"}
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between text-xs gap-2">
              <span className="text-brand-muted">{t("nav.plan")}</span>
              <Badge
                variant={user.subscription_tier === "pro" ? "violet" : "neutral"}
                className="text-[10px] max-w-[140px] truncate"
              >
                {getPlanDisplayName(user.active_plan_code).th}
              </Badge>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-brand-border px-3 py-2 text-xs font-semibold text-brand-text transition-colors hover:bg-brand-pinkSoft hover:border-brand-pink/30 hover:text-brand-pink"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{loggingOut ? t("nav.signingOut") : t("nav.signOut")}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-[100dvh] min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-brand-border bg-white/95 px-4 sm:px-6 lg:px-8 backdrop-blur-md">
          <div className="flex items-center gap-3 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl border border-brand-border p-2 text-brand-text hover:bg-brand-bg"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <LingoraLogo href="/dashboard" compact />
          </div>

          <div className="hidden lg:flex items-center gap-2.5 text-xs text-brand-muted">
            <Link
              href="/profile"
              className="inline-flex rounded-full transition hover:ring-2 hover:ring-brand-primary/30"
              title={user.full_name}
            >
              <UserAvatar
                name={user.full_name}
                src={user.avatar_url}
                frameId={user.active_frame}
                frameImageUrl={user.active_frame_image}
                sizeClass="h-7 w-7 text-[10px]"
                className={user.active_frame && user.active_frame !== "none" ? "" : "border border-brand-border"}
                fallbackClassName="bg-[#7D6DF5]/15 text-[#5A48DB]"
              />
            </Link>
            <span className="font-semibold text-brand-text max-w-[140px] truncate">{user.full_name}</span>
            <PremiumMemberBadge activePlanCode={user.active_plan_code} compact />
            <span>·</span>
            <Badge variant="blue" className="font-mono text-[11px]">
              {activeLanguageName || "English"} ({user.active_cefr_level})
            </Badge>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageSwitcher />
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label={t("nav.notifications")}
                className="relative inline-flex h-8 w-8 items-center justify-center rounded-lg border border-brand-border bg-white text-brand-muted hover:text-brand-text hover:bg-brand-bg transition-colors"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-pink px-1 font-mono text-[9px] font-bold text-white">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-brand-border bg-white shadow-elevated z-50 overflow-hidden">
                  <div className="flex items-center justify-between border-b border-brand-border px-4 py-3">
                    <span className="text-xs font-bold text-brand-text">
                      {t("nav.notifications")}
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-primary hover:underline"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        <span>{t("nav.markAllRead")}</span>
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-brand-border">
                    {notifications.length === 0 ? (
                      <div className="p-5 text-center text-xs text-brand-muted">
                        {t("nav.noNotifications")}
                      </div>
                    ) : (
                      notifications.map((n) => {
                        const loc = localizeNotification(n);
                        return (
                          <div
                            key={n.id}
                            className={`px-4 py-3 text-xs space-y-0.5 ${
                              n.is_read ? "bg-white" : "bg-brand-primarySoft/40"
                            }`}
                          >
                            <div className="font-bold text-brand-text">{loc.title}</div>
                            <div className="text-brand-muted leading-relaxed">{loc.body}</div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
            <HeartsIndicator variant="compact" showTimer={false} />
            <div className="flex items-center gap-1.5 rounded-xl border border-brand-amber/30 bg-brand-amberSoft px-2.5 py-1.5 text-xs font-bold text-[#B97A09]">
              <Flame className="h-3.5 w-3.5 text-brand-amber" />
              <span className="font-mono">{user.current_streak}d</span>
            </div>
            <div className="hidden sm:flex items-center gap-1.5 rounded-xl border border-brand-primary/20 bg-brand-primarySoft px-2.5 py-1.5 text-xs font-bold text-brand-primary">
              <Zap className="h-3.5 w-3.5" />
              <span className="font-mono">{user.total_xp.toLocaleString()} XP</span>
            </div>
            <Link
              href="/profile"
              className="inline-flex items-center justify-center rounded-full shrink-0 transition hover:scale-105"
              title={user.full_name}
            >
              <UserAvatar
                name={user.full_name}
                src={user.avatar_url}
                frameId={user.active_frame}
                frameImageUrl={user.active_frame_image}
                sizeClass="h-8 w-8 text-xs"
                className={user.active_frame && user.active_frame !== "none" ? "" : "border-2 border-white shadow-sm ring-1 ring-brand-border"}
                fallbackClassName="bg-[#7D6DF5] text-white"
              />
            </Link>
          </div>
        </header>

        {/* Mobile Slide-Over Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-brand-text/30 backdrop-blur-[1px]"
              onClick={() => setMobileOpen(false)}
            />
            <div className="relative z-10 flex w-72 flex-col bg-white border-r border-brand-border">
              <div className="grid grid-cols-5 h-1">
                <div className="bg-brand-primary" />
                <div className="bg-brand-secondary" />
                <div className="bg-brand-mint" />
                <div className="bg-brand-amber" />
                <div className="bg-brand-pink" />
              </div>
              <div className="flex h-[60px] items-center justify-between px-5 border-b border-brand-border">
                <LingoraLogo href="/dashboard" />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg p-1.5 text-brand-muted hover:bg-brand-bg"
                  aria-label="Close navigation menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <Link
                href="/profile"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-3 border-b border-brand-border bg-brand-bg/50 px-4 py-3 hover:bg-brand-primarySoft/40 transition-colors"
              >
                <UserAvatar
                  name={user.full_name}
                  src={user.avatar_url}
                  frameId={user.active_frame}
                  frameImageUrl={user.active_frame_image}
                  sizeClass="h-10 w-10 text-xs"
                  className={user.active_frame && user.active_frame !== "none" ? "" : "border-2 border-white shadow-sm ring-1 ring-brand-border"}
                  fallbackClassName="bg-[#7D6DF5] text-white"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-sm font-bold text-brand-text">
                      {user.full_name}
                    </span>
                    <PremiumMemberBadge activePlanCode={user.active_plan_code} compact />
                  </div>
                  <div className="truncate text-[11px] text-brand-muted">
                    {user.email}
                  </div>
                </div>
              </Link>
              <nav className="flex-1 overflow-y-auto space-y-1 p-3">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${
                        active
                          ? "bg-brand-primarySoft text-brand-primary font-semibold"
                          : "text-brand-muted hover:bg-brand-bg hover:text-brand-text"
                      }`}
                    >
                      <Icon className={`h-4 w-4 ${active ? item.accent : ""}`} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
              <div className="border-t border-brand-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-brand-border px-3 py-2 text-xs font-semibold text-brand-text"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>{loggingOut ? t("nav.signingOut") : t("nav.signOut")}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
