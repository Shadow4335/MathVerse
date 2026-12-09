"use client";
import { useEffect } from "react";
import { motion } from "motion/react";
import { Mafs, useMovablePoint, Coordinates, Line, Theme } from "mafs";
import { GraphSpec } from "@/components/content/GraphSpec";
import { useIsFull } from "@/lib/motion";
import type { GraphT } from "./types";

function Draggable({ pts, onMove }: { pts: { x: number; y: number; kx: string; ky: string }[]; onMove: (k: string, v: number) => void }) {
  const snap = (v: number) => Math.round(v * 2) / 2;
  const a = useMovablePoint([pts[0].x, pts[0].y], { constrain: ([x, y]) => [snap(x), snap(y)], color: Theme.pink });
  const b = useMovablePoint([pts[1]?.x ?? 0, pts[1]?.y ?? 0], { constrain: ([x, y]) => [snap(x), snap(y)], color: Theme.pink });
  useEffect(() => { onMove(pts[0].kx, a.x); onMove(pts[0].ky, a.y); if (pts[1]) { onMove(pts[1].kx, b.x); onMove(pts[1].ky, b.y); } // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a.x, a.y, b.x, b.y]);
  return <>{a.element}{pts[1] && b.element}</>;
}

/** Graph with a left-to-right "pen" reveal whenever the curve changes (Full motion only). */
export function LabGraph({ graph, draggable, values, onMove, rev }: { graph: GraphT; draggable?: { x: string; y: string }[]; values: Record<string, string>; onMove: (k: string, v: number) => void; rev: number }) {
  const full = useIsFull(); const sig = JSON.stringify(graph.functions);
  if (draggable?.length) {
    const [x0, x1, y0, y1] = graph.view;
    const pts = draggable.map((d) => ({ x: Number(values[d.x]), y: Number(values[d.y]), kx: d.x, ky: d.y }));
    return (
      <div className="lab-drag overflow-hidden rounded-2xl border-[2.5px] border-indigo bg-card">
        <Mafs key={rev} height={340} viewBox={{ x: [x0, x1], y: [y0, y1] }} preserveAspectRatio={false}><Coordinates.Cartesian />
          {(graph.lines ?? []).map((l, i) => l.b !== 0 ? <Line.ThroughPoints key={i} point1={[0, l.c / l.b]} point2={[1, (l.c - l.a) / l.b]} color={i ? Theme.orange : Theme.blue} /> : <Line.ThroughPoints key={i} point1={[l.c / l.a, 0]} point2={[l.c / l.a, 1]} color={Theme.orange} />)}
          <Draggable pts={pts} onMove={onMove} /></Mafs>
        <p className="px-3 pb-2 font-label text-sm">Drag the pink points (they snap to 0.5) or type exact values above.</p>
      </div>
    );
  }
  return (
    <motion.div key={sig} initial={full ? { clipPath: "inset(0 100% 0 0)" } : false} animate={{ clipPath: "inset(0 0% 0 0)" }} transition={{ duration: 0.4, ease: "easeOut" }}>
      <GraphSpec graph={graph} />
    </motion.div>
  );
}
