import MiniSearch from "minisearch";
import fs from "node:fs";
import path from "node:path";
import { getResourceNames } from "@/lib/content/load";

export interface Chunk { id: string; resourceId: string; pages: number[]; text: string; title?: string }
let base: { ms: MiniSearch<Chunk>; byId: Map<string, Chunk> } | null = null;
const opts = { fields: ["text"], storeFields: ["resourceId", "pages", "title"], searchOptions: { prefix: true, fuzzy: 0.15, boost: { text: 1 } } };

function baseIndex() {
  if (base) return base;
  const names = getResourceNames();
  let chunks: Chunk[] = [];
  try { chunks = JSON.parse(fs.readFileSync(path.join(process.cwd(), "resources", "chunks.json"), "utf8")); } catch {}
  chunks = chunks.map((c) => ({ ...c, title: names[c.resourceId] ?? c.resourceId }));
  const ms = new MiniSearch<Chunk>(opts); ms.addAll(chunks);
  return (base = { ms, byId: new Map(chunks.map((c) => [c.id, c])) });
}

export interface Hit { title: string; pages: string; excerpt: string; source: "college" | "upload" }
/** Search college chunks plus chunks the client sent from the student's own uploads. */
export function searchCourse(query: string, uploads: Chunk[] = [], limit = 4): Hit[] {
  const b = baseIndex();
  const hits: Hit[] = b.ms.search(query).slice(0, limit).map((r) => { const c = b.byId.get(r.id)!; return { title: c.title ?? c.resourceId, pages: c.pages.join("–"), excerpt: c.text.replace(/\s+/g, " ").slice(0, 900), source: "college" as const }; });
  if (uploads.length) {
    const u = new MiniSearch<Chunk>(opts); u.addAll(uploads.slice(0, 600));
    const byId = new Map(uploads.map((c) => [c.id, c]));
    for (const r of u.search(query).slice(0, limit)) { const c = byId.get(r.id); if (c) hits.push({ title: c.title ?? c.resourceId, pages: c.pages.join("–"), excerpt: c.text.replace(/\s+/g, " ").slice(0, 900), source: "upload" }); }
  }
  return hits;
}
