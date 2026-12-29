"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Headphones,
  Loader2,
  Repeat,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import { AppShell } from "@/components/ui/AppShell";
import { LingoraLogo } from "@/components/ui/Logo";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { Badge } from "@/components/ui/badge";
import { speakText, stopSpeech } from "@/lib/audio/tts";
import { tryRestoreSessionFromFirebase } from "@/lib/firebase/auth";
import {
  getStudioLanguage,
  STUDIO_LANGUAGES,
  STUDIO_LEVELS,
  type StudioCategory,
  type StudioThemeColor,
  type StudioWord,
} from "@/lib/listening-studio/types";
import type { UserProfile } from "@/types/lingora";

const THEME_CARD_STYLES: Record<
  StudioThemeColor,
  { artBg: string; pill: string; ring: string; activeChip: string }
> = {
  blue: {
    artBg: "from-blue-50 via-sky-50 to-indigo-100 border-blue-200/70",
    pill: "bg-blue-50 text-blue-700 border-blue-200",
    ring: "ring-blue-400/40",
    activeChip: "bg-blue-600 text-white border-blue-600 shadow-sm",
  },
  violet: {
    artBg: "from-violet-50 via-purple-50 to-fuchsia-100 border-violet-200/70",
    pill: "bg-violet-50 text-violet-700 border-violet-200",
    ring: "ring-violet-400/40",
    activeChip: "bg-violet-600 text-white border-violet-600 shadow-sm",
  },
  mint: {
    artBg: "from-emerald-50 via-teal-50 to-cyan-100 border-emerald-200/70",
    pill: "bg-emerald-50 text-emerald-700 border-emerald-200",
    ring: "ring-emerald-400/40",
    activeChip: "bg-emerald-600 text-white border-emerald-600 shadow-sm",
  },
  amber: {
    artBg: "from-amber-50 via-yellow-50 to-orange-100 border-amber-200/70",
    pill: "bg-amber-50 text-amber-800 border-amber-200",
    ring: "ring-amber-400/40",
    activeChip: "bg-amber-500 text-white border-amber-500 shadow-sm",
  },
  pink: {
    artBg: "from-pink-50 via-rose-50 to-fuchsia-100 border-pink-200/70",
    pill: "bg-pink-50 text-pink-700 border-pink-200",
    ring: "ring-pink-400/40",
    activeChip: "bg-pink-600 text-white border-pink-600 shadow-sm",
  },
};

