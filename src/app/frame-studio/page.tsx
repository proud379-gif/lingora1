"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check,
  CheckCircle2,
  Crown,
  Download,
  Image as ImageIcon,
  Loader2,
  Lock,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import { AppShell } from "@/components/ui/AppShell";
import { UserAvatar, PremiumMemberBadge } from "@/components/profile/UserAvatar";
import { ensureClientUserSession, syncProgressToFirestore } from "@/lib/firebase/auth";
import type { AiFrameStyle, AiFrameStyleMeta } from "@/lib/ai-frames/generator";
import { PROFILE_FRAMES } from "@/lib/subscription/plans";
import type { UserProfile } from "@/types/lingora";

interface SavedAiFrame {
  id: string;
  prompt: string;
  style: AiFrameStyle;
  title: string;
  image_data_url: string;
  provider: string;
  created_at: string;
}

interface PreviewFrame {
  prompt: string;
  style: AiFrameStyle;
  title: string;
  imageDataUrl: string;
  provider: string;
}

interface QuotaState {
  usageMonth: string;
  quotaUsed: number;
  quotaLimit: number;
  quotaRemaining: number;
}

const PROMPT_SUGGESTIONS: Array<{ label: string; prompt: string; style: AiFrameStyle }> = [
  {
    label: "⚡ ไซเบอร์พังก์ม่วงฟ้า",
    prompt: "วงแหวนไซเบอร์พังก์สีชมพูม่วงตัดฟ้านีออน มีเส้นแสงดิจิทัลเรืองแสง",
    style: "Cyberpunk",
  },
  {
    label: "👑 มงกุฎทอง 24K",
    prompt: "กรอบทองคำหรูหราประกายเพชรระดับราชวงศ์ VIP",
    style: "Luxury",
  },
  {
    label: "🌌 กาแล็กซีออโรรา",
    prompt: "วงแหวนจักรวาลเนบิวลาสีม่วงครามและละอองดาวระยิบระยับ",
    style: "Galaxy",
  },
  {
    label: "💎 คริสตัลน้ำแข็ง",
    prompt: "ผลึกคริสตัลสีฟ้าครามใสสะท้อนแสงรุ้งพรีเมียม",
    style: "Crystal",
  },
  {
    label: "🎮 เกมมิ่งมังกรเพลิง",
    prompt: "เกราะอีสปอร์ตสีแดงทองพลังงานเพลิงระดับแชมป์เปียน",
    style: "Gaming",
  },
];

