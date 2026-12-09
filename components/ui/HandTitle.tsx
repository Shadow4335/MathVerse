"use client";
import { motion } from "motion/react";
import { useMemo } from "react";
import { wordContainer, wordPop, useIsFull } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Swap lowercase i for dotted-small-i look: type lowercase 'i' within uppercase text. */
export const dotI = (s: string) => s.toUpperCase().replace(/I/g, "i");

export function HandTitle({ children, as: Tag = "h1", className, animate = true }: { children: string; as?: "h1" | "h2" | "h3"; className?: string; animate?: boolean }) {
  const full = useIsFull();
  const words = useMemo(() => dotI(children).split(" ").map((w, i) => ({ w, rot: ((i * 37) % 5) - 2 })), [children]);
  const M = motion[Tag];
  return (
    <M className={cn("font-display leading-[1.05] text-ink", className)} aria-label={children} variants={wordContainer} initial={animate && full ? "initial" : false} animate="animate">
      {words.map(({ w, rot }, i) => (
        <motion.span key={i} aria-hidden variants={wordPop(rot)} className="inline-block pr-[0.25em]">{w}</motion.span>
      ))}
    </M>
  );
}
