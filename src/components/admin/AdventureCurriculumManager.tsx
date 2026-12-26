"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Cloud,
  Download,
  Edit3,
  FileJson,
  FolderPlus,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  X,
} from "lucide-react";
import {
  DEFAULT_ADVENTURE_TRACKS,
  cloneAdventureTrack,
  type AdventureLanguageTrack,
  type AdventureStage,
  type AdventureUnit,
  type AdventureVocabItem,
  type UnitTheme,
} from "@/lib/adventure/paths";
import {
  loadCustomTracksLocal,
  mergeAdventureTracks,
  normalizeAndValidateTrack,
  recalculateTrackOrder,
  removeCustomTrackLocal,
  saveCustomTrackLocal,
} from "@/lib/adventure/store";
import {
  deleteAdventureTrackFromFirestore,
  syncAdventureTrackToFirestore,
} from "@/lib/firebase/auth";
import { playTapSound } from "@/lib/gamification/sound";
import { speakText as speakWithFallback } from "@/lib/audio/tts";

interface AdventureCurriculumManagerProps {
  onStatusNotice?: (message: string) => void;
  onSavedCurriculum?: () => void;
}

const THEME_OPTIONS: Array<{ value: UnitTheme; label: string; dotClass: string }> = [
  { value: "lime", label: "เขียวมิ้นต์ (Lime)", dotClass: "bg-brand-lime" },
  { value: "sky", label: "ฟ้าสดใส (Sky)", dotClass: "bg-brand-sky" },
  { value: "pink", label: "ชมพู (Pink)", dotClass: "bg-brand-pink" },
  { value: "gold", label: "เหลืองทอง (Gold)", dotClass: "bg-brand-gold" },
  { value: "violet", label: "ม่วง (Violet)", dotClass: "bg-brand-secondary" },
];

const QUICK_EMOJIS = ["👋", "☀️", "🙏", "🍽️", "☕", "🚆", "🏨", "🛍️", "💬", "❤️", "😊", "📸", "🧭", "🎯"];

function makeEmptyVocabForm(): Omit<AdventureVocabItem, "id" | "tokens"> & { tokensText: string } {
  return {
    emoji: "✨",
    term: "",
    phonetic: "",
    meaningTh: "",
    meaningEn: "",
    exampleTarget: "",
    exampleTh: "",
    exampleEn: "",
    tokensText: "",
  };
}

