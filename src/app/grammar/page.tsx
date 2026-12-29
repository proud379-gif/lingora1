"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Library,
  Loader2,
  Search,
  Sparkles,
  Target,
  X,
} from "lucide-react";
import { AppShell } from "@/components/ui/AppShell";
import { LingoraLogo } from "@/components/ui/Logo";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { Progress } from "@/components/ui/progress";
import {
  GrammarTopicDetail,
  type GrammarTopicView,
} from "@/components/grammar/GrammarTopicDetail";
import {
  getGrammarLanguage,
  GRAMMAR_CATEGORIES,
  GRAMMAR_LANGUAGES,
  GRAMMAR_LEVELS,
  type GrammarCefrLevel,
  type GrammarProgressRow,
} from "@/lib/grammar/types";
import {
  syncProgressToFirestore,
  tryRestoreSessionFromFirebase,
} from "@/lib/firebase/auth";
import type { UserProfile } from "@/types/lingora";

interface GrammarStats {
  langTotal: number;
  langCompleted: number;
  langBookmarked: number;
  avgAccuracy: number;
  globalTotalTopics: number;
  globalCompleted: number;
}

interface GrammarCategoryWithCount {
  id: string;
  nameTh: string;
  nameEn: string;
  emoji: string;
  count: number;
}