export default function AiFrameStudioPage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [effectivePlanNameTh, setEffectivePlanNameTh] = useState("Free");
  const [styles, setStyles] = useState<AiFrameStyleMeta[]>([]);
  const [frames, setFrames] = useState<SavedAiFrame[]>([]);
  const [quota, setQuota] = useState<QuotaState>({
    usageMonth: "",
    quotaUsed: 0,
    quotaLimit: 0,
    quotaRemaining: 0,
  });

  const [selectedStyle, setSelectedStyle] = useState<AiFrameStyle>("Neon");
  const [prompt, setPrompt] = useState("ขอบนีออนเรืองแสงสีฟ้ามรกตประกายดาวพรีเมียม");
  const [previewBg, setPreviewBg] = useState<"checker" | "dark" | "light">("checker");
  const [previewFrame, setPreviewFrame] = useState<PreviewFrame | null>(null);

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyFrameId, setBusyFrameId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  const loadStudio = useCallback(async () => {
    const resolvedUser = await ensureClientUserSession();
    if (!resolvedUser) {
      window.location.replace("/login?next=/frame-studio");
      return;
    }
    setUser(resolvedUser);

    const res = await fetch("/api/ai-frames", { cache: "no-store" });
    if (res.status === 401) {
      window.location.replace("/login?next=/frame-studio");
      return;
    }
    const json = await res.json().catch(() => ({}));
    if (res.ok) {
      setUnlocked(Boolean(json.unlocked));
      setEffectivePlanNameTh(String(json.effectivePlanNameTh || "Free"));
      if (json.quota) setQuota(json.quota);
      if (Array.isArray(json.styles)) setStyles(json.styles);
      if (Array.isArray(json.frames)) setFrames(json.frames);
    }
  }, []);

  useEffect(() => {
    loadStudio().finally(() => setLoading(false));
  }, [loadStudio]);

  async function handleGenerate(isRegenerate = false) {
    if (generating) return;
    setErrorMsg("");
    setStatusMsg("");

    if (!prompt.trim() || prompt.trim().length < 2) {
      setErrorMsg("กรุณาพิมพ์คำอธิบายสไตล์กรอบรูปที่ต้องการอย่างน้อย 2 ตัวอักษร");
      return;
    }

    setGenerating(true);
    try {
      const res = await fetch("/api/ai-frames/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          prompt: prompt.trim(),
          style: selectedStyle,
          seed: isRegenerate ? `${Date.now()}-${Math.random()}` : undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (json.quota) setQuota(json.quota);
        setErrorMsg(json.error || "ไม่สามารถสร้างกรอบรูปได้ในขณะนี้");
        return;
      }
      if (json.preview) {
        setPreviewFrame(json.preview as PreviewFrame);
        setStatusMsg("สร้างกรอบรูป PNG พื้นหลังโปร่งใสสำเร็จ! กด 'บันทึกและใช้งาน' หรือ 'Generate ใหม่' ได้เลย");
      }
      if (json.quota) setQuota(json.quota);
    } catch {
      setErrorMsg("เชื่อมต่อระบบ AI Frame Studio ไม่สำเร็จ กรุณาลองอีกครั้ง");
    } finally {
      setGenerating(false);
    }
  }

  async function handleSavePreview(equipNow: boolean) {
    if (!previewFrame || saving) return;
    setErrorMsg("");
    setStatusMsg("");
    setSaving(true);
    try {
      const res = await fetch("/api/ai-frames", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          action: "save",
          prompt: previewFrame.prompt,
          style: previewFrame.style,
          title: previewFrame.title,
          imageDataUrl: previewFrame.imageDataUrl,
          provider: previewFrame.provider,
          equip: equipNow,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(json.error || "บันทึกกรอบรูปไม่สำเร็จ");
        return;
      }
      if (json.frame) {
        setFrames((prev) => [json.frame as SavedAiFrame, ...prev]);
      }
      if (json.user) {
        setUser(json.user as UserProfile);
        syncProgressToFirestore(json.user as UserProfile).catch(() => {});
      }
      setStatusMsg(
        equipNow
          ? "บันทึกและติดตั้งกรอบรูปบนโปรไฟล์ของคุณเรียบร้อยแล้ว!"
          : "บันทึกกรอบรูปเข้าคลังเรียบร้อยแล้ว!"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleEquipSavedFrame(frameId: string) {
    setErrorMsg("");
    setStatusMsg("");
    setBusyFrameId(frameId);
    try {
      const res = await fetch("/api/ai-frames", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ action: "equip", frameId }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(json.error || "เปลี่ยนกรอบรูปไม่สำเร็จ");
        return;
      }
      if (json.user) {
        setUser(json.user as UserProfile);
        syncProgressToFirestore(json.user as UserProfile).catch(() => {});
      }
      setStatusMsg("เปิดใช้งานกรอบรูป AI บนโปรไฟล์ทุกหน้าเรียบร้อยแล้ว!");
    } finally {
      setBusyFrameId(null);
    }
  }

  async function handleEquipBasicFrame(basicId: string) {
    setErrorMsg("");
    setStatusMsg("");
    setBusyFrameId(basicId);
    try {
      const res = await fetch("/api/rewards", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ activeFrame: basicId }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(json.error || "เปลี่ยนกรอบพื้นฐานไม่สำเร็จ");
        return;
      }
      if (json.user) {
        setUser(json.user as UserProfile);
        syncProgressToFirestore(json.user as UserProfile).catch(() => {});
      }
      setStatusMsg("เปลี่ยนกรอบรูปพื้นฐานเรียบร้อยแล้ว!");
    } finally {
      setBusyFrameId(null);
    }
  }

  async function handleDeleteFrame(frameId: string) {
    setErrorMsg("");
    setStatusMsg("");
    setBusyFrameId(frameId);
    try {
      const res = await fetch(`/api/ai-frames?id=${encodeURIComponent(frameId)}`, {
        method: "DELETE",
        cache: "no-store",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(json.error || "ลบกรอบรูปไม่สำเร็จ");
        return;
      }
      setFrames((prev) => prev.filter((f) => f.id !== frameId));
      if (json.user) {
        setUser(json.user as UserProfile);
        syncProgressToFirestore(json.user as UserProfile).catch(() => {});
      }
      setStatusMsg("ลบกรอบรูปออกจากคลังแล้ว");
    } finally {
      setBusyFrameId(null);
    }
  }

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-brand-bg flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand-primary" />
      </div>
    );
  }

  const activePreviewImageUrl = previewFrame?.imageDataUrl || user.active_frame_image || null;
  const activePreviewFrameId = previewFrame
    ? `ai:preview`
    : user.active_frame || "none";

  const quotaPct =
    quota.quotaLimit > 0
      ? Math.min(100, Math.round((quota.quotaUsed / quota.quotaLimit) * 100))
      : 0;
  const basicFrames = PROFILE_FRAMES.filter((f) => !f.requiresPremium);

  return (
    <AppShell user={user}>
      <div className="space-y-6">
        {/* Hero Header */}
        <div className="rounded-3xl border border-brand-border bg-white overflow-hidden shadow-elevated">
          <div className="grid grid-cols-5 h-1.5">
            <div className="bg-amber-400" />
            <div className="bg-pink-500" />
            <div className="bg-violet-600" />
            <div className="bg-cyan-500" />
            <div className="bg-emerald-500" />
          </div>
          <div className="p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-[11px] font-bold text-amber-800">
                <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                <span>AI Profile Frame Studio · Transparent PNG Export</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-brand-text">
                ออกแบบกรอบรูปโปรไฟล์ด้วย AI เฉพาะตัวคุณ
              </h1>
              <p className="text-sm text-brand-muted">
                เลือกสไตล์ที่คุณชอบ พิมพ์คำอธิบายลวดลายหรือโทนสี แล้วให้ AI สร้างไฟล์กรอบรูป PNG
                พื้นหลังโปร่งใสสำหรับสวมใส่บน Profile, Dashboard และ Leaderboard ได้จริงทุกอุปกรณ์
              </p>
            </div>

            <div className="rounded-2xl border border-brand-border bg-brand-bg/60 p-4 min-w-[260px] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-brand-muted">แพ็กเกจปัจจุบัน</span>
                <PremiumMemberBadge activePlanCode={user.active_plan_code} />
                {(!user.active_plan_code || user.active_plan_code === "free") && (
                  <span className="rounded-full bg-white border border-brand-border px-2 py-0.5 text-[10px] font-bold text-brand-muted">
                    {effectivePlanNameTh}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between text-xs font-bold text-brand-text">
                <span>โควตา AI Frame เดือนนี้</span>
                <span className="font-mono text-brand-primary">
                  เหลือ {quota.quotaRemaining} / {quota.quotaLimit} ครั้ง
                </span>
              </div>
              <div className="h-2 rounded-full bg-white border border-brand-border overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 via-pink-500 to-violet-600 transition-all"
                  style={{ width: `${unlocked ? Math.max(8, 100 - quotaPct) : 0}%` }}
                />
              </div>
              {!unlocked ? (
                <Link
                  href="/pricing?plan=premium_rewards"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-white hover:bg-amber-600 transition"
                >
                  <Crown className="h-3.5 w-3.5" />
                  <span>ปลดล็อกสิทธิ์ AI Frame (เริ่มต้น ฿39/เดือน)</span>
                </Link>
              ) : (
                <div className="text-[11px] text-brand-muted">
                  ใช้ไปแล้ว {quota.quotaUsed} ครั้ง · Premium Rewards 10/เดือน · AI Conversation 30/เดือน
                </div>
              )}
            </div>
          </div>
        </div>

        {(errorMsg || statusMsg) && (
          <div
            className={`rounded-2xl border px-4 py-3 text-xs font-semibold flex flex-wrap items-center justify-between gap-2 ${
              errorMsg
                ? "border-rose-200 bg-rose-50 text-rose-700"
                : "border-emerald-200 bg-emerald-50 text-emerald-800"
            }`}
          >
            <div className="flex items-center gap-2">
              {errorMsg ? <Lock className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
              <span>{errorMsg || statusMsg}</span>
            </div>
            {errorMsg && !unlocked && (
              <Link
                href="/pricing?plan=premium_rewards"
                className="rounded-lg bg-amber-500 px-3 py-1 text-[11px] font-bold text-white hover:bg-amber-600"
              >
                ดูแพ็กเกจสมาชิก
              </Link>
            )}
          </div>
        )}

        {/* Main Studio Workspace */}
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Left: Large Live Preview Stage */}
          <div className="lg:col-span-5 lingora-card p-6 flex flex-col justify-between gap-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-brand-text">
                <ImageIcon className="h-4 w-4 text-brand-primary" />
                <span>หน้าต่าง Preview กรอบรูปจริง</span>
              </div>
              <div className="flex items-center gap-1 rounded-xl border border-brand-border bg-brand-bg p-1 text-[10px] font-bold">
                {(
                  [
                    { id: "checker", label: "โปร่งใส" },
                    { id: "dark", label: "พื้นมืด" },
                    { id: "light", label: "พื้นขาว" },
                  ] as const
                ).map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => setPreviewBg(bg.id)}
                    className={`rounded-lg px-2 py-1 transition ${
                      previewBg === bg.id
                        ? "bg-white text-brand-primary shadow-xs"
                        : "text-brand-muted hover:text-brand-text"
                    }`}
                  >
                    {bg.label}
                  </button>
                ))}
              </div>
            </div>

            <div
              className={`relative flex min-h-[300px] items-center justify-center rounded-3xl border border-brand-border p-8 overflow-hidden transition-colors ${
                previewBg === "dark"
                  ? "bg-slate-900"
                  : previewBg === "light"
                  ? "bg-white"
                  : "bg-[linear-gradient(45deg,#f1f5f9_25%,transparent_25%),linear-gradient(-45deg,#f1f5f9_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#f1f5f9_75%),linear-gradient(-45deg,transparent_75%,#f1f5f9_75%)] bg-[length:20px_20px] bg-[position:0_0,0_10px,10px_-10px,-10px_0px] bg-white"
              }`}
            >
              <AnimatePresence mode="wait">
                {generating ? (
                  <motion.div
                    key="crafting"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="flex flex-col items-center gap-4 text-center"
                  >
                    <div className="relative flex h-36 w-36 items-center justify-center rounded-full">
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 2.2, ease: "linear" }}
                        className="absolute inset-0 rounded-full border-4 border-dashed border-amber-400"
                      />
                      <motion.div
                        animate={{ rotate: -360 }}
                        transition={{ repeat: Infinity, duration: 3.4, ease: "linear" }}
                        className="absolute inset-3 rounded-full border-4 border-dotted border-violet-500"
                      />
                      <Sparkles className="h-10 w-10 animate-pulse text-amber-500" />
                    </div>
                    <div
                      className={`text-xs font-bold ${
                        previewBg === "dark" ? "text-white" : "text-brand-text"
                      }`}
                    >
                      AI กำลังสร้างกรอบรูป PNG โปร่งใสสไตล์ {selectedStyle}...
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key={activePreviewImageUrl || activePreviewFrameId}
                    initial={{ opacity: 0, scale: 0.88 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ type: "spring", stiffness: 260, damping: 22 }}
                    className="relative flex flex-col items-center gap-5"
                  >
                    <div className="relative p-4">
                      <UserAvatar
                        name={user.full_name}
                        src={user.avatar_url}
                        frameId={activePreviewFrameId}
                        frameImageUrl={activePreviewImageUrl}
                        sizeClass="h-32 w-32 text-3xl"
                        fallbackClassName="bg-[#7D6DF5] text-white"
                      />
                    </div>
                    <div className="text-center space-y-1">
                      <div
                        className={`text-sm font-bold ${
                          previewBg === "dark" ? "text-white" : "text-brand-text"
                        }`}
                      >
                        {previewFrame ? previewFrame.title : "กรอบรูปที่กำลังสวมใส่ปัจจุบัน"}
                      </div>
                      <div
                        className={`text-[11px] ${
                          previewBg === "dark" ? "text-slate-300" : "text-brand-muted"
                        }`}
                      >
                        {previewFrame
                          ? "PNG พื้นหลังโปร่งใสพร้อมใช้งาน"
                          : user.active_frame_image
                          ? "กรอบ AI ที่บันทึกไว้"
                          : "กรอบมาตรฐาน"}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {previewFrame ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={generating || saving}
                  onClick={() => void handleGenerate(true)}
                  className="lingora-btn-secondary py-2.5 text-xs"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Generate ใหม่</span>
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSavePreview(false)}
                  className="lingora-btn-secondary py-2.5 text-xs"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>บันทึกเข้าคลัง</span>
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSavePreview(true)}
                  className="lingora-btn-primary py-2.5 text-xs"
                >
                  {saving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                  <span>บันทึก & ใช้งานทันที</span>
                </button>
              </div>
            ) : (
              activePreviewImageUrl && (
                <a
                  href={activePreviewImageUrl}
                  download="lingora-ai-frame.png"
                  className="lingora-btn-secondary w-full py-2.5 text-xs"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>ดาวน์โหลดไฟล์ PNG พื้นหลังโปร่งใส</span>
                </a>
              )
            )}
          </div>

          {/* Right: Style Presets & AI Prompt Controls */}
          <div className="lg:col-span-7 lingora-card p-6 space-y-5">
            <div className="space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-brand-muted">
                1. เลือกสไตล์กรอบรูป (9 สไตล์)
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-3 gap-2.5">
                {styles.map((st) => {
                  const active = selectedStyle === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setSelectedStyle(st.id)}
                      className={`group rounded-2xl border p-3 text-left transition ${
                        active
                          ? "border-brand-primary bg-brand-primarySoft/70 ring-2 ring-brand-primary/25 shadow-xs"
                          : "border-brand-border bg-white hover:bg-brand-bg"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br ${st.swatchGradient} text-xs text-white shadow-xs`}
                        >
                          {st.badge}
                        </span>
                        <span className="text-[11px] font-bold text-brand-text truncate flex-1">
                          {st.label}
                        </span>
                      </div>
                      <div className="mt-1.5 text-[10px] text-brand-muted line-clamp-1">
                        {st.labelTh}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-brand-muted">
                2. อธิบายลวดลาย สีสัน และเอฟเฟกต์แสงที่ต้องการ
              </label>
              <textarea
                rows={3}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                maxLength={260}
                placeholder="เช่น ขอบแสงสีทองหรูหรา มีประกายดาวสีฟ้าและอัญมณีเรืองแสง..."
                className="lingora-input resize-none text-sm"
              />
              <div className="flex flex-wrap gap-1.5">
                {PROMPT_SUGGESTIONS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      setSelectedStyle(item.style);
                      setPrompt(item.prompt);
                    }}
                    className="rounded-full border border-brand-border bg-brand-bg/70 px-2.5 py-1 text-[11px] font-semibold text-brand-text hover:bg-brand-primarySoft/70 transition"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-brand-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-brand-muted">
                {unlocked
                  ? quota.quotaRemaining > 0
                    ? `พร้อมสร้างทันที · ใช้ไป ${quota.quotaUsed}/${quota.quotaLimit} ครั้งในเดือนนี้`
                    : "โควตาสร้างกรอบรูป AI เดือนนี้ครบแล้ว"
                  : "ต้องใช้แพ็กเกจ Premium Rewards (฿39) หรือ AI Conversation (฿199)"}
              </div>
              <button
                type="button"
                disabled={generating || (unlocked && quota.quotaRemaining <= 0)}
                onClick={() => void handleGenerate(false)}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-amber-500 px-6 py-3 text-sm font-extrabold text-white shadow-md hover:brightness-105 disabled:opacity-60 transition"
              >
                {generating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : unlocked ? (
                  <Wand2 className="h-4 w-4" />
                ) : (
                  <Lock className="h-4 w-4" />
                )}
                <span>{generating ? "กำลังสร้างกรอบ PNG..." : "AI Generate Frame"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Saved AI Frames Gallery + Basic Free Frames */}
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 lingora-card p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-bold text-brand-text">
                <Sparkles className="h-4 w-4 text-amber-500" />
                <span>คลังกรอบรูป AI ของฉัน ({frames.length})</span>
              </h2>
              <Link href="/profile" className="text-xs font-bold text-brand-primary hover:underline">
                กลับไปหน้า Profile →
              </Link>
            </div>

            {frames.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-brand-border bg-brand-bg/40 p-8 text-center text-xs text-brand-muted">
                ยังไม่มีกรอบรูป AI ที่บันทึกไว้ — กดปุ่ม &ldquo;AI Generate Frame&rdquo; ด้านบนเพื่อสร้างกรอบแรกของคุณได้เลย!
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
                {frames.map((frame) => {
                  const isEquipped = user.active_frame === `ai:${frame.id}`;
                  return (
                    <div
                      key={frame.id}
                      className={`rounded-2xl border p-4 space-y-3 transition ${
                        isEquipped
                          ? "border-brand-primary bg-brand-primarySoft/40 ring-2 ring-brand-primary/20"
                          : "border-brand-border bg-white"
                      }`}
                    >
                      <div className="flex justify-center py-2">
                        <UserAvatar
                          name={user.full_name}
                          src={user.avatar_url}
                          frameId={`ai:${frame.id}`}
                          frameImageUrl={frame.image_data_url}
                          sizeClass="h-16 w-16 text-sm"
                        />
                      </div>
                      <div className="space-y-0.5 text-center">
                        <div className="text-xs font-bold text-brand-text truncate" title={frame.title}>
                          {frame.title}
                        </div>
                        <div className="text-[10px] text-brand-muted">
                          สไตล์ {frame.style}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busyFrameId !== null || isEquipped || !unlocked}
                          onClick={() => void handleEquipSavedFrame(frame.id)}
                          className={`flex-1 rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition ${
                            isEquipped
                              ? "bg-emerald-600 text-white"
                              : "bg-brand-primary text-white hover:bg-brand-primary/90 disabled:opacity-50"
                          }`}
                        >
                          {isEquipped ? "กำลังใช้งาน" : "เลือกใช้กรอบ"}
                        </button>
                        <a
                          href={frame.image_data_url}
                          download={`lingora-frame-${frame.style.toLowerCase()}.png`}
                          title="ดาวน์โหลด PNG"
                          className="rounded-xl border border-brand-border p-1.5 text-brand-muted hover:text-brand-text"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </a>
                        <button
                          type="button"
                          disabled={busyFrameId !== null}
                          onClick={() => void handleDeleteFrame(frame.id)}
                          title="ลบกรอบนี้"
                          className="rounded-xl border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="lg:col-span-4 lingora-card p-6 space-y-4">
            <h2 className="text-base font-bold text-brand-text">
              กรอบพื้นฐานฟรี (ใช้ได้ทุกแพ็กเกจ)
            </h2>
            <p className="text-xs text-brand-muted">
              ผู้ใช้ทุกบัญชีสามารถสลับใช้งานกรอบพื้นฐานฟรีได้ทันทีไม่มีค่าใช้จ่าย
            </p>
            <div className="space-y-2.5">
              {basicFrames.map((f) => {
                const active = (user.active_frame || "none") === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    disabled={busyFrameId !== null}
                    onClick={() => void handleEquipBasicFrame(f.id)}
                    className={`w-full rounded-2xl border p-3 flex items-center justify-between gap-3 text-left transition ${
                      active
                        ? "border-brand-primary bg-brand-primarySoft/60"
                        : "border-brand-border bg-white hover:bg-brand-bg"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <UserAvatar
                        name={user.full_name}
                        src={user.avatar_url}
                        frameId={f.id}
                        sizeClass="h-10 w-10 text-xs"
                      />
                      <span className="text-xs font-bold text-brand-text">{f.labelTh}</span>
                    </div>
                    {active && (
                      <span className="rounded-full bg-brand-primary px-2 py-0.5 text-[10px] font-bold text-white">
                        ใช้อยู่
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
