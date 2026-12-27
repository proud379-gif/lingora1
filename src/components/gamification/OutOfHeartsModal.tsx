"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, Clock, Heart, HeartCrack, X } from "lucide-react";
import { formatCountdown, HEART_REGEN_MINUTES, type HeartsState } from "@/lib/gamification/hearts";

interface OutOfHeartsModalProps {
  open: boolean;
  state: HeartsState;
  onClose: () => void;
}

export function OutOfHeartsModal({ open, state, onClose }: OutOfHeartsModalProps) {
  const [nowTick, setNowTick] = useState(() => Date.now());

  useEffect(() => {
    if (!open) return;
    setNowTick(Date.now());
    const id = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [open]);

  const totalRegenSec = state.regenMinutes * 60 || HEART_REGEN_MINUTES * 60;
  const remainingSec = state.nextHeartAt
    ? Math.max(0, Math.ceil((Date.parse(state.nextHeartAt) - nowTick) / 1000))
    : state.nextHeartInSeconds;
  const elapsedSec = Math.max(0, Math.min(totalRegenSec, totalRegenSec - remainingSec));
  const refillPct = Math.round((elapsedSec / totalRegenSec) * 100);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="หัวใจหมดแล้ว"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-brand-text/45 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 12 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border-2 border-[#FFCCD5] bg-white shadow-2xl"
          >
            <div className="h-2 bg-gradient-to-r from-[#FF4B6E] via-[#FF7A95] to-[#FFC800]" />

            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดหน้าต่าง"
              className="absolute right-4 top-4 rounded-xl border border-brand-border bg-white p-1.5 text-brand-muted hover:text-brand-text"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="p-6 sm:p-7 text-center space-y-5">
              {/* Pulsing Broken Heart Hero */}
              <motion.div
                animate={{ scale: [1, 1.07, 1], rotate: [0, -4, 4, 0] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-b from-[#FFE6EC] to-[#FFD1DC] border-4 border-white shadow-lg"
              >
                <HeartCrack className="h-10 w-10 text-[#FF3B64]" />
              </motion.div>

              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FFE6EC] px-3 py-0.5 text-[11px] font-bold text-[#D91F4A]">
                  0 / {state.maxHearts} หัวใจ
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-brand-text">
                  หัวใจหมดแล้ว! พักสักครู่ก่อนนะ
                </h2>
                <p className="text-xs sm:text-sm text-brand-muted leading-relaxed">
                  คุณใช้หัวใจครบ 5 ดวงแล้ว ระบบกำลังฟื้นฟูหัวใจคืนให้อัตโนมัติ (1 ดวงทุก {state.regenMinutes} นาที) เพื่อให้กลับมาลุยบทเรียนต่อได้
                </p>
              </div>

              {/* 5 Heart Slots */}
              <div className="flex items-center justify-center gap-2">
                {Array.from({ length: state.maxHearts }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-2xl border-2 ${
                      idx < state.hearts
                        ? "border-[#FF8FA5] bg-[#FFE6EC]"
                        : "border-dashed border-brand-border bg-brand-bg/60"
                    }`}
                  >
                    <Heart
                      className={`h-5 w-5 ${
                        idx < state.hearts
                          ? "fill-[#FF3B64] text-[#FF3B64]"
                          : "fill-none text-brand-border"
                      }`}
                    />
                  </span>
                ))}
              </div>

              {/* Live Regeneration Countdown Card */}
              <div className="rounded-2xl border-2 border-[#FFE1E7] bg-[#FFF5F7] p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-bold text-[#B81E43]">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-4 w-4" />
                    <span>หัวใจดวงถัดไปจะคืนใน</span>
                  </span>
                  <span className="font-mono text-base font-black tabular-nums text-[#FF3B64]">
                    {formatCountdown(remainingSec)}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-white ring-1 ring-[#FFD4DC]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#FF4B6E] to-[#FF8A65] transition-all duration-500"
                    style={{ width: `${Math.max(4, refillPct)}%` }}
                  />
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <Link
                  href="/vocabulary"
                  onClick={onClose}
                  className="lingora-btn-primary w-full text-sm"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>ทบทวนคำศัพท์ฟรี (ไม่เสียหัวใจ)</span>
                </Link>
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href="/dashboard"
                    onClick={onClose}
                    className="lingora-btn-secondary py-2 text-xs"
                  >
                    กลับหน้าหลัก
                  </Link>
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-2xl border-2 border-brand-border bg-white px-4 py-2 text-xs font-bold text-brand-muted hover:text-brand-text"
                  >
                    เข้าใจแล้ว
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
