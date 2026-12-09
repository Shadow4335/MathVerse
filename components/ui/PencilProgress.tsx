"use client";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { useIsFull } from "@/lib/motion";

/** Yellow pencil whose tip travels along the track; graphite line behind it grows to `value` (0-1). `shrink` = exam timer (sharpened down). */
export function PencilProgress({ value, className, tone = "butter", label }: { value: number; className?: string; tone?: "butter" | "gold"; label?: string }) {
  const v = Math.min(1, Math.max(0, value)); const full = useIsFull();
  const t = full ? { type: "spring" as const, stiffness: 120, damping: 20 } : { duration: 0 };
  return (
    <div role="progressbar" aria-valuenow={Math.round(v * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={label} className={cn("relative h-7 w-full", className)}>
      <div className="absolute left-0 right-3 top-1/2 h-[3px] -translate-y-1/2 rounded bg-grid" />
      <motion.div className="absolute left-0 top-1/2 h-[4px] -translate-y-1/2 rounded bg-ink/70" initial={false} animate={{ width: `calc(${v * 100}% - ${v * 12}px)` }} transition={t} />
      <motion.svg viewBox="0 0 40 16" className="absolute top-0 h-7 w-[70px]" initial={false} animate={{ left: `calc(${v * 100}% - ${v * 70}px + ${v * 0}px)` }} transition={t} aria-hidden>
        <path d="M2 8l6-5h24v10H8Z" fill={`var(--${tone})`} stroke="var(--ink-indigo)" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M32 3h5v10h-5Z" fill="var(--peach)" stroke="var(--ink-indigo)" strokeWidth="1.6" /><path d="M2 8l3-2.4v4.8Z" fill="var(--ink-indigo)" />
      </motion.svg>
    </div>
  );
}
