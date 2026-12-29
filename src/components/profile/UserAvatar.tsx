"use client";

import { useState } from "react";
import { Crown } from "lucide-react";
import { getFrameOption } from "@/lib/subscription/plans";

interface UserAvatarProps {
  name: string;
  src?: string | null;
  frameId?: string | null;
  frameImageUrl?: string | null;
  sizeClass?: string;
  className?: string;
  fallbackClassName?: string;
}

export function getAvatarInitials(name: string): string {
  const parts = (name || "LG")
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

export function UserAvatar({
  name,
  src,
  frameId,
  frameImageUrl,
  sizeClass = "h-10 w-10 text-xs",
  className = "",
  fallbackClassName = "bg-[#E6E3FB] text-[#5B4BD6]",
}: UserAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const cleanSrc = typeof src === "string" ? src.trim() : "";
  const showImage = Boolean(cleanSrc && failedSrc !== cleanSrc);
  const cleanFrameImg = typeof frameImageUrl === "string" ? frameImageUrl.trim() : "";
  const hasCustomFrameImage = Boolean(
    cleanFrameImg && frameId && String(frameId).startsWith("ai:")
  );
  const frame = getFrameOption(frameId);
  const frameRing =
    !hasCustomFrameImage && frame.id !== "none" ? frame.ringClass : "";

  return (
    <span className="relative inline-flex shrink-0">
      <span
        className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold select-none ${sizeClass} ${
          showImage ? "bg-[#F4F6FB]" : fallbackClassName
        } ${frameRing} ${className}`}
      >
        {showImage ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={cleanSrc}
            alt={name || "Profile picture"}
            referrerPolicy="no-referrer"
            decoding="async"
            onError={() => setFailedSrc(cleanSrc)}
            className="h-full w-full object-cover"
          />
        ) : (
          <span>{getAvatarInitials(name)}</span>
        )}
      </span>
      {hasCustomFrameImage && (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={cleanFrameImg}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[19%] z-10 h-[138%] w-[138%] max-w-none select-none object-contain"
        />
      )}
      {!hasCustomFrameImage && frame.badgeIcon && (
        <span
          className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-white text-[10px] shadow ring-1 ring-black/10 pointer-events-none"
          aria-hidden="true"
        >
          {frame.badgeIcon}
        </span>
      )}
    </span>
  );
}

export function PremiumMemberBadge({
  activePlanCode,
  compact = false,
}: {
  activePlanCode?: string | null;
  compact?: boolean;
}) {
  if (!activePlanCode || activePlanCode === "free") return null;

  const isAi =
    activePlanCode === "ai_conversation" ||
    activePlanCode === "pro_monthly" ||
    activePlanCode === "pro_yearly";
  const isExam = activePlanCode === "exam_prep";

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold shadow-xs ${
        isAi
          ? "bg-gradient-to-r from-[#6D28D9] to-[#EC4899] text-white"
          : isExam
          ? "bg-[#4263EB] text-white"
          : "bg-gradient-to-r from-[#F59E0B] to-[#EC4899] text-white"
      } ${compact ? "text-[9px]" : "text-[10px]"}`}
    >
      <Crown className={compact ? "h-2.5 w-2.5" : "h-3 w-3"} />
      <span>
        {isAi ? "VIP · AI" : isExam ? "EXAM PRO" : "PREMIUM"}
      </span>
    </span>
  );
}
