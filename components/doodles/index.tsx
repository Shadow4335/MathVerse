"use client";
// 8 hero doodles. Each = pastel fill layer (offset, "lands" after the outline draws) + indigo outline layer [data-draw].
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { useDrawOnView, useIsFull } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface DP { className?: string; size?: number; animate?: "draw" | "none" }
const S = { fill: "none", stroke: "var(--ink-indigo)", strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const K = { fill: "none", stroke: "var(--ink)", strokeWidth: 3.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

function Doodle({ children, fills, size = 160, className, animate = "draw", vb = "0 0 120 120" }:
  DP & { children: ReactNode; fills?: ReactNode; vb?: string }) {
  const ref = useDrawOnView<SVGSVGElement>();
  const full = useIsFull();
  const on = animate === "draw" && full;
  return (
    <svg ref={ref} viewBox={vb} width={size} height={size} className={cn("overflow-visible", className)} aria-hidden>
      <motion.g initial={on ? { opacity: 0, x: -5, y: -5 } : false} whileInView={{ opacity: 1, x: 0, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.7, duration: 0.4 }}>{fills}</motion.g>
      <g data-draw style={{ filter: "url(#wobble)" }}>{children}</g>
    </svg>
  );
}

export const Lightbulb = (p: DP) => (
  <Doodle {...p} fills={<><path d="M40 20c-14 8-16 30-6 44 6 8 8 12 8 18h26c0-6 2-10 8-18 10-14 8-36-6-44-10-6-20-6-30 0Z" fill="var(--butter)" transform="translate(-3 3)" /><path d="M42 86h26v12c0 6-6 8-13 8s-13-2-13-8Z" fill="var(--sage)" transform="translate(-3 3)" /></>}>
    <path {...S} d="M40 20c-14 8-16 30-6 44 6 8 8 12 8 18h26c0-6 2-10 8-18 10-14 8-36-6-44-10-6-20-6-30 0Z" />
    <path {...S} d="M42 86h26v12c0 6-6 8-13 8s-13-2-13-8ZM48 60c0-8 4-14 7-14s7 6 7 14M52 70V58M60 70V58" />
    <path {...S} d="M55 4v10M26 12l7 8M84 12l-7 8M12 40l10 3M98 40l-10 3" />
  </Doodle>);
export const Medal = (p: DP) => (
  <Doodle {...p} fills={<><path d="M34 6l22 36h12L90 6" fill="var(--sage)" transform="translate(-3 3)" /><circle cx="62" cy="76" r="28" fill="var(--butter)" transform="translate(-4 4)" /><circle cx="62" cy="76" r="16" fill="var(--gold)" transform="translate(-4 4)" /></>}>
    <path {...S} d="M34 6l22 36M90 6L70 42M44 6h46" />
    <circle {...S} cx="62" cy="76" r="28" /><path {...S} d="M70 62a16 16 0 1 0 8 14" />
  </Doodle>);
export const Calendar = (p: DP) => (
  <Doodle {...p} fills={<><path d="M14 30h86v22H14Z" fill="var(--peach)" transform="translate(-3 3)" /><circle cx="84" cy="88" r="20" fill="var(--sage)" transform="translate(-3 3)" /></>}>
    <path {...S} d="M14 30h86v66H14ZM14 52h86M26 22v14M42 22v14M58 22v14M74 22v14M90 22v14" />
    <path {...S} d="M38 62v26M32 66l6-4" /><circle {...S} cx="84" cy="88" r="20" /><path {...S} d="M74 88l7 7 12-14" />
  </Doodle>);
export const Pencil = (p: DP) => (
  <Doodle {...p} fills={<><path d="M70 14l16 8-40 74-18-8Z" fill="var(--butter)" transform="translate(-3 3)" /><path d="M70 14l16 8 6-10-16-8Z" fill="var(--peach)" transform="translate(-3 3)" /></>}>
    <path {...S} d="M70 14l16 8-40 74-18-8ZM86 22l6-10-16-8-6 10M28 88l-8 22 22-14M60 22l-34 64M72 28L40 90" />
  </Doodle>);
export const Compass = (p: DP) => (
  <Doodle {...p} fills={<><circle cx="60" cy="22" r="14" fill="var(--peach)" transform="translate(-3 3)" /><path d="M54 36L28 108l8 2 28-64Z" fill="var(--sage)" transform="translate(-3 3)" /></>}>
    <circle {...S} cx="60" cy="22" r="12" /><path {...S} d="M60 10V2M54 34L28 108M66 34l26 74M40 76h40M30 100l6 4" />
  </Doodle>);
export const AppleBooks = (p: DP) => (
  <Doodle {...p} fills={<><circle cx="60" cy="34" r="22" fill="var(--peach-soft)" transform="translate(-3 3)" /><path d="M12 62h96v14H12Z" fill="var(--sage)" transform="translate(-3 3)" /><path d="M16 78h90v14H16Z" fill="var(--peach)" transform="translate(-3 3)" /><path d="M10 94h98v14H10Z" fill="var(--butter)" transform="translate(-3 3)" /></>}>
    <path {...S} d="M38 40c0-14 10-20 22-14 12-6 22 0 22 14 0 16-10 24-22 22-12 2-22-6-22-22ZM60 26c0-8 2-12 6-14M62 14c6-8 12-8 14-6" />
    <path {...S} d="M12 62h96v14H12ZM16 76h90v14H16ZM10 90h98v16H10ZM24 66h18M30 82h12" />
  </Doodle>);
export const ScribbleLoop = (p: DP) => (
  <Doodle {...p} vb="0 0 160 100">
    <path {...K} d="M6 80C30 76 40 40 28 36s-10 36 18 40 40-64 28-66-8 66 20 64 34-58 22-58-6 56 22 52 22-20 30-24" />
  </Doodle>);
export const Star = ({ className, size = 48 }: DP) => (
  <svg viewBox="0 0 60 60" width={size} height={size} className={cn("twinkle overflow-visible", className)} aria-hidden>
    <path d="M30 3l5 17 17-7-9 15 14 10-18 1 1 18-10-14-10 14 1-18-18-1 14-10-9-15 17 7Z" fill="#fff" stroke="#111" strokeWidth={2.5} strokeLinejoin="round" style={{ filter: "url(#wobble)" }} />
  </svg>);
/** Starburst scribble (black ink lines), decorative. */
export const Starburst = ({ className, size = 120 }: DP) => (
  <svg viewBox="0 0 120 120" width={size} height={size} className={className} aria-hidden>
    <path {...K} d="M60 60L8 100M60 60L30 8M60 60L72 6M60 60L112 84M60 60L116 52M60 60L96 112M60 60L50 116" />
  </svg>);
export const HERO_DOODLES = { Lightbulb, Medal, Calendar, Pencil, Compass, AppleBooks, ScribbleLoop, Star };
