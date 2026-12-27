"use client";

import { useState } from "react";

interface UserAvatarProps {
  name: string;
  src?: string | null;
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
  sizeClass = "h-10 w-10 text-xs",
  className = "",
  fallbackClassName = "bg-[#E6E3FB] text-[#5B4BD6]",
}: UserAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const cleanSrc = typeof src === "string" ? src.trim() : "";
  const showImage = Boolean(cleanSrc && failedSrc !== cleanSrc);

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold select-none ${sizeClass} ${
        showImage ? "bg-[#F4F6FB]" : fallbackClassName
      } ${className}`}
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
  );
}
