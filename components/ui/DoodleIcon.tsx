"use client";
import { motion } from "motion/react";
import { Variable, Ruler, CircleDot, Dice5, Boxes, Divide, LineChart, ChevronsLeftRight, TrendingUp, Sigma, Clock, Spline, GitFork, ListOrdered, Move, type LucideIcon } from "lucide-react";
import { BLOBS } from "./blobs";
import { wiggle, useIsFull } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { Fill } from "./OffsetCard";

/** Chapter icons (Lucide has no parabola icon; Spline is the fallback). Index = chapter - 1. */
export const CHAPTER_ICONS: LucideIcon[] = [Variable, Ruler, CircleDot, Dice5, Boxes, Divide, LineChart, ChevronsLeftRight, TrendingUp, Sigma, Clock, Spline, GitFork, ListOrdered, Move];

/** Lucide icon (indigo, 2.25px, wobble) on a small pastel blob offset 4px. */
export function DoodleIcon({ icon, chapter, fill = "peach", size = 56, className }: { icon?: LucideIcon; /** 1-based chapter number: pass this from server components (functions cannot cross the server/client boundary) */ chapter?: number; fill?: Fill; size?: number; className?: string }) {
  const full = useIsFull();
  const Icon = (icon ?? CHAPTER_ICONS[(chapter ?? 1) - 1])!;
  return (
    <motion.span whileHover={full ? wiggle : undefined} className={cn("relative inline-flex shrink-0 items-center justify-center", className)} style={{ width: size, height: size }}>
      <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
        <path d={BLOBS.soft} fill={`var(--${fill})`} transform="translate(14 14)" />
      </svg>
      <Icon size={size * 0.5} strokeWidth={2.25} strokeLinecap="round" className="relative text-indigo" style={{ filter: "url(#wobble)" }} />
    </motion.span>
  );
}
