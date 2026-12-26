"use client";

import { useEffect, useId, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * BlurFade — adapted from Magic UI (MIT License) + Framer Motion
 */
export function BlurFade({
  children,
  className,
  delay = 0,
  duration = 0.35,
  yOffset = 8,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  yOffset?: number;
}) {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: yOffset, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * NumberTicker — adapted from Magic UI (MIT License)
 */
export function NumberTicker({
  value,
  className,
  suffix = "",
}: {
  value: number;
  className?: string;
  suffix?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(prefersReduced ? value : 0);

  useEffect(() => {
    if (!inView || prefersReduced) {
      setDisplay(value);
      return;
    }

    const start = performance.now();
    const durationMs = 650;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      setDisplay(Math.round(eased * value));
      if (elapsed < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, inView, prefersReduced]);

  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      {display.toLocaleString()}
      {suffix}
    </span>
  );
}

/**
 * BorderBeam — adapted from Magic UI (MIT License)
 */
export function BorderBeam({
  className,
  size = 180,
  duration = 10,
  colorFrom = "#4263EB",
  colorTo = "#EC4899",
}: {
  className?: string;
  size?: number;
  duration?: number;
  colorFrom?: string;
  colorTo?: string;
}) {
  return (
    <div
      aria-hidden="true"
      style={
        {
          "--size": size,
          "--duration": duration,
          "--color-from": colorFrom,
          "--color-to": colorTo,
        } as React.CSSProperties
      }
      className={cn(
        "pointer-events-none absolute inset-0 rounded-[inherit] [border:1.5px_solid_transparent]",
        "![mask-clip:padding-box,border-box] ![mask-composite:intersect] [mask:linear-gradient(transparent,transparent),linear-gradient(white,white)]",
        "after:absolute after:aspect-square after:w-[calc(var(--size)*1px)] after:animate-border-beam after:[background:linear-gradient(to_left,var(--color-from),var(--color-to),transparent)] after:[offset-anchor:90%_50%] after:[offset-path:rect(0_auto_auto_0_round_calc(var(--size)*1px))]",
        className
      )}
    />
  );
}

/**
 * DotPattern — adapted from Magic UI (MIT License)
 */
export function DotPattern({
  width = 20,
  height = 20,
  cx = 1,
  cy = 1,
  cr = 1,
  className,
}: {
  width?: number;
  height?: number;
  cx?: number;
  cy?: number;
  cr?: number;
  className?: string;
}) {
  const id = useId();
  return (
    <svg
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 h-full w-full fill-brand-primary/15",
        className
      )}
    >
      <defs>
        <pattern
          id={id}
          width={width}
          height={height}
          patternUnits="userSpaceOnUse"
          patternContentUnits="userSpaceOnUse"
        >
          <circle cx={cx} cy={cy} r={cr} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" strokeWidth={0} fill={`url(#${id})`} />
    </svg>
  );
}

const BURST_PARTICLES = [
  { x: -64, y: -42, color: "#4263EB", size: 8, delay: 0 },
  { x: 58, y: -48, color: "#20B486", size: 7, delay: 0.03 },
  { x: -38, y: -64, color: "#F4B544", size: 6, delay: 0.05 },
  { x: 34, y: -60, color: "#EC4899", size: 8, delay: 0.02 },
  { x: -72, y: 12, color: "#7257E8", size: 6, delay: 0.06 },
  { x: 74, y: 16, color: "#4263EB", size: 7, delay: 0.04 },
  { x: -46, y: 46, color: "#20B486", size: 6, delay: 0.07 },
  { x: 48, y: 42, color: "#F4B544", size: 7, delay: 0.05 },
];

/**
 * CelebrationBurst — subtle Framer Motion particle burst on correct answers and completion
 */
export function CelebrationBurst({ active, className }: { active: boolean; className?: string }) {
  const prefersReduced = useReducedMotion();
  if (!active || prefersReduced) return null;

  return (
    <div aria-hidden="true" className={cn("pointer-events-none relative h-0 w-0", className)}>
      {BURST_PARTICLES.map((p, idx) => (
        <motion.span
          key={idx}
          initial={{ opacity: 1, x: 0, y: 0, scale: 0.4 }}
          animate={{ opacity: 0, x: p.x, y: p.y, scale: 1.15 }}
          transition={{ duration: 0.65, delay: p.delay, ease: [0.16, 1, 0.3, 1] }}
          style={{
            backgroundColor: p.color,
            width: p.size,
            height: p.size,
          }}
          className="absolute -left-1 -top-1 rounded-full"
        />
      ))}
    </div>
  );
}
