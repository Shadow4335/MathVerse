// Live content counts and verification status (read from content/*.json every time, so reports never go stale).
import fs from "node:fs";
import path from "node:path";

/* eslint-disable @typescript-eslint/no-explicit-any */
const rd = (p: string, d: any = null) => { try { return JSON.parse(fs.readFileSync(path.join(process.cwd(), p), "utf8")); } catch { return d; } };
const ls = (d: string) => { try { return fs.readdirSync(path.join(process.cwd(), d)).filter((f) => f.endsWith(".json")); } catch { return []; } };
const verified = new Set(["auto_verified", "official_key", "blind_agreed"]);

export function contentStats() {
  const syl = rd("content/syllabus.json", { chapters: [] });
  const lessons = ls("content/lessons").map((f) => rd(`content/lessons/${f}`));
  const questions = ls("content/questions").flatMap((f) => rd(`content/questions/${f}`, []));
  const formulas = ls("content/formulas").flatMap((f) => rd(`content/formulas/${f}`, []));
  const reason = new Map<string, string>((rd("content/verify-report.json", { problems: [] }).problems as any[]).map((p) => [p.id, p.detail]));
  const chapters = syl.chapters.map((c: any) => {
    const L = lessons.filter((l: any) => l.chapter === c.number), Q = questions.filter((q: any) => q.chapter === c.number), F = formulas.filter((f: any) => f.chapter === c.number);
    const ex = L.flatMap((l: any) => l.sections.examples); const by = (s: string) => Q.filter((q: any) => q.status === s).length;
    return { number: c.number, title: c.title, lessons: L.length, questions: Q.length, auto_verified: by("auto_verified"), official_key: by("official_key"), blind_agreed: by("blind_agreed"), unverified: Q.length - Q.filter((q: any) => verified.has(q.status)).length, formulas: F.length, formulasVerified: F.filter((f: any) => verified.has(f.status)).length, examples: ex.length, examplesVerified: ex.filter((e: any) => e.verified).length };
  });
  const unverified = questions.filter((q: any) => !verified.has(q.status)).map((q: any) => ({ id: q.id, type: q.type, reason: reason.get(q.id) ?? (q.type === "explain" ? "explain question: cannot be auto-graded" : "no verify result") }));
  return { totals: { lessons: lessons.length, questions: questions.length, formulas: formulas.length, chaptersWithContent: chapters.filter((c: any) => c.lessons).length, chapters: chapters.length }, chapters, unverified };
}
