import { NextResponse, type NextRequest } from "next/server";
import fs from "node:fs";
import path from "node:path";

export const runtime = "nodejs";
const R = path.join(process.cwd(), "resources");
interface Doc { id: string; name: string; title: string; docType: string; chapters: number[]; topics: string[]; extraTopics: string[]; hasAnswers: boolean; pages: number; driveUrl?: string }

function list(): Doc[] {
  const drive = new Map<string, string>();
  try { for (const l of fs.readFileSync(path.join(R, "manifest.csv"), "utf8").split("\n").slice(1)) { const [id, fid, url] = l.split(","); if (id) drive.set(id, url || `https://drive.google.com/file/d/${fid}/view`); } } catch {}
  const dir = path.join(R, "extracted");
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => {
    const d = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    return { id: d.id, name: d.name, title: d.title ?? d.name, docType: d.docType ?? "other", chapters: d.chapters ?? [], topics: d.topics ?? [], extraTopics: d.extraTopics ?? [], hasAnswers: !!d.hasAnswers, pages: Array.isArray(d.pages) ? d.pages.length : Number(d.pages ?? 0), driveUrl: drive.get(d.id) } as Doc;
  }).sort((a, b) => a.id.localeCompare(b.id));
}

/** GET: ingested college documents. POST {sample}: word-overlap of a text sample against the ingested chunks (for upload dedupe). */
export async function GET() { return NextResponse.json({ docs: list() }); }

const sh = (t: string, n = 4) => { const w = t.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter(Boolean); const s = new Set<string>(); for (let i = 0; i + n <= w.length; i++) s.add(w.slice(i, i + n).join(" ")); return s; };
export async function POST(req: NextRequest) {
  const { sample } = (await req.json().catch(() => ({}))) as { sample?: string };
  if (!sample) return NextResponse.json({ error: "No sample" }, { status: 400 });
  let chunks: { resourceId: string; text: string }[] = [];
  try { chunks = JSON.parse(fs.readFileSync(path.join(R, "chunks.json"), "utf8")); } catch {}
  const mine = sh(sample.slice(0, 30000)); if (!mine.size) return NextResponse.json({ overlap: 0 });
  const by = new Map<string, Set<string>>();
  for (const c of chunks) { const s = by.get(c.resourceId) ?? new Set<string>(); for (const x of sh(c.text)) s.add(x); by.set(c.resourceId, s); }
  let best = { id: "", frac: 0 };
  for (const [id, s] of by) { let hit = 0; for (const x of mine) if (s.has(x)) hit++; const frac = hit / mine.size; if (frac > best.frac) best = { id, frac }; }
  return NextResponse.json({ overlap: best.frac, resourceId: best.id });
}
