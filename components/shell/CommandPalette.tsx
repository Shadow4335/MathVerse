"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import MiniSearch from "minisearch";
import { Search } from "lucide-react";
import { NAV } from "./nav";

type Hit = { id: string; title: string; kind: string; href: string };
export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState<MiniSearch | null>(null);
  const [sel, setSel] = useState(0);
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); } if (e.key === "Escape") setOpen(false); };
    const o = () => setOpen(true);
    addEventListener("keydown", h); addEventListener("mv-open-palette", o); return () => { removeEventListener("keydown", h); removeEventListener("mv-open-palette", o); };
  }, []);
  useEffect(() => {
    if (!open) return; input.current?.focus();
    if (!idx) fetch("/search-index.json").then((r) => r.json()).then((j) => setIdx(MiniSearch.loadJSON(JSON.stringify(j), { fields: ["title", "text"], storeFields: ["title", "kind", "href"] })));
  }, [open, idx]);
  const hits: Hit[] = useMemo(() => {
    if (!q.trim()) return NAV.map((n) => ({ id: n.href, title: n.label, kind: "Go to", href: n.href }));
    return (idx?.search(q, { prefix: true, fuzzy: 0.2, boost: { title: 3 } }).slice(0, 8) as unknown as Hit[]) ?? [];
  }, [q, idx]);
  useEffect(() => setSel(0), [q]);
  const go = (h?: Hit) => { if (!h) return; setOpen(false); setQ(""); router.push(h.href); };
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-ink/20 pt-[12vh]" onMouseDown={() => setOpen(false)} role="dialog" aria-label="Search">
      <div onMouseDown={(e) => e.stopPropagation()} className="w-[min(560px,92vw)]">
        <div className="rounded-[28px_32px_26px_34px] border-[2.5px] border-indigo bg-paper shadow-[6px_6px_0_var(--sage-deep)]">
          <div className="flex w-full flex-col gap-2 p-5">
            <div className="flex items-center gap-2 border-b-[2.5px] border-indigo pb-1">
              <Search size={18} className="text-indigo" />
              <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search chapters, topics, formulas…" className="w-full bg-transparent py-1 text-lg text-ink outline-none"
                onKeyDown={(e) => { if (e.key === "ArrowDown") setSel((s) => Math.min(s + 1, hits.length - 1)); if (e.key === "ArrowUp") setSel((s) => Math.max(s - 1, 0)); if (e.key === "Enter") go(hits[sel]); }} />
            </div>
            <ul className="max-h-[220px] overflow-y-auto">
              {hits.map((h, i) => (
                <li key={h.id}><button onMouseEnter={() => setSel(i)} onClick={() => go(h)} className={"flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-ink " + (i === sel ? "bg-card" : "")}><span>{h.title}</span><span className="font-label text-sm text-indigo">{h.kind}</span></button></li>
              ))}
              {!hits.length && <li className="px-2 py-2 text-ink">{idx ? "Nothing found." : "Loading index…"}</li>}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
export const openPalette = () => dispatchEvent(new Event("mv-open-palette"));
