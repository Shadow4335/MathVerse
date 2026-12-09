// Ingest: download -> dedupe -> pdftotext per page -> classify (1 AI call/doc) -> chunks -> report.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
try { process.loadEnvFile(".env.local"); } catch { /* CI: keys come from the environment */ }
process.env.PATH += ":" + process.env.HOME + "/Library/Python/3.14/bin";
const { aiGenerate, parseJson } = await import("../lib/ai/provider.ts");

const RAW = "resources/raw", EXT = "resources/extracted";
fs.mkdirSync(RAW, { recursive: true }); fs.mkdirSync(EXT, { recursive: true });
const syllabus = JSON.parse(fs.readFileSync("content/syllabus.json", "utf8"));
const rows = fs.readFileSync("resources/manifest.csv", "utf8").trim().split("\n").slice(1).map((l) => {
  const [id, fid, url, title] = l.split(","); return { id, fid, url, title };
});
const failures: { id: string; reason: string }[] = [];
const sha = (f: string) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const findFile = (id: string) => fs.readdirSync(RAW).find((f) => f.startsWith(id + "__"));

// 1. download (skip if present)
for (const r of rows) {
  if (findFile(r.id)) continue;
  const tmp = fs.mkdtempSync("/tmp/mvdl-");
  const p = spawnSync("gdown", [r.url || `https://drive.google.com/uc?id=${r.fid}`, "-O", tmp + "/"], { encoding: "utf8", timeout: 180_000 });
  const got = fs.readdirSync(tmp)[0];
  if (p.status !== 0 || !got) { failures.push({ id: r.id, reason: ((p.stderr || "").trim().split("\n").pop() || "download failed").slice(0, 200) }); continue; }
  fs.renameSync(path.join(tmp, got), path.join(RAW, `${r.id}__${got.replace(/[^\w.\- ]/g, "_")}`));
  console.log("downloaded", r.id, got);
}
// user-supplied files in raw (not prefixed with an R-id manifest name)
const files = fs.readdirSync(RAW).filter((f) => !f.startsWith(".") && fs.statSync(path.join(RAW, f)).isFile());
const docs = files.map((f) => {
  const m = f.match(/^(R\d+)__(.*)$/);
  return { id: m ? m[1] : "U" + sha(path.join(RAW, f)).slice(0, 6), name: m ? m[2] : f, file: path.join(RAW, f) };
});

// 2. dedupe
const seen = new Map<string, string>(); const dups: { id: string; of: string }[] = [];
const unique = docs.filter((d) => { const h = sha(d.file); if (seen.has(h)) { dups.push({ id: d.id, of: seen.get(h)! }); return false; } seen.set(h, d.id); return true; });

// 3. text per page
type Pg = { page: number; text: string; needs_ocr: boolean };
function pages(file: string): Pg[] | null {
  if (!/\.pdf$/i.test(file)) return null;
  const p = spawnSync("pdftotext", ["-layout", file, "-"], { encoding: "utf8", maxBuffer: 1 << 28 });
  if (p.status !== 0) return null;
  const parts = p.stdout.split("\f"); if (parts.length > 1 && !parts[parts.length - 1].trim()) parts.pop();
  return parts.map((t, i) => ({ page: i + 1, text: t.trim(), needs_ocr: t.trim().length < 50 }));
}

const PROMPT = (name: string, body: string) => `You classify study material for a first-year BTech maths course. Syllabus chapters: ${syllabus.chapters.map((c: any) => `${c.number} ${c.title}`).join("; ")}.
Document "${name}" text, with page markers:
${body}

Return ONLY JSON: {"title": string, "docType": "notes"|"slides"|"problem_set"|"assignment"|"solutions"|"textbook"|"formula_sheet"|"other", "chapters": number[], "topics": string[] (syllabus-style topic names covered), "extraTopics": string[] (examinable topics present but NOT in the syllabus), "hasAnswers": boolean, "officialQuestions": [{"page": number, "label": string}]}. Never guess; use [] when unsure.`;