export default function GrammarLibraryPage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [langCode, setLangCode] = useState<string>("en");
  const [levelCode, setLevelCode] = useState<string>("all");
  const [categoryId, setCategoryId] = useState<string>("all");
  const [bookmarkedOnly, setBookmarkedOnly] = useState<boolean>(false);
  const [searchInput, setSearchInput] = useState<string>("");
  const [debouncedQuery, setDebouncedQuery] = useState<string>("");
  const [categories, setCategories] = useState<GrammarCategoryWithCount[]>([]);
  const [topics, setTopics] = useState<GrammarTopicView[]>([]);
  const [levelStats, setLevelStats] = useState<
    Record<GrammarCefrLevel, { total: number; completed: number }>
  >({
    A1: { total: 0, completed: 0 },
    A2: { total: 0, completed: 0 },
    B1: { total: 0, completed: 0 },
    B2: { total: 0, completed: 0 },
    C1: { total: 0, completed: 0 },
    C2: { total: 0, completed: 0 },
  });
  const [stats, setStats] = useState<GrammarStats>({
    langTotal: 0,
    langCompleted: 0,
    langBookmarked: 0,
    avgAccuracy: 0,
    globalTotalTopics: 0,
    globalCompleted: 0,
  });
  const [selectedTopic, setSelectedTopic] = useState<GrammarTopicView | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [notice, setNotice] = useState<string>("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 200);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadLibrary = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        lang: langCode,
        level: levelCode,
        category: categoryId,
      });
      if (bookmarkedOnly) qs.set("bookmarked", "1");
      if (debouncedQuery) qs.set("q", debouncedQuery);

      const res = await fetch(`/api/grammar?${qs.toString()}`, { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      if (json.user) {
        setUser(json.user);
      } else {
        const restored = await tryRestoreSessionFromFirebase();
        if (restored) setUser(restored);
      }
      setCategories(Array.isArray(json.categories) ? json.categories : []);
      const fetchedTopics = (Array.isArray(json.topics) ? json.topics : []) as GrammarTopicView[];
      setTopics(fetchedTopics);
      if (json.levelStats) setLevelStats(json.levelStats);
      if (json.stats) setStats(json.stats);
      setSelectedTopic((prev) =>
        prev ? fetchedTopics.find((t) => t.id === prev.id) || prev : null
      );
    } finally {
      setLoading(false);
    }
  }, [langCode, levelCode, categoryId, bookmarkedOnly, debouncedQuery]);

  useEffect(() => {
    loadLibrary();
  }, [loadLibrary]);

  async function handleToggleBookmark(topicId: string) {
    setNotice("");
    if (!user) {
      setNotice("กรุณาเข้าสู่ระบบก่อนบันทึกบทเรียนโปรดครับ");
      return;
    }
    const res = await fetch("/api/grammar/bookmark", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topicId }),
    });
    if (res.status === 401) {
      setNotice("กรุณาเข้าสู่ระบบก่อนบันทึกบทเรียนโปรดครับ");
      return;
    }
    if (!res.ok) return;
    const data = (await res.json()) as { bookmarked: boolean };
    setTopics((prev) =>
      prev.map((t) => (t.id === topicId ? { ...t, bookmarked: data.bookmarked } : t))
    );
    setSelectedTopic((prev) =>
      prev && prev.id === topicId ? { ...prev, bookmarked: data.bookmarked } : prev
    );
    setStats((prev) => ({
      ...prev,
      langBookmarked: Math.max(0, prev.langBookmarked + (data.bookmarked ? 1 : -1)),
    }));
  }

  function handleProgressSaved(payload: {
    topicId: string;
    progress: GrammarProgressRow;
    user: UserProfile;
    earnedXp: number;
  }) {
    setUser(payload.user);
    syncProgressToFirestore(payload.user).catch(() => {});
    setTopics((prev) =>
      prev.map((t) => (t.id === payload.topicId ? { ...t, progress: payload.progress } : t))
    );
    setSelectedTopic((prev) =>
      prev && prev.id === payload.topicId ? { ...prev, progress: payload.progress } : prev
    );
    void loadLibrary();
  }

  const activeLang = getGrammarLanguage(langCode);
  const pct = stats.langTotal > 0 ? Math.round((stats.langCompleted / stats.langTotal) * 100) : 0;

  const content = selectedTopic ? (
    <GrammarTopicDetail
      topic={selectedTopic}
      language={activeLang}
      user={user}
      onBack={() => setSelectedTopic(null)}
      onToggleBookmark={handleToggleBookmark}
      onProgressSaved={handleProgressSaved}
    />
  ) : (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className="rounded-3xl border border-brand-border bg-white overflow-hidden shadow-elevated">
        <div className="grid grid-cols-5 h-1.5">
          <div className="bg-brand-primary" />
          <div className="bg-brand-secondary" />
          <div className="bg-brand-mint" />
          <div className="bg-brand-amber" />
          <div className="bg-brand-pink" />
        </div>
        <div className="p-5 sm:p-7 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full bg-brand-secondarySoft px-3 py-1 text-xs font-bold text-brand-secondary">
              <Library className="h-3.5 w-3.5" />
              <span>GRAMMAR LIBRARY · CEFR A1–C2</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-brand-text">
              ห้องสมุดไวยากรณ์แยกตามระดับ CEFR A1–C2
            </h1>
            <p className="text-sm text-brand-muted max-w-2xl">
              เรียนรู้หลักไวยากรณ์ตั้งแต่พื้นฐานจนถึงระดับเชี่ยวชาญครบ 8 ภาษา พร้อมโครงสร้างประโยค ตัวอย่างพร้อมเสียงอ่าน ข้อผิดพลาดที่พบบ่อย แบบฝึกหัดพร้อมเฉลย บันทึกบทเรียนโปรด และติดตามความคืบหน้า
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold shrink-0">
            <span className="rounded-full bg-brand-primarySoft px-3 py-1.5 font-mono text-brand-primary">
              {stats.globalTotalTopics} บทเรียน · 8 ภาษา
            </span>
            <span className="rounded-full bg-brand-mintSoft px-3 py-1.5 font-mono text-brand-mint">
              A1 → C2
            </span>
          </div>
        </div>
      </div>

      {/* Progress & Mastery Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="lingora-card p-4 space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-brand-muted">
            <span>ความคืบหน้า ({activeLang.nativeName})</span>
            <Target className="h-4 w-4 text-brand-primary" />
          </div>
          <div className="font-mono text-2xl font-bold text-brand-text">
            {stats.langCompleted}/{stats.langTotal}
          </div>
          <Progress value={pct} className="h-2 mt-1.5" indicatorClassName="bg-brand-primary" />
        </div>

        <div className="lingora-card p-4 space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-brand-muted">
            <span>ความแม่นยำเฉลี่ย</span>
            <CheckCircle2 className="h-4 w-4 text-brand-mint" />
          </div>
          <div className="font-mono text-2xl font-bold text-brand-text">
            {stats.avgAccuracy}%
          </div>
          <p className="text-[11px] text-brand-muted">จากการทำแบบฝึกหัดทั้งหมด</p>
        </div>

        <div className="lingora-card p-4 space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-brand-muted">
            <span>บทเรียนที่บันทึกไว้</span>
            <Bookmark className="h-4 w-4 text-amber-500" />
          </div>
          <div className="font-mono text-2xl font-bold text-brand-text">
            {stats.langBookmarked}
          </div>
          <p className="text-[11px] text-brand-muted">คลิกดาว/ที่คั่นหน้าเพื่อกลับมาอ่าน</p>
        </div>

        <div className="lingora-card p-4 space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-brand-muted">
            <span>สำเร็จรวมทุกภาษา</span>
            <Sparkles className="h-4 w-4 text-brand-secondary" />
          </div>
          <div className="font-mono text-2xl font-bold text-brand-text">
            {stats.globalCompleted}/{stats.globalTotalTopics}
          </div>
          <p className="text-[11px] text-brand-muted">
            {user ? "เชื่อมบัญชีผู้ใช้และ XP แล้ว" : "เข้าสู่ระบบเพื่อบันทึกถาวร"}
          </p>
        </div>
      </div>

      {/* Filters & Search Card */}
      <div className="lingora-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* 8-Language Selector */}
          <div className="flex flex-wrap gap-1.5">
            {GRAMMAR_LANGUAGES.map((lang) => {
              const active = lang.code === langCode;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => {
                    setLangCode(lang.code);
                    setCategoryId("all");
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
                    active
                      ? "border-brand-primary bg-gradient-to-r from-brand-primary to-brand-secondary text-white shadow-sm"
                      : "border-brand-border bg-white text-brand-text hover:bg-brand-bg"
                  }`}
                >
                  <span className="text-base leading-none">{lang.flag}</span>
                  <span>{lang.nativeName}</span>
                </button>
              );
            })}
          </div>

          {/* Search Bar */}
          <div className="relative w-full lg:w-72 shrink-0">
            <Search className="h-4 w-4 text-brand-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="ค้นหาหัวข้อ, โครงสร้าง, ตัวอย่าง..."
              className="lingora-input pl-9 pr-8 text-xs"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-brand-muted hover:text-brand-text"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* CEFR A1-C2 Level Chips with Per-Level Completion */}
        <div className="flex flex-wrap items-center gap-2 border-t border-brand-border pt-3.5">
          <span className="text-xs font-semibold text-brand-muted mr-1">ระดับ CEFR:</span>
          <button
            type="button"
            onClick={() => setLevelCode("all")}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
              levelCode === "all"
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-brand-bg text-brand-text border-brand-border hover:bg-white"
            }`}
          >
            ทุกระดับ ({stats.langTotal})
          </button>
          {GRAMMAR_LEVELS.map((lvl) => {
            const active = levelCode === lvl.code;
            const st = levelStats[lvl.code] || { total: 0, completed: 0 };
            return (
              <button
                key={lvl.code}
                type="button"
                onClick={() => setLevelCode(lvl.code)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-all ${
                  active
                    ? "bg-brand-primary text-white border-brand-primary shadow-xs"
                    : `${lvl.badgeClass} opacity-90 hover:opacity-100`
                }`}
              >
                <span>{lvl.code}</span>
                <span className="font-mono text-[10px] opacity-80">
                  {st.completed}/{st.total}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setBookmarkedOnly((v) => !v)}
            className={`ml-auto inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${
              bookmarkedOnly
                ? "border-amber-400 bg-amber-50 text-amber-800"
                : "border-brand-border bg-white text-brand-text hover:bg-brand-bg"
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${bookmarkedOnly ? "fill-amber-500 text-amber-500" : ""}`} />
            <span>บทเรียนที่บันทึก ({stats.langBookmarked})</span>
          </button>
        </div>

        {/* Category Filter Chips */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-brand-border pt-3">
          <button
            type="button"
            onClick={() => setCategoryId("all")}
            className={`rounded-full border px-3 py-1 text-[11px] font-bold transition-colors ${
              categoryId === "all"
                ? "bg-brand-secondary text-white border-brand-secondary"
                : "bg-white text-brand-muted border-brand-border hover:text-brand-text"
            }`}
          >
            ทุกหมวดหมู่
          </button>
          {(categories.length > 0 ? categories : GRAMMAR_CATEGORIES.map((c) => ({ ...c, count: 0 }))).map(
            (cat) => {
              if (cat.count === 0 && categoryId !== cat.id) return null;
              const active = categoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryId(cat.id)}
                  className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-bold transition-colors ${
                    active
                      ? "bg-brand-secondary text-white border-brand-secondary"
                      : "bg-white text-brand-text border-brand-border hover:bg-brand-bg"
                  }`}
                >
                  <span>{cat.emoji}</span>
                  <span>{cat.nameTh}</span>
                  <span className="font-mono opacity-75">{cat.count}</span>
                </button>
              );
            }
          )}
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900 flex items-center justify-between gap-2">
          <span>{notice}</span>
          <Link href="/login" className="font-bold underline shrink-0">
            เข้าสู่ระบบ
          </Link>
        </div>
      )}

      {/* Topics Grid */}
      {loading ? (
        <div className="lingora-card p-14 flex items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-brand-primary" />
        </div>
      ) : topics.length === 0 ? (
        <div className="lingora-card p-12 text-center space-y-3">
          <div className="text-4xl">📚</div>
          <h2 className="text-lg font-bold text-brand-text">ไม่พบบทเรียนไวยากรณ์ที่ตรงกับตัวกรอง</h2>
          <p className="text-sm text-brand-muted">
            ลองเปลี่ยนคำค้นหา เลือกระดับ CEFR อื่น หรือล้างตัวกรองเพื่อดูหัวข้อทั้งหมด
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchInput("");
              setLevelCode("all");
              setCategoryId("all");
              setBookmarkedOnly(false);
            }}
            className="lingora-btn-secondary text-xs"
          >
            ล้างตัวกรองทั้งหมด
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {topics.map((topic, idx) => {
            const levelMeta =
              GRAMMAR_LEVELS.find((l) => l.code === topic.level) || GRAMMAR_LEVELS[0];
            const catMeta = GRAMMAR_CATEGORIES.find((c) => c.id === topic.category);
            return (
              <motion.div
                key={topic.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, delay: Math.min(idx * 0.02, 0.2) }}
                className={`group rounded-2xl border bg-white overflow-hidden shadow-sm flex flex-col justify-between transition-all hover:-translate-y-0.5 hover:shadow-md ${
                  topic.progress ? "border-emerald-300/80" : "border-brand-border"
                }`}
              >
                <div>
                  <div className={`h-1.5 w-full ${levelMeta.barClass}`} />
                  <div className="p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold ${levelMeta.badgeClass}`}
                        >
                          {topic.level}
                        </span>
                        {catMeta && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-brand-border bg-brand-bg px-2 py-0.5 text-[10px] font-semibold text-brand-muted">
                            <span>{catMeta.emoji}</span>
                            <span>{catMeta.nameTh}</span>
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleBookmark(topic.id)}
                        aria-label={topic.bookmarked ? "Remove bookmark" : "Bookmark lesson"}
                        className="rounded-lg p-1.5 text-brand-muted hover:bg-amber-50 hover:text-amber-600 transition-colors"
                      >
                        <Bookmark
                          className={`h-4 w-4 ${
                            topic.bookmarked ? "fill-amber-500 text-amber-500" : ""
                          }`}
                        />
                      </button>
                    </div>

                    <div className="space-y-1">
                      <h3 className="text-base font-bold text-brand-text leading-snug">
                        {topic.titleTh}
                      </h3>
                      <div className="text-xs font-semibold text-brand-secondary">
                        {topic.title}
                      </div>
                      <p className="text-xs text-brand-muted leading-relaxed pt-1 line-clamp-2">
                        {topic.summaryTh}
                      </p>
                    </div>

                    <div className="rounded-xl bg-brand-bg/75 border border-brand-border/70 px-3 py-2 font-mono text-[11px] font-semibold text-brand-text truncate">
                      {topic.structure}
                    </div>
                  </div>
                </div>

                <div className="px-5 py-3.5 border-t border-brand-border/60 bg-brand-bg/25 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[11px] font-bold">
                    {topic.progress ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        ผ่านแล้ว {topic.progress.accuracy_pct}%
                      </span>
                    ) : (
                      <span className="font-mono text-brand-primary">+{topic.xpReward} XP</span>
                    )}
                    <span className="text-brand-muted font-normal">
                      · {topic.exercises.length} แบบฝึกหัด
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTopic(topic);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="inline-flex items-center gap-1 text-xs font-bold text-brand-primary group-hover:translate-x-0.5 transition-transform"
                  >
                    <span>{topic.progress ? "ทบทวน" : "เปิดเรียน"}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );

  if (user) {
    return (
      <AppShell user={user} activeLanguageName={`${activeLang.flag} ${activeLang.name}`}>
        {content}
      </AppShell>
    );
  }

  return (
    <div className="min-h-screen bg-brand-bg">
      <header className="sticky top-0 z-30 border-b border-brand-border bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <LingoraLogo href="/" />
          <div className="flex items-center gap-2.5">
            <LanguageSwitcher />
            <Link href="/login" className="lingora-btn-primary text-xs">
              เข้าสู่ระบบ
            </Link>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{content}</main>
    </div>
  );
}
