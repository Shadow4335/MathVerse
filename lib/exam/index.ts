// Pure exam logic: eligibility, building, scoring.
import type { Question } from "@/lib/content/schema";
import { grade } from "@/lib/grading";

const VERIFIED = new Set(["auto_verified", "official_key", "blind_agreed"]);
/** Only verified, auto-gradable questions may appear in tests. */
export const eligible = (q: Question) => VERIFIED.has(q.status) && q.type !== "explain" && grade({ type: q.type, canonical: q.answer.canonical }, "x") !== null;

export type ExamMode = "chapter" | "topic" | "mixed" | "full" | "weak" | "official";
export interface ExamConfig { mode: ExamMode; chapters: number[]; topics: string[]; count: number; mix: { beginner: number; intermediate: number; advanced: number }; minutes: number; weakIds?: string[] }

/** Seeded RNG (mulberry32) so builds are reproducible in tests. */
export const rng = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const shuffle = <T,>(a: T[], r: () => number) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };

export function poolFor(all: Question[], c: ExamConfig): Question[] {
  let p = all.filter(eligible);
  if (c.mode === "chapter" || c.mode === "mixed") p = c.chapters.length ? p.filter((q) => c.chapters.includes(q.chapter)) : p;
  if (c.mode === "topic") p = p.filter((q) => q.topics.some((t) => c.topics.includes(t)));
  if (c.mode === "official") p = p.filter((q) => q.source.kind === "official");
  if (c.mode === "weak") { const w = new Set(c.weakIds ?? []); p = p.filter((q) => w.has(q.id)); }
  return p;
}
/** Picks `count` questions honouring the difficulty mix (percentages) where the pool allows; tops up from what is left. */
export function buildExam(all: Question[], c: ExamConfig, seed = Date.now()): Question[] {
  const r = rng(seed); const pool = shuffle(poolFor(all, c), r);
  const total = Math.min(c.count, pool.length); const picked: Question[] = [];
  const sum = c.mix.beginner + c.mix.intermediate + c.mix.advanced || 1;
  for (const lv of ["beginner", "intermediate", "advanced"] as const) {
    const want = Math.round((total * c.mix[lv]) / sum);
    picked.push(...pool.filter((q) => q.difficulty === lv).slice(0, want));
  }
  for (const q of pool) { if (picked.length >= total) break; if (!picked.includes(q)) picked.push(q); }
  return shuffle(picked.slice(0, total), r);
}

export interface ExamResult { total: number; obtained: number; correct: number; incorrect: number; unattempted: number; accuracy: number; perTopic: { topic: string; correct: number; total: number }[]; perQuestion: Record<string, boolean | null> }
/** 1 mark per question, no negative marking. Unattempted = empty answer. */
export function scoreExam(qs: Question[], answers: Record<string, string>): ExamResult {
  let correct = 0, incorrect = 0, unattempted = 0; const topics = new Map<string, { correct: number; total: number }>(); const perQuestion: Record<string, boolean | null> = {};
  for (const q of qs) {
    const a = (answers[q.id] ?? "").trim();
    if (!a) { unattempted++; perQuestion[q.id] = null; } else { const ok = grade({ type: q.type, canonical: q.answer.canonical, tolerance: q.answer.tolerance }, a) === true; if (ok) correct++; else incorrect++; perQuestion[q.id] = ok; }
    for (const t of q.topics) { const x = topics.get(t) ?? { correct: 0, total: 0 }; x.total++; if (perQuestion[q.id]) x.correct++; topics.set(t, x); }
  }
  const attempted = correct + incorrect;
  return { total: qs.length, obtained: correct, correct, incorrect, unattempted, accuracy: attempted ? correct / attempted : 0, perTopic: [...topics].map(([topic, v]) => ({ topic, ...v })), perQuestion };
}
export const remainingMs = (startedAt: number, minutes: number, now: number) => Math.max(0, startedAt + minutes * 60_000 - now);
