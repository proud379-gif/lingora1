"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ExternalLink,
  Headphones,
  Loader2,
  Plus,
  Search,
  Trash2,
  Volume2,
} from "lucide-react";
import { speakText } from "@/lib/audio/tts";
import {
  getStudioLanguage,
  STUDIO_LANGUAGES,
  STUDIO_LEVELS,
  type StudioCategory,
  type StudioLevelCode,
  type StudioThemeColor,
  type StudioWord,
} from "@/lib/listening-studio/types";

interface ListeningStudioManagerProps {
  onStatusNotice: (msg: string, type?: "success" | "error") => void;
}

export function ListeningStudioManager({
  onStatusNotice,
}: ListeningStudioManagerProps) {
  const [categories, setCategories] = useState<StudioCategory[]>([]);
  const [words, setWords] = useState<StudioWord[]>([]);
  const [filterLang, setFilterLang] = useState<string>("all");
  const [filterCategoryId, setFilterCategoryId] = useState<string>("all");
  const [wordSearch, setWordSearch] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");
  const [totalWords, setTotalWords] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);

  const [newCategory, setNewCategory] = useState({
    nameTh: "",
    nameEn: "",
    descriptionTh: "",
    emoji: "🎧",
    themeColor: "blue" as StudioThemeColor,
  });

  const [newWord, setNewWord] = useState({
    categoryId: "",
    languageCode: "en",
    levelCode: "A1" as StudioLevelCode,
    term: "",
    thaiReading: "",
    meaningTh: "",
    meaningEn: "",
    visualEmoji: "✨",
    imageUrl: "",
    exampleSentence: "",
    exampleMeaningTh: "",
  });

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearch(wordSearch.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(t);
  }, [wordSearch]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: "80",
      });
      if (filterLang !== "all") qs.set("lang", filterLang);
      if (filterCategoryId !== "all") qs.set("categoryId", filterCategoryId);
      if (debouncedSearch) qs.set("q", debouncedSearch);
      const res = await fetch(`/api/admin/listening-studio?${qs.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (res.ok) {
        const cats = (json.categories || []) as StudioCategory[];
        setCategories(cats);
        setWords((json.words || []) as StudioWord[]);
        setTotalWords(Number(json.totalWords || 0));
        setTotalPages(Number(json.totalPages || 1));
        setNewWord((prev) => ({
          ...prev,
          categoryId: prev.categoryId || cats[0]?.id || "",
        }));
      }
    } finally {
      setLoading(false);
    }
  }, [filterLang, filterCategoryId, debouncedSearch, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/listening-studio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entity: "category", ...newCategory }),
      });
      const data = await res.json();
      if (res.ok) {
        onStatusNotice("เพิ่มหมวดหมู่ Listening Studio สำเร็จแล้ว", "success");
        setNewCategory({
          nameTh: "",
          nameEn: "",
          descriptionTh: "",
          emoji: "🎧",
          themeColor: "blue",
        });
        await loadData();
      } else {
        onStatusNotice(data.error || "เพิ่มหมวดหมู่ไม่สำเร็จ", "error");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleAddWord(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/listening-studio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entity: "word",
          ...newWord,
          imageUrl: newWord.imageUrl.trim() || null,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        onStatusNotice("เพิ่มคำศัพท์พร้อมคำอ่านภาษาไทยสำเร็จแล้ว", "success");
        setNewWord((prev) => ({
          ...prev,
          term: "",
          thaiReading: "",
          meaningTh: "",
          meaningEn: "",
          visualEmoji: "✨",
          imageUrl: "",
          exampleSentence: "",
          exampleMeaningTh: "",
        }));
        await loadData();
      } else {
        onStatusNotice(data.error || "เพิ่มคำศัพท์ไม่สำเร็จ", "error");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(entity: "category" | "word", id: string, label: string) {
    const res = await fetch(
      `/api/admin/listening-studio?entity=${encodeURIComponent(entity)}&id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      onStatusNotice(`ลบ ${label} เรียบร้อยแล้ว`, "success");
      await loadData();
    } else {
      onStatusNotice("ไม่สามารถลบรายการนี้ได้", "error");
    }
  }

  const filteredWords = words;

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-brand-primary/20 bg-brand-primarySoft/45 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-brand-primary">
            <Headphones className="h-4 w-4" />
            <span>Vocabulary Listening Studio CMS</span>
          </div>
          <p className="text-xs text-brand-text">
            เพิ่ม/ลบหมวดหมู่ใหม่และคำศัพท์พร้อมคำอ่านภาษาไทย ภาพประกอบ (Emoji หรือ URL รูปภาพ) และทดสอบฟังเสียงได้ทันที
          </p>
        </div>
        <Link
          href="/listening-studio"
          className="lingora-btn-primary py-2 px-4 text-xs shrink-0"
        >
          <span>เปิดดูหน้า Listening Studio</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Add Category & Add Word Forms */}
      <div className="grid lg:grid-cols-2 gap-6">
        <form onSubmit={handleAddCategory} className="lingora-card p-5 space-y-3">
          <h2 className="text-sm font-bold text-brand-text flex items-center gap-1.5">
            <Plus className="h-4 w-4 text-brand-primary" />
            <span>เพิ่มหมวดหมู่คำศัพท์ใหม่</span>
          </h2>
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              placeholder="ชื่อหมวด (ภาษาไทย) เช่น ดนตรี"
              value={newCategory.nameTh}
              onChange={(e) => setNewCategory({ ...newCategory, nameTh: e.target.value })}
              className="lingora-input text-xs"
              required
            />
            <input
              type="text"
              placeholder="ชื่อหมวด (EN) เช่น Music"
              value={newCategory.nameEn}
              onChange={(e) => setNewCategory({ ...newCategory, nameEn: e.target.value })}
              className="lingora-input text-xs"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              placeholder="อีโมจิ เช่น 🎵"
              value={newCategory.emoji}
              onChange={(e) => setNewCategory({ ...newCategory, emoji: e.target.value })}
              className="lingora-input text-xs"
            />
            <select
              value={newCategory.themeColor}
              onChange={(e) =>
                setNewCategory({ ...newCategory, themeColor: e.target.value as StudioThemeColor })
              }
              className="lingora-input text-xs"
            >
              <option value="blue">สีฟ้า (Blue)</option>
              <option value="violet">สีม่วง (Violet)</option>
              <option value="mint">สีมิ้นต์ (Mint)</option>
              <option value="amber">สีเหลืองทอง (Amber)</option>
              <option value="pink">สีชมพู (Pink)</option>
            </select>
          </div>
          <input
            type="text"
            placeholder="คำอธิบายสั้น ๆ (ไม่บังคับ)"
            value={newCategory.descriptionTh}
            onChange={(e) => setNewCategory({ ...newCategory, descriptionTh: e.target.value })}
            className="lingora-input text-xs"
          />
          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="lingora-btn-primary py-2 text-xs">
              บันทึกหมวดหมู่ใหม่
            </button>
          </div>
        </form>

        <form onSubmit={handleAddWord} className="lingora-card p-5 space-y-3">
          <h2 className="text-sm font-bold text-brand-text flex items-center gap-1.5">
            <Plus className="h-4 w-4 text-brand-secondary" />
            <span>เพิ่มคำศัพท์พร้อมคำอ่านภาษาไทย</span>
          </h2>
          <div className="grid grid-cols-3 gap-2.5">
            <select
              value={newWord.categoryId}
              onChange={(e) => setNewWord({ ...newWord, categoryId: e.target.value })}
              className="lingora-input text-xs"
              required
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.emoji} {c.name_th} ({c.name_en})
                </option>
              ))}
            </select>
            <select
              value={newWord.languageCode}
              onChange={(e) => setNewWord({ ...newWord, languageCode: e.target.value })}
              className="lingora-input text-xs"
            >
              {STUDIO_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.flag} {l.name} ({l.nativeName})
                </option>
              ))}
            </select>
            <select
              value={newWord.levelCode}
              onChange={(e) => setNewWord({ ...newWord, levelCode: e.target.value as StudioLevelCode })}
              className="lingora-input text-xs"
            >
              {STUDIO_LEVELS.map((lv) => (
                <option key={lv.code} value={lv.code}>
                  {lv.labelTh}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-12 gap-2.5">
            <input
              type="text"
              placeholder="คำศัพท์ เช่น Guitar / ギター"
              value={newWord.term}
              onChange={(e) => setNewWord({ ...newWord, term: e.target.value })}
              className="lingora-input text-xs col-span-9"
              required
            />
            <button
              type="button"
              onClick={() => {
                if (!newWord.term.trim()) return;
                void speakText(newWord.term, {
                  lang: getStudioLanguage(newWord.languageCode).speechLocale,
                  rate: 0.95,
                });
              }}
              className="col-span-3 lingora-btn-secondary py-2 px-2 text-xs"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>ฟังเสียง</span>
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              placeholder="คำอ่านภาษาไทย เช่น กี-ตาร์"
              value={newWord.thaiReading}
              onChange={(e) => setNewWord({ ...newWord, thaiReading: e.target.value })}
              className="lingora-input text-xs"
              required
            />
            <input
              type="text"
              placeholder="ความหมายภาษาไทย"
              value={newWord.meaningTh}
              onChange={(e) => setNewWord({ ...newWord, meaningTh: e.target.value })}
              className="lingora-input text-xs"
              required
            />
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <input
              type="text"
              placeholder="ความหมายอังกฤษ"
              value={newWord.meaningEn}
              onChange={(e) => setNewWord({ ...newWord, meaningEn: e.target.value })}
              className="lingora-input text-xs"
            />
            <input
              type="text"
              placeholder="อีโมจิ เช่น 🎸"
              value={newWord.visualEmoji}
              onChange={(e) => setNewWord({ ...newWord, visualEmoji: e.target.value })}
              className="lingora-input text-xs"
            />
            <input
              type="url"
              placeholder="Image URL (ถ้ามี)"
              value={newWord.imageUrl}
              onChange={(e) => setNewWord({ ...newWord, imageUrl: e.target.value })}
              className="lingora-input text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              placeholder="ประโยคตัวอย่าง (ไม่บังคับ)"
              value={newWord.exampleSentence}
              onChange={(e) => setNewWord({ ...newWord, exampleSentence: e.target.value })}
              className="lingora-input text-xs"
            />
            <input
              type="text"
              placeholder="คำแปลประโยคตัวอย่าง"
              value={newWord.exampleMeaningTh}
              onChange={(e) => setNewWord({ ...newWord, exampleMeaningTh: e.target.value })}
              className="lingora-input text-xs"
            />
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="lingora-btn-primary py-2 text-xs">
              บันทึกคำศัพท์
            </button>
          </div>
        </form>
      </div>

      {/* Categories Table */}
      <div className="lingora-card overflow-x-auto">
        <div className="border-b border-brand-border px-5 py-3.5 text-sm font-bold text-brand-text">
          หมวดหมู่ทั้งหมด ({categories.length})
        </div>
        <div className="flex flex-wrap gap-2.5 p-4">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="inline-flex items-center gap-2 rounded-xl border border-brand-border bg-brand-bg/50 px-3 py-2 text-xs"
            >
              <span className="text-base">{cat.emoji}</span>
              <div>
                <span className="font-bold text-brand-text">{cat.name_th}</span>
                <span className="ml-1.5 text-brand-muted">
                  ({cat.name_en}) · {Number(cat.word_count || 0)} คำ
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleDelete("category", cat.id, cat.name_th)}
                aria-label={`Delete ${cat.name_th}`}
                className="ml-1 rounded p-1 text-brand-danger hover:bg-brand-danger/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Words Directory & Filters */}
      <div className="lingora-card overflow-x-auto">
        <div className="border-b border-brand-border px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-sm font-bold text-brand-text">
            รายการคำศัพท์ใน Listening Studio ({totalWords.toLocaleString()} คำ)
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filterLang}
              onChange={(e) => {
                setFilterLang(e.target.value);
                setPage(1);
              }}
              className="lingora-input py-1.5 text-xs w-36"
            >
              <option value="all">ทุกภาษา (8)</option>
              {STUDIO_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.flag} {l.name}
                </option>
              ))}
            </select>
            <select
              value={filterCategoryId}
              onChange={(e) => {
                setFilterCategoryId(e.target.value);
                setPage(1);
              }}
              className="lingora-input py-1.5 text-xs w-40"
            >
              <option value="all">ทุกหมวดหมู่</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.emoji} {c.name_th}
                </option>
              ))}
            </select>
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-brand-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={wordSearch}
                onChange={(e) => setWordSearch(e.target.value)}
                placeholder="ค้นหา..."
                className="lingora-input py-1.5 pl-8 text-xs w-40"
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="p-10 flex justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-brand-primary" />
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-brand-border bg-brand-bg/50 text-brand-muted uppercase">
              <tr>
                <th className="px-4 py-2.5">ภาพ</th>
                <th className="px-4 py-2.5">คำศัพท์</th>
                <th className="px-4 py-2.5">คำอ่านไทย</th>
                <th className="px-4 py-2.5">ความหมาย</th>
                <th className="px-4 py-2.5">ภาษา / หมวด</th>
                <th className="px-4 py-2.5 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {filteredWords.slice(0, 80).map((w) => (
                <tr key={w.id}>
                  <td className="px-4 py-2.5 text-lg">{w.visual_emoji}</td>
                  <td className="px-4 py-2.5 font-bold text-brand-text">{w.term}</td>
                  <td className="px-4 py-2.5 text-brand-primary font-medium">{w.thai_reading}</td>
                  <td className="px-4 py-2.5">{w.meaning_th}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px]">
                    {w.language_code.toUpperCase()} · {w.level_code || "A1"} · {w.category_name_th}
                  </td>
                  <td className="px-4 py-2.5 text-right space-x-1 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() =>
                        void speakText(w.term, {
                          lang: getStudioLanguage(w.language_code).speechLocale,
                          rate: 0.95,
                        })
                      }
                      aria-label={`Play ${w.term}`}
                      className="inline-flex rounded p-1.5 text-brand-primary hover:bg-brand-primarySoft"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete("word", w.id, w.term)}
                      aria-label={`Delete ${w.term}`}
                      className="inline-flex rounded p-1.5 text-brand-danger hover:bg-brand-danger/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {!loading && totalPages > 1 && (
          <div className="border-t border-brand-border px-5 py-3 flex items-center justify-between text-xs">
            <span className="text-brand-muted">
              หน้า <strong className="font-mono text-brand-text">{page}</strong> /{" "}
              <strong className="font-mono text-brand-text">{totalPages}</strong>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="lingora-btn-secondary py-1 px-3 text-xs disabled:opacity-40"
              >
                ก่อนหน้า
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="lingora-btn-primary py-1 px-3 text-xs disabled:opacity-40"
              >
                ถัดไป
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