function IllustrationArtwork({
  word,
  size = "md",
}: {
  word: StudioWord;
  size?: "md" | "lg";
}) {
  const theme =
    THEME_CARD_STYLES[word.category_theme_color || "blue"] || THEME_CARD_STYLES.blue;
  const dim = size === "lg" ? "h-40 w-40 rounded-3xl text-7xl" : "h-24 w-24 rounded-2xl text-5xl";

  if (word.image_url) {
    return (
      <div
        className={`relative overflow-hidden border shadow-inner shrink-0 ${
          size === "lg" ? "h-44 w-44 rounded-3xl" : "h-24 w-24 rounded-2xl"
        } ${theme.artBg}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={word.image_url}
          alt={word.meaning_th}
          className="h-full w-full object-cover"
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center border bg-gradient-to-br shadow-inner shrink-0 select-none overflow-hidden ${dim} ${theme.artBg}`}
    >
      {/* Decorative subtle vector circles for crisp editorial illustration feel */}
      <span className="pointer-events-none absolute -right-4 -top-4 h-16 w-16 rounded-full bg-white/60 blur-sm" />
      <span className="pointer-events-none absolute -bottom-3 -left-3 h-12 w-12 rounded-full bg-white/50" />
      <span className="relative z-10 drop-shadow-sm">{word.visual_emoji || "✨"}</span>
    </div>
  );
}

export default function VocabularyListeningStudioPage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [langCode, setLangCode] = useState<string>("en");
  const [categoryId, setCategoryId] = useState<string>("all");
  const [levelCode, setLevelCode] = useState<string>("all");
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalWords, setTotalWords] = useState<number>(0);
  const [langTotalWords, setLangTotalWords] = useState<number>(0);
  const [allLangsTotalWords, setAllLangsTotalWords] = useState<number>(0);
  const [levelCounts, setLevelCounts] = useState<Record<string, number>>({});
  const [searchInput, setSearchInput] = useState<string>("");
  const [debouncedQuery, setDebouncedQuery] = useState<string>("");
  const [categories, setCategories] = useState<StudioCategory[]>([]);
  const [words, setWords] = useState<StudioWord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [mode, setMode] = useState<"visual" | "audio_only">("visual");
  const [activeIdx, setActiveIdx] = useState<number>(0);
  const [revealed, setRevealed] = useState<boolean>(false);
  const [audioRate, setAudioRate] = useState<number>(0.95);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [repeatOn, setRepeatOn] = useState<boolean>(false);

  // Debounce search query smoothly & reset pagination
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
      setPage(1);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  const loadStudio = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        lang: langCode,
        category: categoryId,
        level: levelCode,
        page: String(page),
        limit: "36",
      });
      if (debouncedQuery) qs.set("q", debouncedQuery);

      const res = await fetch(`/api/listening-studio?${qs.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.user) {
        setUser(data.user);
      } else {
        const restored = await tryRestoreSessionFromFirebase();
        if (restored) setUser(restored);
      }
      setCategories(Array.isArray(data.categories) ? data.categories : []);
      setWords(Array.isArray(data.words) ? data.words : []);
      setTotalWords(Number(data.total || 0));
      setTotalPages(Number(data.totalPages || 1));
      setLangTotalWords(Number(data.langTotalWords || 0));
      setAllLangsTotalWords(Number(data.allLangsTotalWords || 0));
      setLevelCounts(data.levelCounts || {});
      setActiveIdx(0);
      setRevealed(false);
    } finally {
      setLoading(false);
    }
  }, [langCode, categoryId, levelCode, page, debouncedQuery]);

  useEffect(() => {
    loadStudio();
  }, [loadStudio]);

  const activeLang = getStudioLanguage(langCode);
  const activeWord = words[activeIdx] || null;

  const playWord = useCallback(
    (word: StudioWord, rateOverride?: number, allowRepeat = false) => {
      const chosenRate = rateOverride ?? audioRate;
      void speakText(word.term, {
        lang: activeLang.speechLocale,
        rate: chosenRate,
        onStart: () => setSpeakingId(word.id),
        onEnd: () => {
          setSpeakingId(null);
          if (allowRepeat && repeatOn) {
            window.setTimeout(() => {
              void speakText(word.term, {
                lang: activeLang.speechLocale,
                rate: chosenRate,
                onStart: () => setSpeakingId(word.id),
                onEnd: () => setSpeakingId(null),
                onError: () => setSpeakingId(null),
              });
            }, 650);
          }
        },
        onError: () => setSpeakingId(null),
      });
    },
    [activeLang.speechLocale, audioRate, repeatOn]
  );

  function playSentence(word: StudioWord) {
    if (!word.example_sentence) return;
    void speakText(word.example_sentence, {
      lang: activeLang.speechLocale,
      rate: Math.max(0.75, audioRate - 0.05),
      onStart: () => setSpeakingId(`${word.id}-ex`),
      onEnd: () => setSpeakingId(null),
      onError: () => setSpeakingId(null),
    });
  }

  function goNext() {
    if (words.length === 0) return;
    stopSpeech();
    setSpeakingId(null);
    const nextIdx = (activeIdx + 1) % words.length;
    setActiveIdx(nextIdx);
    setRevealed(false);
    if (mode === "audio_only" && words[nextIdx]) {
      playWord(words[nextIdx]);
    }
  }

  function goPrev() {
    if (words.length === 0) return;
    stopSpeech();
    setSpeakingId(null);
    const prevIdx = (activeIdx - 1 + words.length) % words.length;
    setActiveIdx(prevIdx);
    setRevealed(false);
    if (mode === "audio_only" && words[prevIdx]) {
      playWord(words[prevIdx]);
    }
  }

  const isAdmin = Boolean(user && (user.role === "admin" || user.isAdmin));

  const mainContent = (
    <div className="space-y-6">
      {/* Studio Hero Header */}
      <div className="rounded-3xl border border-brand-border bg-white overflow-hidden shadow-elevated">
        <div className="grid grid-cols-5 h-1.5">
          <div className="bg-brand-primary" />
          <div className="bg-brand-secondary" />
          <div className="bg-brand-mint" />
          <div className="bg-brand-amber" />
          <div className="bg-brand-pink" />
        </div>
        <div className="p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full bg-brand-primarySoft px-3 py-1 text-xs font-bold text-brand-primary">
              <Headphones className="h-3.5 w-3.5" />
              <span>VOCABULARY LISTENING STUDIO</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-brand-text">
              สตูดิโอฝึกฟังคำศัพท์พร้อมภาพและคำอ่านภาษาไทย
            </h1>
            <p className="text-sm text-brand-muted max-w-2xl">
              เรียนรู้คำศัพท์แยกหมวดหมู่ครบ 8 ภาษา พร้อมคำอ่านภาษาไทย ภาพประกอบ เสียงเจ้าของภาษา และโหมด{" "}
              <strong>Audio Only</strong> สำหรับฝึกฟังอย่างเดียวโดยไม่เห็นข้อความ
            </p>
            {allLangsTotalWords > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-bold">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-mintSoft px-3 py-1 text-brand-mint">
                  {categories.length} หมวดหมู่
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-primarySoft px-3 py-1 text-brand-primary font-mono">
                  {langTotalWords.toLocaleString()} คำในภาษา{activeLang.nativeName}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-secondarySoft px-3 py-1 text-brand-secondary font-mono">
                  รวมทั้งคลัง {allLangsTotalWords.toLocaleString()} คำ (A1–C1)
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {isAdmin && (
              <Link
                href="/admin?tab=listening-studio"
                className="inline-flex items-center gap-1.5 rounded-xl border border-brand-secondary/30 bg-brand-secondarySoft px-3.5 py-2.5 text-xs font-bold text-brand-secondary hover:bg-brand-secondary hover:text-white transition-colors"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>จัดการหมวด & คำศัพท์ (Admin)</span>
              </Link>
            )}

            {/* Mode Switcher */}
            <div className="inline-flex rounded-2xl border border-brand-border bg-brand-bg p-1">
              <button
                type="button"
                onClick={() => {
                  setMode("visual");
                  setRevealed(false);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
                  mode === "visual"
                    ? "bg-white text-brand-primary shadow-sm"
                    : "text-brand-muted hover:text-brand-text"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>ภาพและคำอ่าน</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("audio_only");
                  setRevealed(false);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
                  mode === "audio_only"
                    ? "bg-brand-primary text-white shadow-sm"
                    : "text-brand-muted hover:text-brand-text"
                }`}
              >
                <Headphones className="h-3.5 w-3.5" />
                <span>Audio Only</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Controls Strip: Languages + Search + Speed */}
      <div className="lingora-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* 8-Language Selector */}
          <div className="flex flex-wrap gap-1.5">
            {STUDIO_LANGUAGES.map((lang) => {
              const active = lang.code === langCode;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => {
                    stopSpeech();
                    setSpeakingId(null);
                    setLangCode(lang.code);
                    setPage(1);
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
              placeholder="ค้นหาคำศัพท์, คำอ่าน, ความหมาย..."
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

        {/* Category Filter Chips */}
        <div className="flex flex-wrap items-center gap-2 border-t border-brand-border pt-3.5">
          <button
            type="button"
            onClick={() => {
              setCategoryId("all");
              setPage(1);
            }}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${
              categoryId === "all"
                ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                : "bg-brand-bg text-brand-text border-brand-border hover:bg-white"
            }`}
          >
            <span>✨ ทั้งหมด</span>
            <span className="font-mono text-[10px] opacity-75">
              {categories.reduce((s, c) => s + Number(c.word_count || 0), 0).toLocaleString()}
            </span>
          </button>

          {categories.map((cat) => {
            const active = categoryId === cat.id || categoryId === cat.slug;
            const style = THEME_CARD_STYLES[cat.theme_color] || THEME_CARD_STYLES.blue;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setCategoryId(cat.id);
                  setPage(1);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${
                  active
                    ? style.activeChip
                    : "bg-white text-brand-text border-brand-border hover:bg-brand-bg"
                }`}
              >
                <span>{cat.emoji}</span>
                <span>{cat.name_th}</span>
                <span className="font-mono text-[10px] opacity-75">
                  {Number(cat.word_count || 0).toLocaleString()}
                </span>
              </button>
            );
          })}
        </div>

        {/* CEFR Level Filter Chips */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-brand-border pt-3 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-brand-muted mr-1">ระดับความยาก:</span>
            <button
              type="button"
              onClick={() => {
                setLevelCode("all");
                setPage(1);
              }}
              className={`rounded-full border px-3 py-1 font-bold transition-colors ${
                levelCode === "all"
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-brand-muted border-brand-border hover:text-brand-text"
              }`}
            >
              ทุกระดับ
            </button>
            {STUDIO_LEVELS.map((lvl) => {
              const active = levelCode === lvl.code;
              const cnt = Number(levelCounts[lvl.code] || 0);
              return (
                <button
                  key={lvl.code}
                  type="button"
                  onClick={() => {
                    setLevelCode(lvl.code);
                    setPage(1);
                  }}
                  className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 font-bold transition-colors ${
                    active
                      ? "bg-brand-primary text-white border-brand-primary shadow-xs"
                      : `${lvl.badgeClass} opacity-85 hover:opacity-100`
                  }`}
                >
                  <span>{lvl.labelTh}</span>
                  <span className="font-mono text-[10px] opacity-80">{cnt}</span>
                </button>
              );
            })}
          </div>
          <span className="font-mono text-[11px] font-semibold text-brand-muted">
            พบ {totalWords.toLocaleString()} คำ
          </span>
        </div>

        {/* Playback Speed & Repeat Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-brand-border pt-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-brand-muted">ความเร็วเสียง:</span>
            {[
              { label: "0.7x ช้า", val: 0.7 },
              { label: "0.95x ปกติ", val: 0.95 },
              { label: "1.15x เร็ว", val: 1.15 },
            ].map((spd) => (
              <button
                key={spd.val}
                type="button"
                onClick={() => setAudioRate(spd.val)}
                className={`rounded-lg border px-2.5 py-1 font-mono font-bold transition-colors ${
                  audioRate === spd.val
                    ? "border-brand-primary bg-brand-primarySoft text-brand-primary"
                    : "border-brand-border bg-white text-brand-muted hover:text-brand-text"
                }`}
              >
                {spd.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setRepeatOn((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 font-bold transition-colors ${
              repeatOn
                ? "border-brand-mint bg-brand-mintSoft text-brand-mint"
                : "border-brand-border bg-white text-brand-muted hover:text-brand-text"
            }`}
          >
            <Repeat className="h-3.5 w-3.5" />
            <span>ฟังซ้ำ 2 รอบ: {repeatOn ? "เปิด" : "ปิด"}</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      {loading ? (
        <div className="lingora-card p-14 flex items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-brand-primary" />
        </div>
      ) : words.length === 0 ? (
        <div className="lingora-card p-12 text-center space-y-3">
          <div className="text-4xl">🔎</div>
          <h2 className="text-lg font-bold text-brand-text">ไม่พบคำศัพท์ที่ตรงกับคำค้นหา</h2>
          <p className="text-sm text-brand-muted">
            ลองเปลี่ยนคำค้นหา เลือกหมวดหมู่ทั้งหมด หรือเพิ่มคำศัพท์ใหม่ได้จากหน้า Admin Console
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchInput("");
              setCategoryId("all");
              setLevelCode("all");
              setPage(1);
            }}
            className="lingora-btn-secondary text-xs"
          >
            ล้างตัวกรอง
          </button>
        </div>
      ) : mode === "audio_only" && activeWord ? (
        /* AUDIO ONLY FOCUS MODE */
        <div className="max-w-2xl mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeWord.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="rounded-3xl border-2 border-brand-primary/25 bg-white p-6 sm:p-10 text-center space-y-6 shadow-elevated"
            >
              <div className="flex items-center justify-between text-xs font-bold text-brand-muted">
                <Badge variant="violet" className="font-mono">
                  {activeLang.flag} {activeLang.name.toUpperCase()} · AUDIO ONLY
                </Badge>
                <span className="font-mono">
                  {activeIdx + 1} / {words.length}
                </span>
              </div>

              {/* Hidden vs Revealed Visual & Text */}
              {!revealed ? (
                <div className="py-8 space-y-5">
                  <div className="mx-auto flex h-32 w-32 items-center justify-center rounded-full bg-gradient-to-br from-brand-primarySoft via-brand-secondarySoft to-brand-pinkSoft border-2 border-brand-primary/20 shadow-inner">
                    <div className="flex items-end gap-1.5 h-12">
                      {[35, 80, 55, 100, 65, 90, 40].map((h, i) => (
                        <motion.span
                          key={i}
                          animate={
                            speakingId === activeWord.id
                              ? { height: ["24%", `${h}%`, "24%"] }
                              : { height: "28%" }
                          }
                          transition={{
                            duration: 0.45,
                            repeat: speakingId === activeWord.id ? Infinity : 0,
                            delay: i * 0.06,
                          }}
                          className="w-2 rounded-full bg-brand-primary"
                        />
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <h2 className="text-lg font-bold text-brand-text">
                      ฟังเสียงอย่างเดียวแล้วลองนึกความหมาย
                    </h2>
                    <p className="text-xs text-brand-muted">
                      ข้อความ ภาพ และคำอ่านภาษาไทยถูกซ่อนไว้เพื่อฝึกทักษะการฟังจริง
                    </p>
                  </div>
                </div>
              ) : (
                <div className="py-2 space-y-4">
                  <div className="flex justify-center">
                    <IllustrationArtwork word={activeWord} size="lg" />
                  </div>
                  <div className="space-y-1">
                    <Badge variant="neutral" className="text-[11px]">
                      {activeWord.category_emoji} {activeWord.category_name_th}
                    </Badge>
                    <div className="text-3xl sm:text-4xl font-black text-brand-text pt-1">
                      {activeWord.term}
                    </div>
                    <div className="inline-flex items-center rounded-full bg-brand-primarySoft px-4 py-1 text-sm font-bold text-brand-primary">
                      คำอ่าน: {activeWord.thai_reading}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-brand-border bg-brand-bg/60 p-4 max-w-md mx-auto space-y-1">
                    <div className="text-lg font-bold text-brand-text">
                      {activeWord.meaning_th}
                    </div>
                    {activeWord.meaning_en && (
                      <div className="text-xs text-brand-muted">{activeWord.meaning_en}</div>
                    )}
                  </div>
                  {activeWord.example_sentence && (
                    <div className="rounded-xl bg-brand-mintSoft/55 p-3 text-xs text-brand-text max-w-md mx-auto">
                      <div className="font-semibold">{activeWord.example_sentence}</div>
                      <div className="text-brand-muted mt-0.5">{activeWord.example_meaning_th}</div>
                    </div>
                  )}
                </div>
              )}

              {/* Big Tactile Audio Playback Controls */}
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => playWord(activeWord, audioRate, true)}
                  className="inline-flex items-center gap-2.5 rounded-2xl bg-gradient-to-r from-brand-primary to-brand-secondary px-7 py-3.5 text-sm font-extrabold text-white shadow-md transition-all hover:brightness-110 active:scale-[0.98]"
                >
                  <Volume2 className={`h-5 w-5 ${speakingId === activeWord.id ? "animate-pulse" : ""}`} />
                  <span>กดฟังเสียง / ฟังซ้ำ</span>
                </button>
                <button
                  type="button"
                  onClick={() => playWord(activeWord, 0.7, false)}
                  className="inline-flex items-center gap-2 rounded-2xl border-2 border-brand-amber bg-brand-amberSoft px-4 py-3 text-sm font-bold text-[#9A6B00] hover:brightness-95"
                >
                  <span>🐢</span>
                  <span>ช้า 0.7x</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-brand-border pt-5">
                <button
                  type="button"
                  onClick={goPrev}
                  className="lingora-btn-secondary py-2.5 px-4 text-xs"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>คำก่อนหน้า</span>
                </button>

                <button
                  type="button"
                  onClick={() => setRevealed((v) => !v)}
                  className="inline-flex items-center gap-2 rounded-xl border border-brand-secondary/30 bg-brand-secondarySoft px-4 py-2.5 text-xs font-bold text-brand-secondary hover:bg-brand-secondary hover:text-white transition-colors"
                >
                  {revealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  <span>{revealed ? "ซ่อนคำเฉลย" : "เฉลยคำศัพท์ & คำอ่าน"}</span>
                </button>

                <button
                  type="button"
                  onClick={goNext}
                  className="lingora-btn-primary py-2.5 px-4 text-xs"
                >
                  <span>คำถัดไป</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      ) : (
        /* VISUAL & PHONETIC CARDS GRID */
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {words.map((word, idx) => {
            const theme =
              THEME_CARD_STYLES[word.category_theme_color || "blue"] || THEME_CARD_STYLES.blue;
            const isSpeakingThis = speakingId === word.id;
            return (
              <motion.div
                key={word.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, delay: Math.min(idx * 0.02, 0.25) }}
                className={`group rounded-2xl border bg-white p-5 flex flex-col justify-between gap-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${
                  isSpeakingThis ? `border-brand-primary ring-2 ${theme.ring}` : "border-brand-border"
                }`}
              >
                <div className="flex items-start gap-4">
                  <IllustrationArtwork word={word} size="md" />

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${theme.pill}`}
                      >
                        <span>{word.category_emoji}</span>
                        <span>{word.category_name_th}</span>
                      </span>
                      {word.level_code && (
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold ${
                            STUDIO_LEVELS.find((l) => l.code === word.level_code)?.badgeClass ||
                            "bg-slate-50 text-slate-600 border-slate-200"
                          }`}
                        >
                          {word.level_code}
                        </span>
                      )}
                    </div>

                    <div className="text-xl font-black text-brand-text leading-snug break-words">
                      {word.term}
                    </div>

                    <div className="text-xs font-bold text-brand-primary">
                      คำอ่าน: {word.thai_reading}
                    </div>

                    <div className="text-sm font-semibold text-slate-800">
                      {word.meaning_th}
                      {word.meaning_en && (
                        <span className="ml-1.5 text-xs font-normal text-brand-muted">
                          ({word.meaning_en})
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {word.example_sentence && (
                  <div className="rounded-xl bg-brand-bg/70 border border-brand-border/70 p-3 flex items-start justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-brand-text leading-relaxed">
                        {word.example_sentence}
                      </div>
                      <div className="text-brand-muted mt-0.5">{word.example_meaning_th}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => playSentence(word)}
                      aria-label="Listen to example sentence"
                      className="rounded-lg bg-white border border-brand-border p-1.5 text-brand-primary hover:bg-brand-primarySoft shrink-0"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-brand-border/60">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => playWord(word, audioRate, true)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-brand-primaryHover transition-colors"
                    >
                      <Volume2 className={`h-3.5 w-3.5 ${isSpeakingThis ? "animate-pulse" : ""}`} />
                      <span>ฟังเสียง</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => playWord(word, 0.7, false)}
                      className="inline-flex items-center gap-1 rounded-xl border border-brand-border bg-brand-bg px-2.5 py-2 text-xs font-bold text-brand-text hover:bg-white"
                      title="ฟังเสียงช้า 0.7x"
                    >
                      <RotateCcw className="h-3 w-3 text-[#9A6B00]" />
                      <span>0.7x</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveIdx(idx);
                      setMode("audio_only");
                      setRevealed(false);
                      playWord(word, audioRate, false);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-secondary hover:underline"
                  >
                    <Headphones className="h-3.5 w-3.5" />
                    <span>ฝึกฟังเดี่ยว</span>
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Pagination Bar */}
      {!loading && totalPages > 1 && (
        <div className="lingora-card px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-brand-muted font-medium">
            แสดงหน้า <strong className="text-brand-text font-mono">{page}</strong> /{" "}
            <strong className="text-brand-text font-mono">{totalPages}</strong>{" "}
            (ทั้งหมด <strong className="text-brand-text font-mono">{totalWords.toLocaleString()}</strong> คำ)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => {
                setPage((p) => Math.max(1, p - 1));
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="lingora-btn-secondary py-1.5 px-3 text-xs disabled:opacity-40"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>ก่อนหน้า</span>
            </button>
            <span className="rounded-lg bg-brand-bg border border-brand-border px-3 py-1.5 font-mono font-bold text-brand-text">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => {
                setPage((p) => Math.min(totalPages, p + 1));
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="lingora-btn-primary py-1.5 px-3 text-xs disabled:opacity-40"
            >
              <span>ถัดไป</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );

  if (user) {
    return (
      <AppShell user={user} activeLanguageName={`${activeLang.flag} ${activeLang.name}`}>
        {mainContent}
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
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{mainContent}</main>
    </div>
  );
}