export function AdventureCurriculumManager({
  onStatusNotice,
  onSavedCurriculum,
}: AdventureCurriculumManagerProps) {
  const [tracks, setTracks] = useState<AdventureLanguageTrack[]>(() =>
    DEFAULT_ADVENTURE_TRACKS.map(cloneAdventureTrack)
  );
  const [selectedLangCode, setSelectedLangCode] = useState<string>("th");
  const [selectedUnitId, setSelectedUnitId] = useState<string>("");
  const [selectedStageId, setSelectedStageId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncBadge, setSyncBadge] = useState<string>("");
  const [isSpeakingTest, setIsSpeakingTest] = useState(false);

  // Unit form modal/panel state
  const [unitFormMode, setUnitFormMode] = useState<"closed" | "add" | "edit">("closed");
  const [unitForm, setUnitForm] = useState<{
    id?: string;
    emoji: string;
    theme: UnitTheme;
    titleTh: string;
    titleEn: string;
    descTh: string;
    descEn: string;
  }>({
    emoji: "🌟",
    theme: "lime",
    titleTh: "",
    titleEn: "",
    descTh: "",
    descEn: "",
  });

  // Stage form modal/panel state
  const [stageFormMode, setStageFormMode] = useState<"closed" | "add" | "edit">("closed");
  const [stageForm, setStageForm] = useState<{
    id?: string;
    unitId: string;
    emoji: string;
    titleTh: string;
    titleEn: string;
    subtitleTh: string;
    xpReward: number;
    linkedLessonId: string;
  }>({
    unitId: "",
    emoji: "⭐",
    titleTh: "",
    titleEn: "",
    subtitleTh: "",
    xpReward: 25,
    linkedLessonId: "lesson-th-1",
  });

  // Vocabulary card form
  const [vocabFormOpen, setVocabFormOpen] = useState(false);
  const [editingVocabId, setEditingVocabId] = useState<string | null>(null);
  const [vocabForm, setVocabForm] = useState(makeEmptyVocabForm);

  // Import JSON modal
  const [importOpen, setImportOpen] = useState(false);
  const [importJsonText, setImportJsonText] = useState("");
  const [importError, setImportError] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadCurriculum = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/adventure", { cache: "no-store" });
      const data = await res.json();
      const localOverrides = loadCustomTracksLocal();
      const serverTracks: AdventureLanguageTrack[] = Array.isArray(data?.tracks)
        ? data.tracks
        : DEFAULT_ADVENTURE_TRACKS.map(cloneAdventureTrack);

      const merged = mergeAdventureTracks(serverTracks, localOverrides);
      setTracks(merged);
    } catch {
      const merged = mergeAdventureTracks(DEFAULT_ADVENTURE_TRACKS, loadCustomTracksLocal());
      setTracks(merged);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCurriculum();
  }, [loadCurriculum]);

  const activeTrack = useMemo(
    () => tracks.find((t) => t.code === selectedLangCode) || tracks[0],
    [tracks, selectedLangCode]
  );

  useEffect(() => {
    if (!activeTrack) return;
    const validUnit = activeTrack.units.find((u) => u.id === selectedUnitId) || activeTrack.units[0];
    if (validUnit && validUnit.id !== selectedUnitId) {
      setSelectedUnitId(validUnit.id);
    } else if (!validUnit) {
      setSelectedUnitId("");
    }
    const targetUnit = validUnit;
    const validStage =
      targetUnit?.stages.find((s) => s.id === selectedStageId) || targetUnit?.stages[0];
    if (validStage && validStage.id !== selectedStageId) {
      setSelectedStageId(validStage.id);
    } else if (!validStage) {
      setSelectedStageId("");
    }
  }, [activeTrack, selectedUnitId, selectedStageId]);

  const activeUnit = useMemo(
    () => activeTrack?.units.find((u) => u.id === selectedUnitId) || activeTrack?.units[0] || null,
    [activeTrack, selectedUnitId]
  );

  const activeStage = useMemo(
    () => activeUnit?.stages.find((s) => s.id === selectedStageId) || activeUnit?.stages[0] || null,
    [activeUnit, selectedStageId]
  );

  const statsSummary = useMemo(() => {
    if (!activeTrack) return { unitCount: 0, stageCount: 0, vocabCount: 0 };
    const unitCount = activeTrack.units.length;
    const stageCount = activeTrack.units.reduce((sum, u) => sum + u.stages.length, 0);
    const vocabCount = activeTrack.units.reduce(
      (sum, u) => sum + u.stages.reduce((sSum, st) => sSum + st.vocab.length, 0),
      0
    );
    return { unitCount, stageCount, vocabCount };
  }, [activeTrack]);

  function testSpeakAudio(text: string, locale: string, rate = 0.95) {
    if (!text.trim()) return;
    playTapSound();
    void speakWithFallback(text.trim(), {
      lang: locale || activeTrack?.speechLocale || "en-US",
      rate,
      onStart: () => setIsSpeakingTest(true),
      onEnd: () => setIsSpeakingTest(false),
      onError: () => setIsSpeakingTest(false),
    });
  }

  async function persistTrack(updatedTrack: AdventureLanguageTrack, successMessage: string) {
    const ordered = recalculateTrackOrder(updatedTrack);
    ordered.isCustomized = true;
    ordered.updatedAt = new Date().toISOString();

    setTracks((prev) => prev.map((t) => (t.code === ordered.code ? ordered : t)));
    saveCustomTrackLocal(ordered);

    setSaving(true);
    try {
      const res = await fetch("/api/admin/adventure", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ track: ordered }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "บันทึกเซิร์ฟเวอร์ไม่สำเร็จ");
      }
      const savedFirestore = await syncAdventureTrackToFirestore(ordered);
      setSyncBadge(
        savedFirestore
          ? "บันทึก SQLite + Firebase + สำรองเครื่องสำเร็จ"
          : "บันทึกฐานข้อมูลเซิร์ฟเวอร์ + localStorage สำเร็จ"
      );
      onStatusNotice?.(successMessage);
      onSavedCurriculum?.();
    } catch {
      setSyncBadge("บันทึกใน localStorage สำเร็จ (โหมดออฟไลน์)");
      onStatusNotice?.(`${successMessage} (บันทึกสำรองในเครื่อง)`);
    } finally {
      setSaving(false);
    }
  }

  // --- UNIT ACTIONS ---
  function openAddUnit() {
    setUnitFormMode("add");
    setUnitForm({
      emoji: "🚀",
      theme: "lime",
      titleTh: `Unit ${activeTrack.units.length + 1}: หัวข้อบทเรียนใหม่`,
      titleEn: `Unit ${activeTrack.units.length + 1}: New Topic`,
      descTh: "คำอธิบายบทเรียนและเป้าหมายคำศัพท์ใหม่",
      descEn: "Description for the newly added unit",
    });
  }

  function openEditUnit(unit: AdventureUnit) {
    setUnitFormMode("edit");
    setUnitForm({
      id: unit.id,
      emoji: unit.emoji,
      theme: unit.theme,
      titleTh: unit.titleTh,
      titleEn: unit.titleEn,
      descTh: unit.descTh,
      descEn: unit.descEn,
    });
  }

  async function handleSaveUnit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeTrack) return;
    const nextTrack = cloneAdventureTrack(activeTrack);

    if (unitFormMode === "add") {
      const newUnitId = `adv-${nextTrack.code}-custom-u-${Date.now()}`;
      const starterStageId = `adv-${nextTrack.code}-custom-s-${Date.now()}`;
      const createdUnit: AdventureUnit = {
        id: newUnitId,
        unitNumber: nextTrack.units.length + 1,
        emoji: unitForm.emoji.trim() || "🌟",
        theme: unitForm.theme,
        titleTh: unitForm.titleTh.trim(),
        titleEn: unitForm.titleEn.trim() || unitForm.titleTh.trim(),
        descTh: unitForm.descTh.trim() || "บทเรียนเพิ่มเติมจากผู้ดูแลระบบ",
        descEn: unitForm.descEn.trim() || "Custom unit created in Admin CMS.",
        stages: [
          {
            id: starterStageId,
            stageNumber: 1,
            emoji: "⭐",
            titleTh: "ด่านเริ่มต้นของ Unit ใหม่",
            titleEn: "Starter Stage",
            subtitleTh: "เพิ่มคำศัพท์ 5–8 คำในด่านนี้ได้เลย",
            xpReward: 25,
            linkedLessonId: `lesson-${nextTrack.code}-1`,
            vocab: [],
          },
        ],
      };
      nextTrack.units.push(createdUnit);
      setSelectedUnitId(newUnitId);
      setSelectedStageId(starterStageId);
      setUnitFormMode("closed");
      await persistTrack(nextTrack, `เพิ่ม "${createdUnit.titleTh}" เรียบร้อย!`);
    } else if (unitFormMode === "edit" && unitForm.id) {
      nextTrack.units = nextTrack.units.map((u) =>
        u.id === unitForm.id
          ? {
              ...u,
              emoji: unitForm.emoji.trim() || u.emoji,
              theme: unitForm.theme,
              titleTh: unitForm.titleTh.trim(),
              titleEn: unitForm.titleEn.trim() || unitForm.titleTh.trim(),
              descTh: unitForm.descTh.trim(),
              descEn: unitForm.descEn.trim(),
            }
          : u
      );
      setUnitFormMode("closed");
      await persistTrack(nextTrack, "อัปเดตข้อมูล Unit เรียบร้อย!");
    }
  }

  async function moveUnit(unitId: string, dir: -1 | 1) {
    if (!activeTrack) return;
    const idx = activeTrack.units.findIndex((u) => u.id === unitId);
    const swapIdx = idx + dir;
    if (idx < 0 || swapIdx < 0 || swapIdx >= activeTrack.units.length) return;
    const nextTrack = cloneAdventureTrack(activeTrack);
    const temp = nextTrack.units[idx];
    nextTrack.units[idx] = nextTrack.units[swapIdx];
    nextTrack.units[swapIdx] = temp;
    await persistTrack(nextTrack, "จัดลำดับ Unit ใหม่แล้ว");
  }

  async function deleteUnit(unitId: string) {
    if (!activeTrack) return;
    if (activeTrack.units.length <= 1) {
      onStatusNotice?.("ต้องเหลืออย่างน้อย 1 Unit ในแต่ละภาษา");
      return;
    }
    if (!window.confirm("ยืนยันลบ Unit นี้พร้อมด่านย่อยและคำศัพท์ทั้งหมดภายใน?")) return;
    const nextTrack = cloneAdventureTrack(activeTrack);
    nextTrack.units = nextTrack.units.filter((u) => u.id !== unitId);
    await persistTrack(nextTrack, "ลบ Unit เรียบร้อยแล้ว");
  }

  // --- STAGE ACTIONS ---
  function openAddStage(unit: AdventureUnit) {
    setStageFormMode("add");
    setStageForm({
      unitId: unit.id,
      emoji: "🎯",
      titleTh: `ด่านใหม่ใน Unit ${unit.unitNumber}`,
      titleEn: "New Adventure Stage",
      subtitleTh: "ฝึกคำศัพท์และประโยคที่ใช้บ่อย",
      xpReward: 25,
      linkedLessonId: `lesson-${activeTrack.code}-1`,
    });
  }

  function openEditStage(unit: AdventureUnit, stage: AdventureStage) {
    setStageFormMode("edit");
    setStageForm({
      id: stage.id,
      unitId: unit.id,
      emoji: stage.emoji,
      titleTh: stage.titleTh,
      titleEn: stage.titleEn,
      subtitleTh: stage.subtitleTh,
      xpReward: stage.xpReward,
      linkedLessonId: stage.linkedLessonId,
    });
  }

  async function handleSaveStage(e: React.FormEvent) {
    e.preventDefault();
    if (!activeTrack) return;
    const nextTrack = cloneAdventureTrack(activeTrack);

    if (stageFormMode === "add") {
      const newStageId = `adv-${nextTrack.code}-custom-s-${Date.now()}`;
      const newStage: AdventureStage = {
        id: newStageId,
        stageNumber: 1,
        emoji: stageForm.emoji.trim() || "⭐",
        titleTh: stageForm.titleTh.trim(),
        titleEn: stageForm.titleEn.trim() || stageForm.titleTh.trim(),
        subtitleTh: stageForm.subtitleTh.trim() || "ฝึกคำศัพท์ก่อนลุยเกม",
        xpReward: Math.max(5, Math.min(500, Number(stageForm.xpReward) || 25)),
        linkedLessonId: stageForm.linkedLessonId.trim() || `lesson-${nextTrack.code}-1`,
        vocab: [],
      };
      nextTrack.units = nextTrack.units.map((u) =>
        u.id === stageForm.unitId ? { ...u, stages: [...u.stages, newStage] } : u
      );
      setSelectedUnitId(stageForm.unitId);
      setSelectedStageId(newStageId);
      setStageFormMode("closed");
      await persistTrack(nextTrack, `เพิ่มด่าน "${newStage.titleTh}" สำเร็จ!`);
    } else if (stageFormMode === "edit" && stageForm.id) {
      nextTrack.units = nextTrack.units.map((u) =>
        u.id === stageForm.unitId
          ? {
              ...u,
              stages: u.stages.map((s) =>
                s.id === stageForm.id
                  ? {
                      ...s,
                      emoji: stageForm.emoji.trim() || s.emoji,
                      titleTh: stageForm.titleTh.trim(),
                      titleEn: stageForm.titleEn.trim() || stageForm.titleTh.trim(),
                      subtitleTh: stageForm.subtitleTh.trim(),
                      xpReward: Math.max(5, Math.min(500, Number(stageForm.xpReward) || 20)),
                      linkedLessonId: stageForm.linkedLessonId.trim() || s.linkedLessonId,
                    }
                  : s
              ),
            }
          : u
      );
      setStageFormMode("closed");
      await persistTrack(nextTrack, "อัปเดตข้อมูลด่านย่อยสำเร็จ!");
    }
  }

  async function moveStage(unitId: string, stageId: string, dir: -1 | 1) {
    if (!activeTrack) return;
    const nextTrack = cloneAdventureTrack(activeTrack);
    nextTrack.units = nextTrack.units.map((u) => {
      if (u.id !== unitId) return u;
      const idx = u.stages.findIndex((s) => s.id === stageId);
      const swapIdx = idx + dir;
      if (idx < 0 || swapIdx < 0 || swapIdx >= u.stages.length) return u;
      const list = [...u.stages];
      const temp = list[idx];
      list[idx] = list[swapIdx];
      list[swapIdx] = temp;
      return { ...u, stages: list };
    });
    await persistTrack(nextTrack, "จัดลำดับด่านย่อยใหม่แล้ว");
  }

  async function deleteStage(unitId: string, stageId: string) {
    if (!activeTrack) return;
    if (!window.confirm("ยืนยันลบด่านย่อยนี้และคำศัพท์ภายในด่าน?")) return;
    const nextTrack = cloneAdventureTrack(activeTrack);
    nextTrack.units = nextTrack.units.map((u) =>
      u.id === unitId ? { ...u, stages: u.stages.filter((s) => s.id !== stageId) } : u
    );
    await persistTrack(nextTrack, "ลบด่านย่อยเรียบร้อยแล้ว");
  }

  // --- VOCABULARY CARD ACTIONS ---
  function openAddVocab() {
    setEditingVocabId(null);
    setVocabForm(makeEmptyVocabForm());
    setVocabFormOpen(true);
  }

  function openEditVocab(item: AdventureVocabItem) {
    setEditingVocabId(item.id);
    setVocabForm({
      emoji: item.emoji,
      term: item.term,
      phonetic: item.phonetic,
      meaningTh: item.meaningTh,
      meaningEn: item.meaningEn,
      exampleTarget: item.exampleTarget,
      exampleTh: item.exampleTh,
      exampleEn: item.exampleEn,
      tokensText: item.tokens.join(" | "),
    });
    setVocabFormOpen(true);
  }

  async function handleSaveVocab(e: React.FormEvent) {
    e.preventDefault();
    if (!activeTrack || !activeUnit || !activeStage) return;

    const term = vocabForm.term.trim();
    const meaningTh = vocabForm.meaningTh.trim();
    if (!term || !meaningTh) return;

    const parsedTokens = vocabForm.tokensText
      .split(/[|,]/)
      .map((t) => t.trim())
      .filter(Boolean);
    const fallbackTokens = term
      .split(/\s+/)
      .map((t) => t.trim())
      .filter(Boolean);
    const tokens = parsedTokens.length > 0 ? parsedTokens : fallbackTokens.length > 0 ? fallbackTokens : [term];

    const newItem: AdventureVocabItem = {
      id: editingVocabId || `${activeStage.id}-v-${Date.now()}`,
      emoji: vocabForm.emoji.trim() || "✨",
      term,
      phonetic: vocabForm.phonetic.trim() || term,
      meaningTh,
      meaningEn: vocabForm.meaningEn.trim() || meaningTh,
      exampleTarget: vocabForm.exampleTarget.trim() || term,
      exampleTh: vocabForm.exampleTh.trim() || meaningTh,
      exampleEn: vocabForm.exampleEn.trim() || vocabForm.meaningEn.trim() || meaningTh,
      tokens,
    };

    const nextTrack = cloneAdventureTrack(activeTrack);
    nextTrack.units = nextTrack.units.map((u) =>
      u.id === activeUnit.id
        ? {
            ...u,
            stages: u.stages.map((s) =>
              s.id === activeStage.id
                ? {
                    ...s,
                    vocab: editingVocabId
                      ? s.vocab.map((v) => (v.id === editingVocabId ? newItem : v))
                      : [...s.vocab, newItem],
                  }
                : s
            ),
          }
        : u
    );

    setVocabFormOpen(false);
    setEditingVocabId(null);
    await persistTrack(
      nextTrack,
      editingVocabId ? `อัปเดตคำศัพท์ "${term}" แล้ว!` : `เพิ่มคำศัพท์ "${term}" สำเร็จ!`
    );
  }

  async function moveVocab(vocabId: string, dir: -1 | 1) {
    if (!activeTrack || !activeUnit || !activeStage) return;
    const nextTrack = cloneAdventureTrack(activeTrack);
    nextTrack.units = nextTrack.units.map((u) => {
      if (u.id !== activeUnit.id) return u;
      return {
        ...u,
        stages: u.stages.map((s) => {
          if (s.id !== activeStage.id) return s;
          const idx = s.vocab.findIndex((v) => v.id === vocabId);
          const swapIdx = idx + dir;
          if (idx < 0 || swapIdx < 0 || swapIdx >= s.vocab.length) return s;
          const list = [...s.vocab];
          const tmp = list[idx];
          list[idx] = list[swapIdx];
          list[swapIdx] = tmp;
          return { ...s, vocab: list };
        }),
      };
    });
    await persistTrack(nextTrack, "จัดลำดับการ์ดคำศัพท์แล้ว");
  }

  async function deleteVocab(vocabId: string) {
    if (!activeTrack || !activeUnit || !activeStage) return;
    const nextTrack = cloneAdventureTrack(activeTrack);
    nextTrack.units = nextTrack.units.map((u) =>
      u.id === activeUnit.id
        ? {
            ...u,
            stages: u.stages.map((s) =>
              s.id === activeStage.id
                ? { ...s, vocab: s.vocab.filter((v) => v.id !== vocabId) }
                : s
            ),
          }
        : u
    );
    await persistTrack(nextTrack, "ลบการ์ดคำศัพท์ออกจากด่านแล้ว");
  }

  // --- EXPORT / IMPORT / RESET ---
  function handleExportCurrentJson() {
    if (!activeTrack) return;
    const payload = JSON.stringify(activeTrack, null, 2);
    const blob = new Blob([payload], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lingora-curriculum-${activeTrack.code}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onStatusNotice?.(`ส่งออกไฟล์ lingora-curriculum-${activeTrack.code}.json เรียบร้อย`);
  }

  function handleExportAllJson() {
    const payload = JSON.stringify(tracks, null, 2);
    const blob = new Blob([payload], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lingora-curriculum-all-languages.json`;
    a.click();
    URL.revokeObjectURL(url);
    onStatusNotice?.("ส่งออกไฟล์หลักสูตรทุกภาษาเรียบร้อย");
  }

  async function handleImportConfirm() {
    setImportError("");
    try {
      const parsed = JSON.parse(importJsonText);
      if (Array.isArray(parsed)) {
        const res = await fetch("/api/admin/adventure", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "import_all", tracks: parsed }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Import failed");
        for (const t of data.tracks as AdventureLanguageTrack[]) {
          if (data.customCodes?.includes(t.code)) saveCustomTrackLocal(t);
        }
        setTracks(data.tracks);
        setImportOpen(false);
        setImportJsonText("");
        onStatusNotice?.(`นำเข้าหลักสูตร ${data.savedCodes?.length || parsed.length} ภาษาเรียบร้อย!`);
        onSavedCurriculum?.();
        return;
      }

      const check = normalizeAndValidateTrack(parsed, activeTrack?.code);
      if (!check.ok) {
        setImportError(check.error);
        return;
      }
      await persistTrack(check.track, `นำเข้าหลักสูตร ${check.track.nameTh} สำเร็จ!`);
      setSelectedLangCode(check.track.code);
      setImportOpen(false);
      setImportJsonText("");
    } catch (err) {
      setImportError(err instanceof Error ? err.message : "รูปแบบ JSON ไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง");
    }
  }

  async function handleResetDefault() {
    if (!activeTrack) return;
    if (
      !window.confirm(
        `ต้องการรีเซ็ตหลักสูตร "${activeTrack.nameTh}" กลับเป็นค่าเริ่มต้น (7 Units / 18 ด่าน) ใช่หรือไม่? การแก้ไขที่สร้างไว้ในภาษานี้จะถูกล้าง`
      )
    ) {
      return;
    }

    setSaving(true);
    try {
      removeCustomTrackLocal(activeTrack.code);
      await deleteAdventureTrackFromFirestore(activeTrack.code);
      const res = await fetch(`/api/admin/adventure?languageCode=${activeTrack.code}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.tracks)) {
        setTracks(data.tracks);
        setSyncBadge("รีเซ็ตเป็นหลักสูตรมาตรฐานเรียบร้อย");
        onStatusNotice?.(`รีเซ็ตหลักสูตร ${activeTrack.nameTh} กลับสู่ค่าเริ่มต้นแล้ว`);
        onSavedCurriculum?.();
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading || !activeTrack) {
    return (
      <div className="lingora-card p-12 flex items-center justify-center gap-3 text-sm font-semibold text-brand-muted">
        <Loader2 className="h-5 w-5 animate-spin text-brand-primary" />
        <span>กำลังโหลดคลังหลักสูตร Adventure ทั้ง {tracks.length} ภาษา...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Language Picker & Backup Action Bar */}
      <div className="rounded-3xl border-2 border-brand-border border-b-4 bg-white p-5 space-y-4 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EEFCE3] px-3 py-0.5 text-[11px] font-extrabold text-[#3A8400]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Adventure Map CMS · จัดการ Unit, ด่านย่อย และคำศัพท์</span>
            </div>
            <h2 className="mt-1.5 text-xl font-black text-brand-text">
              {activeTrack.flag} {activeTrack.nameTh} ({activeTrack.nameEn})
              {activeTrack.isCustomized && (
                <span className="ml-2 inline-flex items-center rounded-full bg-brand-amberSoft px-2.5 py-0.5 text-[11px] font-extrabold text-[#9A6B00]">
                  กำลังใช้ชุดที่แก้ไขในฐานข้อมูล
                </span>
              )}
            </h2>
            <p className="text-xs text-brand-muted mt-0.5">
              ทั้งหมด {statsSummary.unitCount} Units · {statsSummary.stageCount} ด่านย่อย ·{" "}
              <span className="font-bold text-brand-primary">{statsSummary.vocabCount} คำศัพท์/วลี</span>
              {syncBadge && (
                <span className="ml-2 inline-flex items-center gap-1 text-[#3A8400] font-semibold">
                  <Cloud className="h-3.5 w-3.5" />
                  {syncBadge}
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/learn"
              className="rounded-2xl border-2 border-brand-sky bg-[#E8F7FF] px-3.5 py-2 text-xs font-extrabold text-[#0C6E9E] hover:brightness-95"
            >
              ดูแผนที่จริง (/learn) →
            </Link>

            <button
              type="button"
              onClick={() => persistTrack(activeTrack, `บันทึกหลักสูตร ${activeTrack.nameTh} ขึ้นฐานข้อมูลแล้ว!`)}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-brand-lime border-b-4 border-brand-limeDark px-4 py-2 text-xs font-extrabold text-white active:border-b-2 active:translate-y-0.5"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              <span>บันทึก ({activeTrack.code.toUpperCase()})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setImportError("");
                setImportOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-brand-border border-b-4 bg-white px-3.5 py-2 text-xs font-extrabold text-brand-text hover:bg-brand-bg active:translate-y-0.5"
            >
              <Upload className="h-3.5 w-3.5 text-brand-primary" />
              <span>Import JSON</span>
            </button>

            <button
              type="button"
              onClick={handleExportCurrentJson}
              className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-brand-border border-b-4 bg-white px-3.5 py-2 text-xs font-extrabold text-brand-text hover:bg-brand-bg active:translate-y-0.5"
            >
              <Download className="h-3.5 w-3.5 text-brand-secondary" />
              <span>Export JSON</span>
            </button>

            <button
              type="button"
              onClick={handleExportAllJson}
              className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-brand-border bg-brand-bg px-3 py-2 text-xs font-bold text-brand-muted hover:text-brand-text"
              title="Export all 8 languages as single JSON bundle"
            >
              <FileJson className="h-3.5 w-3.5" />
              <span>Export ทั้งหมด</span>
            </button>

            <button
              type="button"
              onClick={handleResetDefault}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-brand-coral/40 bg-[#FFF1F1] px-3.5 py-2 text-xs font-extrabold text-brand-coral hover:bg-[#FFE3E3]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>รีเซ็ตค่าเริ่มต้น</span>
            </button>
          </div>
        </div>

        {/* 8-Language Flag Tabs */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-brand-border">
          {tracks.map((lang) => {
            const isSel = lang.code === activeTrack.code;
            const totalWords = lang.units.reduce(
              (s, u) => s + u.stages.reduce((ss, st) => ss + st.vocab.length, 0),
              0
            );
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => setSelectedLangCode(lang.code)}
                className={`inline-flex items-center gap-2 rounded-2xl border-2 border-b-4 px-3 py-2 text-xs font-extrabold transition-all active:translate-y-[2px] ${
                  isSel
                    ? "border-brand-skyDark bg-brand-sky text-white"
                    : "border-brand-border bg-[#FAF9F6] text-brand-text hover:border-brand-sky/40"
                }`}
              >
                <span className="text-base">{lang.flag}</span>
                <span>{lang.nameTh}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                    isSel ? "bg-white/25 text-white" : "bg-white text-brand-muted border border-brand-border"
                  }`}
                >
                  {lang.units.length}U·{totalWords}คำ
                </span>
              </button>
            );
          })}

          {/* Speech Locale Editor Pill */}
          <div className="ml-auto flex items-center gap-2 rounded-2xl border border-brand-border bg-[#FAF9F6] px-3 py-1.5 text-xs">
            <span className="font-bold text-brand-muted">รหัสเสียง TTS:</span>
            <input
              type="text"
              value={activeTrack.speechLocale}
              onChange={(e) => {
                const nextLocale = e.target.value;
                setTracks((prev) =>
                  prev.map((t) => (t.code === activeTrack.code ? { ...t, speechLocale: nextLocale } : t))
                );
              }}
              onBlur={() => persistTrack(activeTrack, `อัปเดตรหัสเสียงเป็น ${activeTrack.speechLocale}`)}
              className="w-20 rounded-lg border border-brand-border bg-white px-2 py-0.5 font-mono text-xs font-bold text-brand-text"
            />
          </div>
        </div>
      </div>

      {/* Main 2-Column CMS Workspace */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: UNITS & STAGES TREE (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-3xl border-2 border-brand-border bg-white p-4 space-y-3 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-brand-text">
                โครงสร้าง Unit และด่านย่อย
              </h3>
              <button
                type="button"
                onClick={openAddUnit}
                className="inline-flex items-center gap-1 rounded-xl bg-brand-lime border-b-4 border-brand-limeDark px-3 py-1.5 text-xs font-extrabold text-white active:translate-y-0.5"
              >
                <FolderPlus className="h-3.5 w-3.5" />
                <span>เพิ่ม Unit</span>
              </button>
            </div>

            {/* Add / Edit Unit Inline Panel */}
            {unitFormMode !== "closed" && (
              <form
                onSubmit={handleSaveUnit}
                className="rounded-2xl border-2 border-brand-lime bg-[#F7FEF0] p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-[#3A8400]">
                    {unitFormMode === "add" ? "+ สร้าง Unit ใหม่" : "✏️ แก้ไข Unit"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setUnitFormMode("closed")}
                    className="text-brand-muted hover:text-brand-text"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={unitForm.emoji}
                    onChange={(e) => setUnitForm({ ...unitForm, emoji: e.target.value })}
                    placeholder="Emoji"
                    className="lingora-input text-center text-lg"
                  />
                  <select
                    value={unitForm.theme}
                    onChange={(e) => setUnitForm({ ...unitForm, theme: e.target.value as UnitTheme })}
                    className="lingora-input col-span-2 text-xs font-bold"
                  >
                    {THEME_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <input
                  type="text"
                  required
                  value={unitForm.titleTh}
                  onChange={(e) => setUnitForm({ ...unitForm, titleTh: e.target.value })}
                  placeholder="ชื่อ Unit (ภาษาไทย)"
                  className="lingora-input text-xs"
                />
                <input
                  type="text"
                  value={unitForm.titleEn}
                  onChange={(e) => setUnitForm({ ...unitForm, titleEn: e.target.value })}
                  placeholder="Unit Title (English)"
                  className="lingora-input text-xs"
                />
                <textarea
                  rows={2}
                  value={unitForm.descTh}
                  onChange={(e) => setUnitForm({ ...unitForm, descTh: e.target.value })}
                  placeholder="คำอธิบายสั้น ๆ (ภาษาไทย)"
                  className="lingora-input text-xs"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setUnitFormMode("closed")}
                    className="lingora-btn-secondary py-1.5 px-3 text-xs"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-brand-lime border-b-4 border-brand-limeDark px-4 py-1.5 text-xs font-extrabold text-white"
                  >
                    {unitFormMode === "add" ? "สร้าง Unit" : "บันทึก Unit"}
                  </button>
                </div>
              </form>
            )}

            {/* Units & Nested Stages List */}
            <div className="space-y-3 max-h-[760px] overflow-y-auto pr-1">
              {activeTrack.units.map((unit, uIdx) => {
                const isUnitSelected = activeUnit?.id === unit.id;
                const themeMeta =
                  THEME_OPTIONS.find((t) => t.value === unit.theme) || THEME_OPTIONS[0];
                return (
                  <div
                    key={unit.id}
                    className={`rounded-2xl border-2 transition-colors ${
                      isUnitSelected
                        ? "border-brand-sky bg-[#F4FBFF]"
                        : "border-brand-border bg-[#FAF9F6]"
                    }`}
                  >
                    <div className="p-3 flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedUnitId(unit.id);
                          if (unit.stages[0]) setSelectedStageId(unit.stages[0].id);
                        }}
                        className="flex items-start gap-2.5 text-left min-w-0 flex-1"
                      >
                        <span
                          className={`mt-1 h-3 w-3 rounded-full shrink-0 ${themeMeta.dotClass}`}
                          title={themeMeta.label}
                        />
                        <span className="text-xl leading-none shrink-0">{unit.emoji}</span>
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-brand-text truncate">
                            {unit.titleTh}
                          </div>
                          <div className="text-[11px] text-brand-muted">
                            {unit.stages.length} ด่าน ·{" "}
                            {unit.stages.reduce((s, st) => s + st.vocab.length, 0)} คำศัพท์
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => moveUnit(unit.id, -1)}
                          disabled={uIdx === 0}
                          className="rounded-lg p-1 text-brand-muted hover:bg-white disabled:opacity-30"
                          title="เลื่อนขึ้น"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveUnit(unit.id, 1)}
                          disabled={uIdx === activeTrack.units.length - 1}
                          className="rounded-lg p-1 text-brand-muted hover:bg-white disabled:opacity-30"
                          title="เลื่อนลง"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditUnit(unit)}
                          className="rounded-lg p-1 text-brand-primary hover:bg-white"
                          title="แก้ไข Unit"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteUnit(unit.id)}
                          className="rounded-lg p-1 text-brand-coral hover:bg-white"
                          title="ลบ Unit"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Stages inside Unit */}
                    <div className="px-3 pb-3 space-y-1.5 border-t border-brand-border/60 pt-2">
                      {unit.stages.map((stage, sIdx) => {
                        const isStageSelected = activeStage?.id === stage.id;
                        return (
                          <div
                            key={stage.id}
                            className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-xs transition-all ${
                              isStageSelected
                                ? "border-brand-sky bg-white shadow-xs font-bold text-[#0C6E9E]"
                                : "border-transparent bg-white/70 hover:bg-white text-brand-text"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedUnitId(unit.id);
                                setSelectedStageId(stage.id);
                              }}
                              className="flex items-center gap-2 text-left min-w-0 flex-1"
                            >
                              <span className="font-mono text-[11px] font-black text-brand-muted w-5">
                                #{stage.stageNumber}
                              </span>
                              <span className="text-base leading-none">{stage.emoji}</span>
                              <div className="min-w-0">
                                <div className="truncate">{stage.titleTh}</div>
                                <div className="text-[10px] text-brand-muted font-normal">
                                  {stage.vocab.length} คำ · +{stage.xpReward} XP
                                </div>
                              </div>
                            </button>

                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => moveStage(unit.id, stage.id, -1)}
                                disabled={sIdx === 0}
                                className="rounded p-1 text-brand-muted hover:bg-brand-bg disabled:opacity-25"
                                title="เลื่อนด่านขึ้น"
                              >
                                <ArrowUp className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveStage(unit.id, stage.id, 1)}
                                disabled={sIdx === unit.stages.length - 1}
                                className="rounded p-1 text-brand-muted hover:bg-brand-bg disabled:opacity-25"
                                title="เลื่อนด่านลง"
                              >
                                <ArrowDown className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditStage(unit, stage)}
                                className="rounded p-1 text-brand-primary hover:bg-brand-bg"
                                title="แก้ไขด่าน"
                              >
                                <Edit3 className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteStage(unit.id, stage.id)}
                                className="rounded p-1 text-brand-coral hover:bg-brand-bg"
                                title="ลบด่าน"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}

                      <button
                        type="button"
                        onClick={() => openAddStage(unit)}
                        className="w-full rounded-xl border border-dashed border-brand-sky/60 bg-white/80 py-1.5 text-[11px] font-extrabold text-[#0C6E9E] hover:bg-white flex items-center justify-center gap-1"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>เพิ่มด่านย่อยใน Unit {unit.unitNumber}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: STAGE FORM & VOCABULARY FLASHCARD EDITOR (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Add / Edit Stage Panel */}
          {stageFormMode !== "closed" && (
            <form
              onSubmit={handleSaveStage}
              className="rounded-3xl border-2 border-brand-sky bg-[#F4FBFF] p-5 space-y-3 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-black text-[#0C6E9E]">
                  {stageFormMode === "add" ? "+ เพิ่มด่านย่อย (Lesson Node) ใหม่" : "✏️ แก้ไขข้อมูลด่านย่อย"}
                </h4>
                <button
                  type="button"
                  onClick={() => setStageFormMode("closed")}
                  className="text-brand-muted hover:text-brand-text"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-brand-muted mb-1">ไอคอน Emoji</label>
                  <input
                    type="text"
                    value={stageForm.emoji}
                    onChange={(e) => setStageForm({ ...stageForm, emoji: e.target.value })}
                    className="lingora-input text-center text-xl"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-brand-muted mb-1">
                    ชื่อด่าน (ภาษาไทย) *
                  </label>
                  <input
                    type="text"
                    required
                    value={stageForm.titleTh}
                    onChange={(e) => setStageForm({ ...stageForm, titleTh: e.target.value })}
                    className="lingora-input text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-brand-muted mb-1">รางวัล XP *</label>
                  <input
                    type="number"
                    min={5}
                    max={500}
                    required
                    value={stageForm.xpReward}
                    onChange={(e) => setStageForm({ ...stageForm, xpReward: Number(e.target.value) })}
                    className="lingora-input text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={stageForm.titleEn}
                  onChange={(e) => setStageForm({ ...stageForm, titleEn: e.target.value })}
                  placeholder="Stage Title (English)"
                  className="lingora-input text-xs"
                />
                <input
                  type="text"
                  value={stageForm.linkedLessonId}
                  onChange={(e) => setStageForm({ ...stageForm, linkedLessonId: e.target.value })}
                  placeholder="Linked CEFR Lesson ID (e.g. lesson-th-1)"
                  className="lingora-input text-xs font-mono"
                />
              </div>

              <input
                type="text"
                value={stageForm.subtitleTh}
                onChange={(e) => setStageForm({ ...stageForm, subtitleTh: e.target.value })}
                placeholder="คำอธิบายด่านย่อย"
                className="lingora-input text-xs"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setStageFormMode("closed")}
                  className="lingora-btn-secondary py-2 px-4 text-xs"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="rounded-2xl bg-brand-sky border-b-4 border-brand-skyDark px-5 py-2 text-xs font-extrabold text-white"
                >
                  {stageFormMode === "add" ? "เพิ่มด่านนี้ลง Unit" : "บันทึกการแก้ไขด่าน"}
                </button>
              </div>
            </form>
          )}

          {/* Selected Stage Vocabulary & Flashcards Panel */}
          {activeUnit && activeStage ? (
            <div className="rounded-3xl border-2 border-brand-border bg-white p-5 space-y-5 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-brand-border pb-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-amberSoft px-2.5 py-0.5 text-[11px] font-extrabold text-[#9A6B00]">
                    <span>
                      Unit {activeUnit.unitNumber} · ด่านที่ #{activeStage.stageNumber}
                    </span>
                    <span>·</span>
                    <span>+{activeStage.xpReward} XP</span>
                  </div>
                  <h3 className="mt-1 text-lg font-black text-brand-text">
                    {activeStage.emoji} {activeStage.titleTh}
                  </h3>
                  <p className="text-xs text-brand-muted">
                    การ์ดคำศัพท์สำหรับโหมดเรียนก่อนเล่นเกม & มินิเกม ({activeStage.vocab.length} รายการ)
                    {activeStage.vocab.length < 5 && (
                      <span className="ml-2 text-brand-coral font-bold">
                        (แนะนำให้มีอย่างน้อย 5–8 คำต่อด่าน)
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditStage(activeUnit, activeStage)}
                    className="rounded-xl border border-brand-border bg-brand-bg px-3 py-2 text-xs font-bold text-brand-text hover:bg-white"
                  >
                    แก้ไขหัวข้อด่าน
                  </button>
                  <button
                    type="button"
                    onClick={openAddVocab}
                    className="inline-flex items-center gap-1.5 rounded-2xl bg-brand-sky border-b-4 border-brand-skyDark px-4 py-2 text-xs font-extrabold text-white active:border-b-2 active:translate-y-0.5"
                  >
                    <Plus className="h-4 w-4" />
                    <span>เพิ่มคำศัพท์</span>
                  </button>
                </div>
              </div>

              {/* Add / Edit Vocabulary Form */}
              {vocabFormOpen && (
                <form
                  onSubmit={handleSaveVocab}
                  className="rounded-2xl border-2 border-brand-sky bg-[#F7FCFF] p-4 sm:p-5 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-black text-[#0C6E9E]">
                      {editingVocabId ? "✏️ แก้ไขการ์ดคำศัพท์" : "+ เพิ่มการ์ดคำศัพท์ & ประโยคใหม่"}
                    </h4>
                    <button
                      type="button"
                      onClick={() => {
                        setVocabFormOpen(false);
                        setEditingVocabId(null);
                      }}
                      className="text-brand-muted hover:text-brand-text"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Quick Emoji Strip */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-brand-muted">เลือก Emoji ประกอบการ์ด</label>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <input
                        type="text"
                        value={vocabForm.emoji}
                        onChange={(e) => setVocabForm({ ...vocabForm, emoji: e.target.value })}
                        className="w-12 rounded-xl border border-brand-border bg-white py-1 text-center text-lg"
                      />
                      {QUICK_EMOJIS.map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => setVocabForm({ ...vocabForm, emoji: em })}
                          className={`h-8 w-8 rounded-lg border text-base transition-colors ${
                            vocabForm.emoji === em
                              ? "border-brand-sky bg-[#E8F7FF]"
                              : "border-brand-border bg-white hover:bg-brand-bg"
                          }`}
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Term + Instant Test Audio Button */}
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-[11px] font-bold text-brand-text">
                        คำศัพท์ / วลี ({activeTrack.nameTh}) *
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          required
                          placeholder="เช่น สวัสดีครับ / こんにちは"
                          value={vocabForm.term}
                          onChange={(e) => setVocabForm({ ...vocabForm, term: e.target.value })}
                          className="lingora-input text-sm font-bold flex-1"
                        />
                        <button
                          type="button"
                          disabled={!vocabForm.term.trim()}
                          onClick={() => testSpeakAudio(vocabForm.term, activeTrack.speechLocale, 0.95)}
                          className="inline-flex items-center gap-1 rounded-xl bg-brand-sky border-b-4 border-brand-skyDark px-3 text-xs font-extrabold text-white disabled:opacity-40 shrink-0"
                          title="ทดสอบฟังเสียงด้วย Web Speech API"
                        >
                          <Volume2 className="h-4 w-4" />
                          <span>ฟัง</span>
                        </button>
                        <button
                          type="button"
                          disabled={!vocabForm.term.trim()}
                          onClick={() => testSpeakAudio(vocabForm.term, activeTrack.speechLocale, 0.7)}
                          className="inline-flex items-center rounded-xl border-2 border-brand-gold bg-[#FFF4CC] px-2.5 text-xs font-extrabold text-[#9A6B00] disabled:opacity-40 shrink-0"
                          title="ฟังเสียงแบบช้า 0.7x"
                        >
                          🐢
                        </button>
                      </div>
                      {isSpeakingTest && (
                        <div className="text-[11px] font-bold text-brand-sky">
                          🔊 กำลังออกเสียงสำเนียง {activeTrack.speechLocale}...
                        </div>
                      )}
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[11px] font-bold text-brand-text">
                        คำอ่าน / คำสะกดเสียง (Phonetic)
                      </label>
                      <input
                        type="text"
                        placeholder="เช่น sa-wat-dee khrap / kon-ni-chi-wa"
                        value={vocabForm.phonetic}
                        onChange={(e) => setVocabForm({ ...vocabForm, phonetic: e.target.value })}
                        className="lingora-input text-xs font-mono"
                      />
                    </div>
                  </div>

                  {/* Meanings */}
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-[11px] font-bold text-brand-text">
                        ความหมายภาษาไทย *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="เช่น สวัสดี (สุภาพ)"
                        value={vocabForm.meaningTh}
                        onChange={(e) => setVocabForm({ ...vocabForm, meaningTh: e.target.value })}
                        className="lingora-input text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] font-bold text-brand-text">
                        ความหมายภาษาอังกฤษ (English)
                      </label>
                      <input
                        type="text"
                        placeholder="เช่น Hello (polite)"
                        value={vocabForm.meaningEn}
                        onChange={(e) => setVocabForm({ ...vocabForm, meaningEn: e.target.value })}
                        className="lingora-input text-xs"
                      />
                    </div>
                  </div>

                  {/* Example Sentence + Test Audio */}
                  <div className="space-y-2 rounded-2xl border border-brand-border bg-white p-3">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-bold text-brand-text">
                        ตัวอย่างประโยค ({activeTrack.nameEn}) & ทดสอบฟังเสียง
                      </label>
                      <button
                        type="button"
                        disabled={!vocabForm.exampleTarget.trim()}
                        onClick={() =>
                          testSpeakAudio(vocabForm.exampleTarget, activeTrack.speechLocale, 0.92)
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-brand-sky/40 bg-[#E8F7FF] px-2.5 py-1 text-[11px] font-extrabold text-[#0C6E9E] disabled:opacity-40"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>ทดสอบฟังเสียงประโยค</span>
                      </button>
                    </div>
                    <input
                      type="text"
                      placeholder="ประโยคตัวอย่างในภาษาเป้าหมาย"
                      value={vocabForm.exampleTarget}
                      onChange={(e) => setVocabForm({ ...vocabForm, exampleTarget: e.target.value })}
                      className="lingora-input text-xs"
                    />
                    <div className="grid sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="คำแปลประโยค (ไทย)"
                        value={vocabForm.exampleTh}
                        onChange={(e) => setVocabForm({ ...vocabForm, exampleTh: e.target.value })}
                        className="lingora-input text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Sentence translation (EN)"
                        value={vocabForm.exampleEn}
                        onChange={(e) => setVocabForm({ ...vocabForm, exampleEn: e.target.value })}
                        className="lingora-input text-xs"
                      />
                    </div>
                  </div>

                  {/* Word Ordering Tokens */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-bold text-brand-text">
                        ชิ้นส่วนคำสำหรับเกมเรียงประโยค (คั่นด้วย | )
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const src = (vocabForm.exampleTarget || vocabForm.term).trim();
                          const parts = src.includes(" ")
                            ? src.split(/\s+/).filter(Boolean)
                            : src.length > 4
                            ? [src.slice(0, Math.ceil(src.length / 2)), src.slice(Math.ceil(src.length / 2))]
                            : [src];
                          setVocabForm({ ...vocabForm, tokensText: parts.join(" | ") });
                        }}
                        className="text-[11px] font-bold text-brand-primary hover:underline"
                      >
                        ตัดคำอัตโนมัติ (Auto Split)
                      </button>
                    </div>
                    <input
                      type="text"
                      placeholder="เช่น สวัสดีครับ | สบายดี | ไหม"
                      value={vocabForm.tokensText}
                      onChange={(e) => setVocabForm({ ...vocabForm, tokensText: e.target.value })}
                      className="lingora-input text-xs font-mono"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setVocabFormOpen(false);
                        setEditingVocabId(null);
                      }}
                      className="lingora-btn-secondary py-2 px-4 text-xs"
                    >
                      ยกเลิก
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-2xl bg-brand-lime border-b-4 border-brand-limeDark px-5 py-2 text-xs font-extrabold text-white"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>{editingVocabId ? "บันทึกการแก้ไขคำศัพท์" : "เพิ่มลงด่านนี้"}</span>
                    </button>
                  </div>
                </form>
              )}

              {/* Vocabulary Cards List */}
              {activeStage.vocab.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-brand-border bg-[#FAF9F6] p-8 text-center space-y-2">
                  <div className="text-3xl">🃏</div>
                  <p className="text-sm font-bold text-brand-text">ยังไม่มีการ์ดคำศัพท์ในด่านนี้</p>
                  <p className="text-xs text-brand-muted">
                    กดปุ่ม &ldquo;+ เพิ่มคำศัพท์&rdquo; ด้านบน เพื่อเพิ่มคำศัพท์ วลี และเสียงอ่านให้ผู้เรียนฝึกก่อนเล่นเกม
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {activeStage.vocab.map((item, idx) => (
                    <div
                      key={item.id}
                      className="rounded-2xl border-2 border-brand-border bg-[#FAF9F6] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-brand-sky/50 transition-colors"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white border border-brand-border text-2xl shadow-xs">
                          {item.emoji}
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11px] font-bold text-brand-muted">
                              #{idx + 1}
                            </span>
                            <span className="text-sm font-black text-brand-text">{item.term}</span>
                            {item.phonetic && (
                              <span className="rounded-full bg-brand-primarySoft px-2 py-0.5 font-mono text-[10px] font-bold text-brand-primary">
                                {item.phonetic}
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-bold text-[#3A8400]">
                            {item.meaningTh}{" "}
                            <span className="font-normal text-brand-muted">· {item.meaningEn}</span>
                          </div>
                          <div className="text-[11px] text-brand-muted truncate">
                            ตัวอย่าง: {item.exampleTarget} ({item.exampleTh})
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => testSpeakAudio(item.term, activeTrack.speechLocale, 0.95)}
                          className="inline-flex items-center gap-1 rounded-xl border border-brand-sky/40 bg-[#E8F7FF] px-2.5 py-1.5 text-[11px] font-extrabold text-[#0C6E9E] hover:brightness-95"
                          title="ทดสอบฟังเสียงคำศัพท์นี้"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          <span>ฟังเสียง</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => moveVocab(item.id, -1)}
                          disabled={idx === 0}
                          className="rounded-lg border border-brand-border bg-white p-1.5 text-brand-muted hover:text-brand-text disabled:opacity-30"
                          title="เลื่อนขึ้น"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveVocab(item.id, 1)}
                          disabled={idx === activeStage.vocab.length - 1}
                          className="rounded-lg border border-brand-border bg-white p-1.5 text-brand-muted hover:text-brand-text disabled:opacity-30"
                          title="เลื่อนลง"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditVocab(item)}
                          className="rounded-lg border border-brand-border bg-white p-1.5 text-brand-primary hover:bg-brand-primarySoft"
                          title="แก้ไขคำศัพท์"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteVocab(item.id)}
                          className="rounded-lg border border-brand-border bg-white p-1.5 text-brand-coral hover:bg-[#FFF1F1]"
                          title="ลบคำศัพท์"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-3xl border-2 border-dashed border-brand-border bg-white p-10 text-center space-y-2">
              <p className="text-sm font-bold text-brand-text">
                เลือก Unit และด่านย่อยจากเมนูด้านซ้าย เพื่อจัดการคำศัพท์
              </p>
              {activeUnit && (
                <button
                  type="button"
                  onClick={() => openAddStage(activeUnit)}
                  className="lingora-btn-primary text-xs"
                >
                  + เพิ่มด่านย่อยแรกใน {activeUnit.titleTh}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* IMPORT JSON MODAL */}
      {importOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-brand-text/45 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl rounded-3xl border-2 border-brand-border bg-white p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-brand-text">
                📥 นำเข้าข้อมูลหลักสูตร JSON (Import JSON)
              </h3>
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="rounded-lg p-1 text-brand-muted hover:text-brand-text"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-brand-muted">
              รองรับทั้งไฟล์ JSON ของภาษาเดียว (ที่ Export ออกไปแก้ไขจำนวนมาก) หรือไฟล์รวมทุกภาษาเป็น Array
            </p>

            <div className="flex items-center gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const txt = await file.text();
                  setImportJsonText(txt);
                }}
                className="text-xs"
              />
            </div>

            <textarea
              rows={9}
              placeholder='วางโค้ด JSON หลักสูตรที่นี่ (เช่น { "code": "th", "units": [...] })'
              value={importJsonText}
              onChange={(e) => setImportJsonText(e.target.value)}
              className="lingora-input font-mono text-[11px]"
            />

            {importError && (
              <div className="rounded-xl border border-brand-coral/40 bg-[#FFF1F1] px-3 py-2 text-xs font-bold text-brand-coral">
                {importError}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="lingora-btn-secondary py-2 px-4 text-xs"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={!importJsonText.trim() || saving}
                onClick={handleImportConfirm}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-brand-lime border-b-4 border-brand-limeDark px-5 py-2 text-xs font-extrabold text-white disabled:opacity-45"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>ยืนยันนำเข้าและบันทึก</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
