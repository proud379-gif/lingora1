"use client";

import { useRef, useState } from "react";
import { Camera, Link2, Loader2, Trash2, Upload } from "lucide-react";

interface AvatarEditorProps {
  name: string;
  value: string | null;
  onChange: (nextUrl: string | null) => void;
  size?: "md" | "lg";
  compact?: boolean;
}

const MAX_OUTPUT_PX = 256;
const MAX_INPUT_BYTES = 10 * 1024 * 1024; // 10 MB source limit before client resize

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "LG";
  return parts
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

async function compressAvatarFile(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("กรุณาเลือกไฟล์รูปภาพ (JPG, PNG, WebP)");
  }
  if (file.type === "image/svg+xml") {
    throw new Error("ไม่รองรับไฟล์ SVG กรุณาเลือกไฟล์ JPG, PNG หรือ WebP");
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error("ขนาดไฟล์ใหญ่เกิน 10 MB กรุณาเลือกรูปที่เล็กลง");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("ไม่สามารถอ่านไฟล์รูปภาพได้"));
      el.src = objectUrl;
    });

    const side = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
    if (!side || side <= 0) {
      throw new Error("ไฟล์รูปภาพไม่ถูกต้อง");
    }

    const sx = Math.max(0, Math.floor(((img.naturalWidth || img.width) - side) / 2));
    const sy = Math.max(0, Math.floor(((img.naturalHeight || img.height) - side) / 2));

    const canvas = document.createElement("canvas");
    canvas.width = MAX_OUTPUT_PX;
    canvas.height = MAX_OUTPUT_PX;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("เบราว์เซอร์ไม่รองรับการย่อขนาดรูปภาพ");
    }

    // Fill soft white backdrop so transparent PNGs stay clean when saved as JPEG
    ctx.fillStyle = "#F4F6FB";
    ctx.fillRect(0, 0, MAX_OUTPUT_PX, MAX_OUTPUT_PX);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, sx, sy, side, side, 0, 0, MAX_OUTPUT_PX, MAX_OUTPUT_PX);

    // Prefer compact JPEG; fall back slightly lower quality if needed
    let dataUrl = canvas.toDataURL("image/jpeg", 0.84);
    if (dataUrl.length > 340000) {
      dataUrl = canvas.toDataURL("image/jpeg", 0.68);
    }
    if (dataUrl.length > 350000) {
      dataUrl = canvas.toDataURL("image/webp", 0.65);
    }
    if (dataUrl.length > 355000) {
      throw new Error("รูปภาพมีรายละเอียดสูงเกินไป กรุณาเลือกรูปอื่น");
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function AvatarEditor({
  name,
  value,
  onChange,
  size = "lg",
  compact = false,
}: AvatarEditorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [processing, setProcessing] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlDraft, setUrlDraft] = useState(value && /^https?:\/\//i.test(value) ? value : "");
  const [error, setError] = useState("");

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setError("");
    setProcessing(true);
    try {
      const dataUrl = await compressAvatarFile(file);
      onChange(dataUrl);
      setUrlDraft("");
      setShowUrlInput(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "อัปโหลดรูปไม่สำเร็จ");
    } finally {
      setProcessing(false);
    }
  }

  function applyUrl() {
    const trimmed = urlDraft.trim();
    setError("");
    if (!trimmed) {
      onChange(null);
      setShowUrlInput(false);
      return;
    }
    if (!/^https?:\/\//i.test(trimmed)) {
      setError("ลิงก์รูปภาพต้องขึ้นต้นด้วย https:// หรือ http://");
      return;
    }
    if (trimmed.length > 600) {
      setError("ลิงก์รูปภาพยาวเกินไป");
      return;
    }
    onChange(trimmed);
    setShowUrlInput(false);
  }

  const circleClass = size === "lg" ? "h-20 w-20 text-xl" : "h-16 w-16 text-lg";

  return (
    <div className={compact ? "space-y-2.5" : "space-y-3"}>
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={processing}
          className={`group relative ${circleClass} shrink-0 overflow-hidden rounded-full border-4 border-white bg-[#7D6DF5]/15 font-bold text-[#5A48DB] shadow-md ring-1 ring-brand-border transition hover:scale-[1.03] focus:outline-none focus:ring-2 focus:ring-brand-primary`}
          title="คลิกเพื่อเปลี่ยนรูปโปรไฟล์"
        >
          {value ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={value}
              alt={name || "Avatar"}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center">
              {getInitials(name)}
            </span>
          )}
          <span className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
            {processing ? (
              <Loader2 className="h-5 w-5 animate-spin text-white" />
            ) : (
              <Camera className="h-5 w-5 text-white" />
            )}
          </span>
        </button>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={processing}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-primary/90 disabled:opacity-60"
            >
              {processing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              <span>อัปโหลดรูป</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowUrlInput((v) => !v);
                setError("");
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border bg-white px-3 py-1.5 text-xs font-semibold text-brand-text transition hover:bg-brand-bg"
            >
              <Link2 className="h-3.5 w-3.5 text-brand-muted" />
              <span>วางลิงก์รูป</span>
            </button>

            {value && (
              <button
                type="button"
                onClick={() => {
                  onChange(null);
                  setUrlDraft("");
                  setError("");
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-brand-border bg-white px-2.5 py-1.5 text-xs font-semibold text-brand-danger transition hover:bg-red-50"
                title="ลบรูปโปรไฟล์กลับเป็นตัวอักษรย่อ"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>ลบรูป</span>
              </button>
            )}
          </div>
          <p className="text-[11px] text-brand-muted leading-snug">
            รองรับ JPG, PNG, WebP (ระบบจะตัดเป็นสี่เหลี่ยมจัตุรัสและย่อขนาดให้อัตโนมัติ)
          </p>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={handleFileChange}
      />

      {showUrlInput && (
        <div className="flex flex-wrap gap-2 rounded-xl border border-brand-border bg-brand-bg/60 p-2.5">
          <input
            type="url"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            placeholder="https://example.com/your-photo.jpg"
            className="lingora-input min-w-0 flex-1 py-1.5 text-xs"
          />
          <button
            type="button"
            onClick={applyUrl}
            className="shrink-0 rounded-xl bg-brand-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-primary/90"
          >
            ใช้รูปนี้
          </button>
        </div>
      )}

      {error && (
        <p className="text-xs font-medium text-brand-danger">{error}</p>
      )}
    </div>
  );
}
