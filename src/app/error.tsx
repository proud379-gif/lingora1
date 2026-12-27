"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCw } from "lucide-react";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("LINGORA runtime error:", error);
  }, [error]);

  return (
    <div className="min-h-[100dvh] bg-brand-bg flex items-center justify-center p-4">
      <div className="lingora-card max-w-md w-full p-6 sm:p-8 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-pinkSoft text-brand-pink">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-lg font-bold text-brand-text">
            เกิดข้อผิดพลาดในการโหลดหน้าเว็บ
          </h1>
          <p className="text-xs sm:text-sm text-brand-muted leading-relaxed">
            กรุณาลองโหลดใหม่อีกครั้ง หากยังพบปัญหาบนมือถือให้ลองสลับเครือข่ายหรือเปิดผ่าน Chrome/Safari
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="lingora-btn-primary text-xs sm:text-sm"
          >
            <RotateCw className="h-4 w-4" />
            <span>ลองใหม่อีกครั้ง</span>
          </button>
          <Link href="/" className="lingora-btn-secondary text-xs sm:text-sm">
            <Home className="h-4 w-4" />
            <span>กลับหน้าหลัก</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
