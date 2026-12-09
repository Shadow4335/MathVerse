"use client";
import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import { Link2 } from "lucide-react";
import katex from "katex";
import type { Block } from "./types";
import { toolById } from "./tools";
import { makeCtx } from "./ctx";
import { LabGraph } from "./LabGraph";
import { EuclidViz } from "./EuclidViz";
import { LimitViz } from "./LimitViz";
import { Md } from "@/components/content/Md";
import { OffsetCard } from "@/components/ui/OffsetCard";
import { OffsetButton } from "@/components/ui/OffsetButton";
import { HandTitle } from "@/components/ui/HandTitle";
import { stepWrite, useIsFull } from "@/lib/motion";

const T = (s: string) => ({ __html: katex.renderToString(s, { throwOnError: false, displayMode: false }) });

/** ONE config-driven shell: inputs (validated) -> compute -> blocks (steps / table / graph / visual) -> "How this works" -> URL state. */
export function LabTool({ toolId }: { toolId: string }) {
  const tool = toolById(toolId)!;
  const defaults = useMemo(() => Object.fromEntries(tool.fields.map((f) => [f.key, f.def])), [tool]);
  const [values, setValues] = useState<Record<string, string>>(defaults); const [rev, setRev] = useState(0); const [copied, setCopied] = useState(false); const full = useIsFull();
  useEffect(() => { const sp = new URLSearchParams(location.search); const v = { ...defaults }; let any = false; for (const f of tool.fields) { const x = sp.get(f.key); if (x !== null) { v[f.key] = x; any = true; } } if (any) { setValues(v); setRev((r) => r + 1); } }, [tool, defaults]);
  useEffect(() => { const sp = new URLSearchParams(); for (const f of tool.fields) if (values[f.key] !== f.def) sp.set(f.key, values[f.key]); history.replaceState(null, "", sp.size ? `?${sp}` : location.pathname); }, [values, tool]);
  const set = (k: string, v: string) => { setValues((p) => (p[k] === v ? p : { ...p, [k]: v })); };
  const fromDrag = (k: string, n: number) => set(k, String(n));
  const out = useMemo(() => { try { return { ok: tool.compute(makeCtx(tool.fields, values)) }; } catch (e) { return { err: (e as Error).message }; } }, [tool, values]);
  const share = async () => { await navigator.clipboard.writeText(location.href); setCopied(true); setTimeout(() => setCopied(false), 1500); };

  const render = (b: Block, i: number) => {
    switch (b.k) {
      case "md": return <section key={i} className="space-y-1">{b.title && <h2 className="font-label text-2xl">{b.title}</h2>}<Md>{b.md}</Md></section>;
      case "steps": return <section key={i} className="space-y-2">{b.title && <h2 className="font-label text-2xl">{b.title}</h2>}<table className="w-full text-left"><tbody>{b.steps.map((s, k) => (
        <motion.tr key={k} variants={stepWrite} initial={full ? "initial" : false} animate="animate" transition={{ delay: k * 0.08 }} className="border-b-2 border-indigo/25 align-top"><td className="w-10 py-2 font-label text-indigo">{k + 1}</td><td className="py-2" dangerouslySetInnerHTML={T(s.tex)} /><td className="py-2 pl-4 text-sm text-ink">{s.note}</td></motion.tr>))}</tbody></table></section>;
      case "table": return <section key={i} className="space-y-2 overflow-x-auto">{b.title && <h2 className="font-label text-2xl">{b.title}</h2>}<table className="w-full text-left"><thead><tr className="border-b-2 border-indigo font-label">{b.headers.map((h) => <th key={h} className="px-2 py-1">{h}</th>)}</tr></thead><tbody>{b.rows.map((r, k) => <tr key={k} className="border-b border-indigo/30">{r.map((c, j) => <td key={j} className="px-2 py-1 font-mono text-sm"><Md inline>{String(c)}</Md></td>)}</tr>)}</tbody></table></section>;
      case "list": return <section key={i} className="space-y-2"><h2 className="font-label text-2xl">{b.title}</h2>{b.note && <p className="text-sm text-ink">{b.note}</p>}<div className="flex max-h-48 flex-wrap gap-2 overflow-y-auto">{b.items.map((x, k) => <code key={k} className="rounded border border-indigo/40 bg-card px-1.5">{x}</code>)}</div></section>;
      case "graph": return <LabGraph key={i} graph={b.graph} draggable={b.draggable} values={values} onMove={fromDrag} rev={rev} />;
      case "euclid": return <EuclidViz key={i + `${b.a}-${b.b}`} a={b.a} b={b.b} />;
      case "limit": return <LimitViz key={i + b.expr + b.c} expr={b.expr} c={b.c} />;
    }
  };
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><HandTitle className="text-4xl sm:text-5xl">{tool.title}</HandTitle><OffsetButton variant="ghost" onClick={share}><Link2 size={18} />{copied ? "Link copied" : "Copy link"}</OffsetButton></div>
      <p className="text-ink">{tool.blurb}</p>
      <OffsetCard fill="sage" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{tool.fields.map((f) => (
        <label key={f.key} className="flex flex-col font-label text-sm">{f.label}
          {f.kind === "select" ? <select value={values[f.key]} onChange={(e) => { set(f.key, e.target.value); setRev((r) => r + 1); }} className="rounded-lg border-2 border-indigo bg-card px-2 py-1 font-sans text-base">{f.options!.map((o) => <option key={o.v} value={o.v}>{o.label}</option>)}</select>
            : f.kind === "range" ? <span className="flex items-center gap-2"><input type="range" min={f.min} max={f.max} step={f.step ?? 0.1} value={values[f.key]} onChange={(e) => set(f.key, e.target.value)} className="w-full accent-[var(--ink-indigo)]" /><span className="w-12 text-right font-mono">{values[f.key]}</span></span>
            : <input value={values[f.key]} onChange={(e) => { set(f.key, e.target.value); setRev((r) => r + 1); }} inputMode={f.kind === "text" ? "text" : "decimal"} className="paper-lines py-1 font-sans text-lg text-ink" aria-label={f.label} />}
          {f.hint && <span className="mt-0.5 font-sans text-xs text-ink/70">{f.hint}</span>}</label>))}</OffsetCard>
      {"err" in out ? <p role="alert" className="rounded-xl border-2 border-indigo bg-blush p-3 text-ink">{out.err}</p> : <div className="space-y-8">{out.ok!.blocks.map(render)}</div>}
      <details className="rounded-xl border-2 border-indigo/50 bg-card p-3"><summary className="cursor-pointer font-label text-lg text-indigo">How this works</summary><Md className="mt-2">{tool.how}</Md></details>
    </div>
  );
}