const results: any[] = []; const chunks: any[] = [];
async function proc(d: (typeof unique)[number]) {
  const pg = pages(d.file);
  if (!pg) { failures.push({ id: d.id, reason: "not a readable PDF (needs manual/OCR)" }); results.push({ id: d.id, name: d.name, status: "unsupported" }); return; }
  const ocr = pg.filter((p) => p.needs_ocr).map((p) => p.page);
  // Groq free tier is ~8k tokens/min: send short per-page excerpts (<= ~14k chars), not full text.
  const per = Math.max(120, Math.min(500, Math.floor(14_000 / pg.length)));
  const body = pg.map((p) => `\n[[page ${p.page}]]\n${p.text.replace(/\s+/g, " ").slice(0, per)}`).join("").slice(0, 14_000);
  const prev = `${EXT}/${d.id}.json`;
  const cached = fs.existsSync(prev) ? JSON.parse(fs.readFileSync(prev, "utf8")) : null;
  const out: any = cached && (cached.status === "classified" || cached.status === "needs_ocr") ? cached : { id: d.id, name: d.name, pages: pg.length, needs_ocr: ocr, sha256: sha(d.file) };
  if (out.status) { /* already classified: reuse */ }
  else if (ocr.length === pg.length) { out.status = "needs_ocr"; }
  else try {
    let r: Awaited<ReturnType<typeof aiGenerate>> | undefined;
    for (let a = 0; a < 3 && !r; a++) { try { r = await aiGenerate({ prompt: PROMPT(d.name, body), timeoutMs: 75_000 }); } catch (e) { if (a === 2) throw e; await new Promise((z) => setTimeout(z, 45_000)); } }
    if (!r) throw new Error("no result");
    await new Promise((z) => setTimeout(z, 38_000)); // pace to ~8k tokens/min
    Object.assign(out, parseJson(r.text), { status: "classified", provider: r.provider });
  } catch (e) { out.status = "classify_failed"; failures.push({ id: d.id, reason: "classify: " + String((e as Error).message).slice(0, 160) }); }
  fs.writeFileSync(`${EXT}/${d.id}.json`, JSON.stringify(out, null, 1)); results.push(out);
  console.log("done", d.id, out.status);
  // chunks: ~1500 chars, within a page-range
  let buf = "", from = 0, to = 0;
  const flush = () => { if (buf.trim()) chunks.push({ id: `${d.id}-${chunks.length}`, resourceId: d.id, pages: [from, to], text: buf.trim() }); buf = ""; };
  for (const p of pg) { if (p.needs_ocr) continue; if (!buf) from = p.page; for (const para of p.text.split(/\n\s*\n/)) { if (buf.length + para.length > 1500) { flush(); from = p.page; } buf += para + "\n\n"; to = p.page; } }
  flush();
}
const queue = [...unique]; await Promise.all(Array.from({ length: 1 }, async () => { for (let d; (d = queue.shift()); ) await proc(d); }));
results.sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
fs.writeFileSync("resources/chunks.json", JSON.stringify(chunks));

// 4. report
const covered = new Set<number>(); results.forEach((r) => (r.chapters ?? []).forEach((c: number) => covered.add(c)));
const topicText = results.flatMap((r) => r.topics ?? []).join(" | ").toLowerCase();
const gaps: string[] = [];
for (const c of syllabus.chapters) for (const t of c.topics) {
  const words = t.title.toLowerCase().split(/\W+/).filter((w: string) => w.length > 3);
  if (!(topicText.includes(t.title.toLowerCase()) || (words.length && words.every((w: string) => topicText.includes(w))))) gaps.push(`${String(c.number).padStart(2, "0")} ${c.title}: ${t.title}`);
}
const noCh = syllabus.chapters.filter((c: any) => !covered.has(c.number)).map((c: any) => `${c.number} ${c.title}`);
const extras = [...new Set(results.flatMap((r) => r.extraTopics ?? []))];
const md = `# Resource report\n\nGenerated by scripts/ingest.mts. Coverage is heuristic (AI classification vs syllabus topic names); treat gaps as "check", not proof.\n\n- Downloaded/available: ${unique.length} unique of ${docs.length} files (${rows.length} in manifest)\n- Failed: ${failures.length}\n- Duplicates: ${dups.length}\n- Pages needing OCR: ${results.reduce((a, r) => a + (r.needs_ocr?.length ?? 0), 0)}\n\n## Documents\n| id | file | type | pages | chapters | official Qs | answers | status |\n|---|---|---|---|---|---|---|---|\n${results.map((r) => `| ${r.id} | ${r.title ?? r.name} | ${r.docType ?? "-"} | ${r.pages ?? "-"} | ${(r.chapters ?? []).join(", ") || "-"} | ${r.officialQuestions?.length ?? 0} | ${r.hasAnswers ?? "-"} | ${r.status}${r.needs_ocr?.length ? ` (OCR pages: ${r.needs_ocr.length})` : ""} |`).join("\n")}\n\n## Failures\n${failures.map((f) => `- ${f.id}: ${f.reason}`).join("\n") || "none"}\n\n## Duplicates\n${dups.map((d) => `- ${d.id} duplicates ${d.of}`).join("\n") || "none"}\n\n## Chapters with no document\n${noCh.map((c: string) => `- ${c}`).join("\n") || "none"}\n\n## Syllabus topics with no apparent coverage (${gaps.length})\n${gaps.map((g) => `- ${g}`).join("\n") || "none"}\n\n## Proposed extra examinable topics (NOT added to syllabus)\n${extras.map((e) => `- ${e}`).join("\n") || "none"}\n`;
fs.writeFileSync("docs/RESOURCE_REPORT.md", md);
console.log(`ingest: ${unique.length} docs, ${failures.length} failed, ${dups.length} dup, ${chunks.length} chunks, ${gaps.length} topic gaps`);
