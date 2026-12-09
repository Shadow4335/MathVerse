"use client";
import { animate, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useIsFull } from "@/lib/motion";
/** Counts 0 -> value in 600ms on first view (instant when motion is Reduced/Off). */
export function CountUp({ value, suffix = "", decimals = 0 }: { value: number; suffix?: string; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null); const inView = useInView(ref, { once: true }); const full = useIsFull(); const [n, setN] = useState(0);
  useEffect(() => { if (!inView) return; if (!full) { setN(value); return; } const c = animate(0, value, { duration: 0.6, onUpdate: setN }); return () => c.stop(); }, [inView, value, full]);
  return <span ref={ref}>{(inView ? n : 0).toFixed(decimals)}{suffix}</span>;
}
