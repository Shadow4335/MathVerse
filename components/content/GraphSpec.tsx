"use client";
import { Mafs, Coordinates, Plot, Point, Circle, Line, Theme } from "mafs";
import "mafs/core.css";
import "mafs/font.css";
import { compile } from "mathjs";
import type { z } from "zod";
import type { GraphSchema } from "@/lib/content/schema";
type G = z.infer<typeof GraphSchema>;

/** Renders a Graph spec (CONTENT_SPEC §2) with Mafs; expressions are parsed by mathjs in x. */
export function GraphSpec({ graph }: { graph: G }) {
  const [x0, x1, y0, y1] = graph.view;
  const fns = (graph.functions ?? []).map((f) => { try { const c = compile(f.expr); return { ...f, fn: (x: number) => Number(c.evaluate({ x })) }; } catch { return null; } }).filter(Boolean) as { expr: string; label: string; fn: (x: number) => number }[];
  const colors = [Theme.blue, Theme.indigo, Theme.green, Theme.violet];
  return (
    <figure className="my-4">
      <div className="overflow-hidden rounded-2xl border-[2.5px] border-indigo bg-card">
        <Mafs height={320} viewBox={{ x: [x0, x1], y: [y0, y1] }} preserveAspectRatio={false}>
          <Coordinates.Cartesian />
          {fns.map((f, i) => f.label.startsWith("ghost:") ? <Plot.OfX key={f.expr + i} y={f.fn} color="var(--ghost)" style="dashed" weight={2} /> : <Plot.OfX key={f.expr + i} y={f.fn} color={colors[i % 4]} />)}
          {(graph.lines ?? []).map((l, i) => l.b !== 0
            ? <Line.ThroughPoints key={i} point1={[0, l.c / l.b]} point2={[1, (l.c - l.a) / l.b]} color={Theme.orange} />
            : <Line.ThroughPoints key={i} point1={[l.c / l.a, 0]} point2={[l.c / l.a, 1]} color={Theme.orange} />)}
          {(graph.circles ?? []).map((c, i) => <Circle key={i} center={[c.h, c.k]} radius={c.r} color={Theme.green} fillOpacity={0.08} />)}
          {(graph.segments ?? []).map((s, i) => <Line.Segment key={i} point1={s[0]} point2={s[1]} color={Theme.violet} />)}
          {(graph.points ?? []).map((p, i) => <Point key={i} x={p.x} y={p.y} color={Theme.pink} />)}
        </Mafs>
      </div>
      <figcaption className="mt-1 font-label text-ink">{graph.title}{fns.length > 0 && !fns.some((f) => f.label.startsWith("ghost:")) && <span className="ml-2 text-sm">{fns.map((f) => f.label.replace(/^ghost:/, "(parent, grey) ")).join(" · ")}</span>}</figcaption>
    </figure>
  );
}
