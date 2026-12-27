"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, CheckCircle2, Link2, Loader2, Trash2, Upload } from "lucide-react";
import { UserAvatar } from "./UserAvatar";

interface AvatarEditorProps {
  name: string;
  value: string | null;
  onChange: (nextUrl: string | null) => void | Promise<void>;
  size?: "md" | "lg";
  compact?: boolean;
  saving?: boolean;
  statusMessage?: string;
  externalError?: string;
}

const MAX_OUTPUT_PX = 256;
const MAX_INPUT_BYTES = 10 * 1024 * 1024; // 10 MB source limit before client resize
const MAX_DATA_URL_LENGTH = 480000;

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);
const ALLOWED_EXT_RE = /\.(jpe?g|png|webp)$/i;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("ไม่สามารถอ่านข้อมูลไฟล์รูปภาพได้"));
      }
    };
    reader.onerror = () => reject(new Error("เกิดข้อผิดพลาดระหว่างอ่านไฟล์รูปภาพ"));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("ไม่สามารถเปิดไฟล์รูปภาพนี้ได้ กรุณาลองไฟล์ JPG, PNG หรือ WEBP อื่น"));
    el.src = src;
  });
}

async function compressAvatarFile(file: File): Promise<string> {
  const mime = (file.type || "").toLowerCase();
  const hasAllowedExt = ALLOWED_EXT_RE.test(file.name || "");

  if (mime === "image/svg+xml" || /\.svg$/i.test(file.name || "")) {
    throw new Error("ไม่รองรับไฟล์ SVG กรุณาเลือกรูป JPG, JPEG, PNG หรือ WEBP");
  }
  if (!ALLOWED_TYPES.has(mime) && !(mime === "" && hasAllowedExt)) {
    throw new Error("รองรับเฉพาะไฟล์รูป JPG, JPEG, PNG และ WEBP เท่านั้น");
  }
  if (file.size === 0) {
    throw new Error("ไฟล์รูปภาพว่างเปล่า กรุณาเลือกไฟล์อื่น");
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error("ขนาดไฟล์ใหญ่เกิน 10 MB กรุณาเลือกรูปที่เล็กลง");
  }

  // FileReader works more reliably across iOS Safari, Android Chrome, and WebViews
  const sourceDataUrl = await readFileAsDataUrl(file);
  const img = await loadImageElement(sourceDataUrl);

  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;
  const side = Math.min(naturalW, naturalH);
  if (!side || side <= 0) {
    throw new Error("ขนาดรูปภาพไม่ถูกต้อง กรุณาเลือกไฟล์อื่น");
  }

  const sx = Math.max(0, Math.floor((naturalW - side) / 2));
  const sy = Math.max(0, Math.floor((naturalH - side) / 2));

  const canvas = document.createElement("canvas");
  canvas.width = MAX_OUTPUT_PX;
  canvas.height = MAX_OUTPUT_PX;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("เบราว์เซอร์ไม่รองรับการย่อขนาดรูปภาพ");
  }

  // Soft neutral background prevents transparent PNGs from turning black in JPEG
  ctx.fillStyle = "#F4F6FB";
  ctx.fillRect(0, 0, MAX_OUTPUT_PX, MAX_OUTPUT_PX);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, sx, sy, side, side, 0, 0, MAX_OUTPUT_PX, MAX_OUTPUT_PX);

  // Produce compact JPEG data URL (widest mobile & Safari support)
  let output = canvas.toDataURL("image/jpeg", 0.85);
  if (output.length > MAX_DATA_URL_LENGTH) {
    output = canvas.toDataURL("image/jpeg", 0.72);
  }
  if (output.length > MAX_DATA_URL_LENGTH) {
    output = canvas.toDataURL("image/webp", 0.72);
  }
  if (output.length > MAX_DATA_URL_LENGTH) {
    throw new Error("รูปภาพมีความละเอียดสูงเกินไป กรุณาเลือกรูปอื่น");
  }
  if (!/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(output)) {
    throw new Error("เบราว์เซอร์แปลงไฟล์รูปภาพไม่สำเร็จ กรุณาลองไฟล์ JPG หรือ PNG");
  }
  return output;
}

