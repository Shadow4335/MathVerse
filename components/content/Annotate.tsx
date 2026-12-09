"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { annotate } from "rough-notation";
import { useIsFull } from "@/lib/motion";

/** rough-notation draw-in, once, when scrolled into view. Used for key terms, definition boxes, heading underlines. */
export function Annotate({ type, color = "var(--butter)", children, className }: { type: "highlight" | "box" | "underline"; color?: string; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const full = useIsFull();
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const a = annotate(el, { type, color: type === "box" ? "var(--ink-indigo)" : color, multiline: true, animate: full, strokeWidth: 2, padding: 3, iterations: 1 });
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { a.show(); io.disconnect(); } }, { threshold: 0.6 });
    io.observe(el); return () => { io.disconnect(); a.remove(); };
  }, [type, color, full]);
  return <span ref={ref} className={className}>{children}</span>;
}
