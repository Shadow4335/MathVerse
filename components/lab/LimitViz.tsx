"use client";
import { useEffect, useMemo, useState } from "react";
import { Mafs, Coordinates, Plot, Point, Theme } from "mafs";
import { Pause, Play, RotateCcw } from "lucide-react";
import { compileFn } from "@/lib/math/functions";
import { STEPS, table } from "@/lib/math/limits";
import { OffsetButton } from "@/components/ui/OffsetButton";
import { plain } from "@/lib/math/format";
import { useIsFull } from "@/lib/motion";

/** A dot slides along the curve toward x = c from each side while the values table fills in step. */
export function LimitViz({ expr, c }: { expr: string; c: number }) {
  const f = useMemo(() => compileFn(expr), [expr]); const t = useMemo(() => table(f, c), [f, c]); const full = useIsFull();
  const [i, setI] = useState(0); const [playing, setPlaying] = useState(false);
  useEffect(() => { if (!playing) return; if (i >= STEPS.length) { setPlaying(false); return; } const id = setTimeout(() => setI((n) => n + 1), full ? 900 : 400); return () => clearTimeout(id); }, [playing, i, full]);
  const k = Math.min(i, STEPS.length - 1); const L = t.left[k], R = t.right[k]; const span = 3;
  const ys = [...t.left, ...t.right].map((r) => r.y).filter((y) => Number.isFinite(y) && Math.abs(y) < 50); const yc = ys.length ? (Math.min(...ys) + Math.max(...ys)) / 2 : 0; const yr = Math.max(3, ys.length ? (Math.max(...ys) - Math.min(...ys)) * 0.8 : 3);
  return (
    <div className="space-y-3 rounded-2xl border-2 border-indigo/60 bg-card p-4">
      <h3 className="font-label text-xl">Approaching x = {plain(c)}</h3>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="overflow-hidden rounded-xl border-2 border-indigo/40"><Mafs height={260} viewBox={{ x: [c - span, c + span], y: [yc - yr, yc + yr] }} preserveAspectRatio={false}><Coordinates.Cartesian /><Plot.OfX y={f} color={Theme.blue} />
          {Number.isFinite(L.y) && <Point x={L.x} y={L.y} color={Theme.red} />}{Number.isFinite(R.y) && <Point x={R.x} y={R.y} color={Theme.green} />}</Mafs></div>
        <table className="w-full text-left text-sm"><thead><tr className="font-label"><th>x (left)</th><th>f(x)</th><th>x (right)</th><th>f(x)</th></tr></thead>
          <tbody>{STEPS.map((_, r) => <tr key={r} className="border-b border-indigo/30" style={{ opacity: r <= i ? 1 : 0.15 }}><td>{Number(t.left[r].x.toPrecision(7))}</td><td>{Number.isFinite(t.left[r].y) ? Number(t.left[r].y.toPrecision(7)) : "undefined"}</td><td>{Number(t.right[r].x.toPrecision(7))}</td><td>{Number.isFinite(t.right[r].y) ? Number(t.right[r].y.toPrecision(7)) : "undefined"}</td></tr>)}</tbody></table></div>
      <div className="flex gap-2"><OffsetButton variant="secondary" onClick={() => { if (i >= STEPS.length - 1) setI(0); setPlaying(!playing); }}>{playing ? <Pause size={18} /> : <Play size={18} />}{playing ? "Pause" : "Play"}</OffsetButton><OffsetButton variant="ghost" onClick={() => { setPlaying(false); setI(0); }}><RotateCcw size={18} /> Reset</OffsetButton></div>
    </div>
  );
}