export function AvatarEditor({
  name,
  value,
  onChange,
  size = "lg",
  compact = false,
  saving = false,
  statusMessage = "",
  externalError = "",
}: AvatarEditorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [processing, setProcessing] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlDraft, setUrlDraft] = useState(
    value && /^https?:\/\//i.test(value) ? value : ""
  );
  const [localError, setLocalError] = useState("");

  useEffect(() => {
    if (value && /^https?:\/\//i.test(value)) {
      setUrlDraft(value);
    } else if (!value) {
      setUrlDraft("");
    }
  }, [value]);

  const busy = processing || saving;
  const shownError = externalError || localError;

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setLocalError("");
    setProcessing(true);
    try {
      const dataUrl = await compressAvatarFile(file);
      await onChange(dataUrl);
      setUrlDraft("");
      setShowUrlInput(false);
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : "อัปโหลดรูปไม่สำเร็จ กรุณาลองอีกครั้ง"
      );
    } finally {
      setProcessing(false);
    }
  }

  async function applyUrl() {
    const trimmed = urlDraft.trim();
    setLocalError("");
    if (!trimmed) {
      await onChange(null);
      setShowUrlInput(false);
      return;
    }
    if (!/^https?:\/\//i.test(trimmed)) {
      setLocalError("ลิงก์รูปภาพต้องขึ้นต้นด้วย https:// หรือ http://");
      return;
    }
    if (trimmed.length > 2000) {
      setLocalError("ลิงก์รูปภาพยาวเกินไป (สูงสุด 2,000 ตัวอักษร)");
      return;
    }
    await onChange(trimmed);
    setShowUrlInput(false);
  }

  const circleClass = size === "lg" ? "h-20 w-20 text-xl" : "h-16 w-16 text-lg";

  return (
    <div className={compact ? "space-y-2.5" : "space-y-3"}>
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={busy}
          className={`group relative ${circleClass} shrink-0 overflow-hidden rounded-full border-4 border-white shadow-md ring-1 ring-brand-border transition hover:scale-[1.03] focus:outline-none focus:ring-2 focus:ring-brand-primary disabled:opacity-70`}
          title="คลิกเพื่อเปลี่ยนรูปโปรไฟล์"
        >
          <UserAvatar
            name={name}
            src={value}
            sizeClass="h-full w-full text-xl"
            fallbackClassName="bg-[#7D6DF5]/15 text-[#5A48DB]"
          />
          <span
            className={`absolute inset-0 flex items-center justify-center bg-black/40 transition-opacity ${
              busy ? "opacity-100" : "opacity-0 group-hover:opacity-100"
            }`}
          >
            {busy ? (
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
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-primary/90 disabled:opacity-60"
            >
              {busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              <span>{saving ? "กำลังบันทึก..." : processing ? "กำลังเตรียมรูป..." : "อัปโหลดรูป"}</span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setShowUrlInput((v) => !v);
                setLocalError("");
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border bg-white px-3 py-1.5 text-xs font-semibold text-brand-text transition hover:bg-brand-bg disabled:opacity-60"
            >
              <Link2 className="h-3.5 w-3.5 text-brand-muted" />
              <span>วางลิงก์รูป</span>
            </button>

            {value && (
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setLocalError("");
                  await onChange(null);
                  setUrlDraft("");
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-brand-border bg-white px-2.5 py-1.5 text-xs font-semibold text-brand-danger transition hover:bg-red-50 disabled:opacity-60"
                title="ลบรูปโปรไฟล์กลับเป็นตัวอักษรย่อ"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>ลบรูป</span>
              </button>
            )}
          </div>
          <p className="text-[11px] text-brand-muted leading-snug">
            รองรับ JPG, JPEG, PNG และ WEBP (ระบบจะตัดเป็นสี่เหลี่ยมจัตุรัส ย่อขนาด และบันทึกอัตโนมัติ)
          </p>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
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
            disabled={busy}
            onClick={applyUrl}
            className="shrink-0 rounded-xl bg-brand-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-primary/90 disabled:opacity-60"
          >
            ใช้รูปนี้
          </button>
        </div>
      )}

      {statusMessage && !shownError && (
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-success">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span>{statusMessage}</span>
        </p>
      )}

      {shownError && (
        <p className="text-xs font-semibold text-brand-danger leading-snug">
          {shownError}
        </p>
      )}
    </div>
  );
}
