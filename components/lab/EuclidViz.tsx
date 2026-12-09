"use client";
import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import { Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import { cuts } from "@/lib/math/euclid";
import { OffsetButton } from "@/components/ui/OffsetButton";
import { useIsFull } from "@/lib/motion";

const COLORS = ["var(--peach)", "var(--sage)", "var(--butter)", "var(--blush)", "var(--gold)", "var(--sage-deep)"];
/** Animated Euclid: an a×b rectangle is cut into squares of the short side, repeatedly; the last square side is the GCD. */
export function EuclidViz({ a, b }: { a: number; b: number }) {
  const full = useIsFull(); const W = Math.max(a, b), H = Math.min(a, b);
  const plan = useMemo(() => {
    const out: { x: number; y: number; s: number; step: number }[] = []; let x = 0, y = 0, w = W, h = H; let horizontal = true; const cs = cuts(W, H);
    cs.forEach((c, step) => { for (let i = 0; i < c.count; i++) { out.push({ x, y, s: c.side, step }); if (horizontal) x += c.side; else y += c.side; } if (horizontal) w -= c.count * c.side; else h -= c.count * c.side; horizontal = !horizontal; void w; void h; });
    return { squares: out, steps: cs };
  }, [W, H]);
  const [step, setStep] = useState(plan.steps.length); const [playing, setPlaying] = useState(false); const total = plan.steps.length;
  useEffect(() => { if (!playing) return; if (step >= total) { setPlaying(false); return; } const t = setTimeout(() => setStep((s) => s + 1), full ? 1100 : 500); return () => clearTimeout(t); }, [playing, step, total, full]);
  useEffect(() => { setPlaying(false); setStep(plan.steps.length); }, [plan]);
  const scale = 360 / W; const shown = plan.squares.filter((q) => q.step < step);
  return (
    <div className="space-y-3 rounded-2xl border-2 border-indigo/60 bg-card p-4">
      <h3 className="font-label text-xl">Cutting the rectangle</h3>
      <svg viewBox={`-4 -4 ${W * scale + 8} ${H * scale + 40}`} className="w-full max-w-[460px]" role="img" aria-label={`Rectangle ${W} by ${H} cut into squares`}>
        <rect x={0} y={0} width={W * scale} height={H * scale} fill="none" stroke="var(--ink-indigo)" strokeWidth={2.5} strokeDasharray="6 4" />
        {shown.map((q, i) => <motion.rect key={i} initial={full ? { opacity: 0, scale: 0.8 } : false} animate={{ opacity: 1, scale: 1 }} style={{ transformOrigin: `${(q.x + q.s / 2) * scale}px ${(q.y + q.s / 2) * scale}px` }}
          x={q.x * scale} y={q.y * scale} width={q.s * scale} height={q.s * scale} fill={COLORS[q.step % COLORS.length]} stroke="var(--ink-indigo)" strokeWidth={2.5} />)}
        {step >= total && <text x={W * scale / 2} y={H * scale + 26} textAnchor="middle" className="font-display" fontSize={22} fill="var(--ink)">GCD = {plan.steps[total - 1].side}</text>}
      </svg>
      <p aria-live="polite" className="font-label">{step === 0 ? `Start: a ${W} × ${H} rectangle.` : `Step ${Math.min(step, total)} of ${total}: cut ${plan.steps[Math.min(step, total) - 1].count} square(s) of side ${plan.steps[Math.min(step, total) - 1].side}${plan.steps[Math.min(step, total) - 1].remaining ? `, leaving ${plan.steps[Math.min(step, total) - 1].remaining!.w} × ${plan.steps[Math.min(step, total) - 1].remaining!.h}` : ", nothing left over"}.`}</p>
      <div className="flex gap-2"><OffsetButton variant="secondary" onClick={() => { if (step >= total) setStep(0); setPlaying(!playing); }}>{playing ? <Pause size={18} /> : <Play size={18} />}{playing ? "Pause" : "Play"}</OffsetButton>
        <OffsetButton variant="ghost" onClick={() => { setPlaying(false); setStep(Math.min(total, step + 1)); }} aria-label="Step"><SkipForward size={18} /> Step</OffsetButton>
        <OffsetButton variant="ghost" onClick={() => { setPlaying(false); setStep(0); }} aria-label="Reset"><RotateCcw size={18} /> Reset</OffsetButton></div>
    </div>
  );
}
