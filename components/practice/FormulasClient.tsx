"use client";
import { useMemo, useState } from "react";
import MiniSearch from "minisearch";
import { Bookmark, Copy, Layers, Printer } from "lucide-react";
import katex from "katex";
import type { Formula } from "@/lib/content/schema";
import { FormulaCard } from "@/components/content/FormulaCard";
import { Md } from "@/components/content/Md";
import { OffsetButton } from "@/components/ui/OffsetButton";
import { OffsetCard, chapterFill } from "@/components/ui/OffsetCard";
import { HandTitle } from "@/components/ui/HandTitle";
import { useBookmarks, toggleBookmark } from "@/lib/store/hooks";

export function FormulasClient({ formulas, chapters }: { formulas: Formula[]; chapters: { number: number; title: string }[] }) {
  const [q, setQ] = useState(""); const [ch, setCh] = useState("all"); const [cards, setCards] = useState(false); const [i, setI] = useState(0); const [flip, setFlip] = useState(false); const [copied, setCopied] = useState("");
  const bms = useBookmarks(); const marked = new Set(bms.filter((b) => b.kind === "formula").map((b) => b.refId));
  const idx = useMemo(() => { const m = new MiniSearch<Formula>({ fields: ["name", "explanation", "whenToUse"], storeFields: ["id"] }); m.addAll(formulas); return m; }, [formulas]);
  const list = useMemo(() => {
    const ids = q.trim() ? new Set(idx.search(q, { prefix: true, fuzzy: 0.2 }).map((r) => r.id)) : null;
    return formulas.filter((f) => (ch === "all" || f.chapter === Number(ch)) && (!ids || ids.has(f.id)));
  }, [formulas, q, ch, idx]);
  const copy = async (f: Formula) => { await navigator.clipboard.writeText(f.latex); setCopied(f.id); setTimeout(() => setCopied(""), 1500); };
  const card = list[i % Math.max(list.length, 1)];
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden"><HandTitle className="text-5xl">Formulas</HandTitle>
        <div className="flex gap-2"><OffsetButton variant={cards ? "primary" : "secondary"} onClick={() => { setCards(!cards); setFlip(false); setI(0); }}><Layers size={18} /> Flashcards</OffsetButton><OffsetButton variant="ghost" onClick={() => window.print()}><Printer size={18} /> Print</OffsetButton></div></div>
      <div className="flex flex-wrap gap-4 print:hidden">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search formulas…" aria-label="Search formulas" className="paper-lines min-w-64 py-1 text-lg" />
        <select value={ch} onChange={(e) => setCh(e.target.value)} aria-label="Chapter" className="rounded-lg border-2 border-indigo bg-card px-2 py-1"><option value="all">All chapters</option>{chapters.filter((c) => formulas.some((f) => f.chapter === c.number)).map((c) => <option key={c.number} value={c.number}>{c.number}. {c.title}</option>)}</select>
        <span className="self-center text-ink">{list.length} formula(s). Printing prints the current filter: pick a chapter for a per-chapter sheet, or “All” for the full sheet.</span></div>
      {cards ? (card ? (
        <div className="mx-auto max-w-xl space-y-4 print:hidden"><button onClick={() => setFlip(!flip)} className="block w-full text-left" aria-label="Flip card">
          <OffsetCard fill={chapterFill(card.chapter)} className="min-h-56 space-y-3"><h2 className="font-label text-2xl">{card.name}</h2>
            {flip ? <div className="space-y-2"><div className="overflow-x-auto text-xl" dangerouslySetInnerHTML={{ __html: katex.renderToString(card.latex, { displayMode: true, throwOnError: false }) }} /><Md>{card.whenToUse}</Md></div> : <p className="font-label text-ink">Tap to reveal the formula</p>}</OffsetCard></button>
          <div className="flex items-center justify-between"><OffsetButton variant="ghost" onClick={() => { setFlip(false); setI((i + list.length - 1) % list.length); }}>Previous</OffsetButton><span className="font-label">{(i % list.length) + 1} / {list.length}</span><OffsetButton variant="ghost" onClick={() => { setFlip(false); setI(i + 1); }}>Next</OffsetButton></div></div>) : <p>No formulas match.</p>)
      : <div className="space-y-10">{chapters.map((c) => { const fs = list.filter((f) => f.chapter === c.number); return fs.length ? (
        <section key={c.number} className="space-y-4 [break-before:page] first:[break-before:auto]"><h2 className="font-display text-3xl">{String(c.number).padStart(2, "0")} {c.title}</h2>
          <div className="grid gap-6 lg:grid-cols-2 print:grid-cols-1">{fs.map((f) => (
            <div key={f.id} className="min-w-0 space-y-1 overflow-x-auto [break-inside:avoid]"><div className="flex justify-end gap-3 print:hidden">
              <button onClick={() => copy(f)} className="font-label flex items-center gap-1 text-indigo"><Copy size={16} />{copied === f.id ? "Copied" : "Copy LaTeX"}</button>
              <button onClick={() => toggleBookmark("formula", f.id)} aria-pressed={marked.has(f.id)} className="font-label flex items-center gap-1 text-indigo"><Bookmark size={16} fill={marked.has(f.id) ? "var(--butter)" : "none"} />{marked.has(f.id) ? "Bookmarked" : "Bookmark"}</button></div>
              <FormulaCard f={f} /></div>))}</div></section>) : null; })}</div>}
    </div>
  );
}
