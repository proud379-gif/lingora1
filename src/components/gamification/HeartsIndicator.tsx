"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Heart } from "lucide-react";
import { formatCountdown } from "@/lib/gamification/hearts";
import { useHearts } from "./HeartsProvider";

interface HeartsIndicatorProps {
  variant?: "compact" | "full";
  showTimer?: boolean;
  clickable?: boolean;
}

export function HeartsIndicator({
  variant = "compact",
  showTimer = true,
  clickable = true,
}: HeartsIndicatorProps) {
  const { heartsState, lastLossAt, openOutOfHeartsModal } = useHearts();
  const [shaking, setShaking] = useState(false);
  const [showMinusOne, setShowMinusOne] = useState(false);

  useEffect(() => {
    if (!lastLossAt) return;
    setShaking(true);
    setShowMinusOne(true);
    const t1 = window.setTimeout(() => setShaking(false), 550);
    const t2 = window.setTimeout(() => setShowMinusOne(false), 1100);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [lastLossAt]);

  const isEmpty = heartsState.hearts <= 0;
  const Wrapper = clickable ? "button" : "div";

  return (
    <Wrapper
      type={clickable ? "button" : undefined}
      onClick={clickable ? openOutOfHeartsModal : undefined}
      title={
        heartsState.isFull
          ? `หัวใจเต็ม ${heartsState.hearts}/${heartsState.maxHearts}`
          : `หัวใจ ${heartsState.hearts}/${heartsState.maxHearts} · ดวงถัดไปคืนใน ${formatCountdown(heartsState.nextHeartInSeconds)}`
      }
      className={`relative inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition-colors ${
        isEmpty
          ? "border-[#FF99AD] bg-[#FFE6EC] text-[#C81D45]"
          : "border-[#FFD4DC] bg-[#FFF5F7] text-[#D91F4A] hover:bg-[#FFECEF]"
      } ${clickable ? "cursor-pointer" : ""}`}
    >
      <motion.div
        animate={shaking ? { x: [0, -5, 5, -4, 4, 0], scale: [1, 1.15, 0.92, 1] } : {}}
        transition={{ duration: 0.45 }}
        className="inline-flex items-center gap-1"
      >
        {variant === "full" ? (
          <span className="inline-flex items-center gap-0.5">
            {Array.from({ length: heartsState.maxHearts }).map((_, idx) => {
              const filled = idx < heartsState.hearts;
              return (
                <motion.span
                  key={idx}
                  initial={false}
                  animate={filled ? { scale: 1, opacity: 1 } : { scale: 0.86, opacity: 0.45 }}
                  transition={{ type: "spring", stiffness: 420, damping: 24 }}
                  className="inline-flex"
                >
                  <Heart
                    className={`h-4 w-4 ${
                      filled
                        ? "fill-[#FF3B64] text-[#FF3B64] drop-shadow-[0_1px_2px_rgba(255,59,100,0.35)]"
                        : "fill-[#F1E4E8] text-[#D7BAC3]"
                    }`}
                  />
                </motion.span>
              );
            })}
          </span>
        ) : (
          <Heart
            className={`h-3.5 w-3.5 ${
              isEmpty ? "fill-none text-[#C81D45]" : "fill-[#FF3B64] text-[#FF3B64]"
            }`}
          />
        )}

        <span className="font-mono tabular-nums text-[11px] sm:text-xs font-extrabold">
          {variant === "full"
            ? `${heartsState.hearts}/${heartsState.maxHearts}`
            : heartsState.hearts}
        </span>

        {showTimer && !heartsState.isFull && heartsState.nextHeartInSeconds > 0 && (
          <span className="font-mono tabular-nums text-[10px] font-semibold text-[#B81E43]/80 pl-0.5 border-l border-[#FFCCD5]">
            {formatCountdown(heartsState.nextHeartInSeconds)}
          </span>
        )}
      </motion.div>

      <AnimatePresence>
        {showMinusOne && (
          <motion.span
            initial={{ opacity: 0, y: 2, scale: 0.8 }}
            animate={{ opacity: 1, y: -18, scale: 1.05 }}
            exit={{ opacity: 0, y: -30, scale: 0.9 }}
            transition={{ duration: 0.7 }}
            className="pointer-events-none absolute -top-1 right-1 z-20 whitespace-nowrap rounded-full bg-[#FF3B64] px-1.5 py-0.5 font-mono text-[10px] font-black text-white shadow-md"
          >
            -1 ❤️
          </motion.span>
        )}
      </AnimatePresence>
    </Wrapper>
  );
}
