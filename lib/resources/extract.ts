"use client";
// Client-side document handling: hashing, pdf.js text, chunking, overlap dedupe.

export async function sha256(buf: ArrayBuffer) {
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", buf))).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function pdfPages(file: Blob): Promise<string[]> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const out: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const tc = await (await doc.getPage(i)).getTextContent();
    out.push(tc.items.map((it) => ("str" in it ? it.str : "")).join(" ").replace(/\s+/g, " ").trim());
  }
  return out;
}

export interface RawChunk { pages: number[]; text: string }
/** ~1400-char chunks that remember which pages they came from (so the tutor can cite [title, p. N]). */
export function chunkPages(pages: string[], max = 1400): RawChunk[] {
  const out: RawChunk[] = []; let cur = ""; let pg: number[] = [];
  pages.forEach((t, i) => {
    for (const piece of t.match(new RegExp(`[\\s\\S]{1,${max}}`, "g")) ?? []) {
      if (cur && cur.length + piece.length > max) { out.push({ pages: pg, text: cur }); cur = ""; pg = []; }
      cur += (cur ? " " : "") + piece; if (!pg.includes(i + 1)) pg.push(i + 1);
    }
  });
  if (cur.trim()) out.push({ pages: pg, text: cur });
  return out.filter((c) => c.text.trim().length > 30);
}

/** Word 4-gram shingles for overlap checks. */
export function shingles(text: string, n = 4): Set<string> {
  const w = text.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter(Boolean); const s = new Set<string>();
  for (let i = 0; i + n <= w.length; i++) s.add(w.slice(i, i + n).join(" "));
  return s;
}
/** Share of the new document's shingles already present in the known set (0..1). */
export function overlap(a: Set<string>, known: Set<string>): number {
  if (!a.size) return 0; let hit = 0; for (const x of a) if (known.has(x)) hit++; return hit / a.size;
}

export function fileToDataUrl(f: Blob): Promise<string> {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(f); });
}

/** Parse a bullet list reply into suggestion strings. */
export const parseBullets = (t: string) => t.split("\n").filter((l) => /^\s*(?:[-*•]|\d+[.)])\s+/.test(l)).map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").trim()).filter((l) => l.length > 6).slice(0, 10);
