import { create, all, type MathNode } from "mathjs";

const math = create(all, {});
export type AnswerType = "numeric" | "expression" | "mcq" | "multi_select" | "interval" | "set" | "tuple" | "true_false" | "explain";
export interface GradeInput { type: AnswerType; canonical: string; tolerance?: number }

const clean = (s: string) => s.trim().replace(/[−–]/g, "-").replace(/×/g, "*").replace(/÷/g, "/").replace(/√\s*(\([^)]*\)|[A-Za-z0-9.]+)/g, (_m, a: string) => `sqrt(${a.replace(/^\(|\)$/g, "")})`).replace(/π/g, "pi").replace(/\^\{([^}]*)\}/g, "^($1)").replace(/(\d)\s*\(/g, "$1*(").replace(/\)\s*\(/g, ")*(").replace(/\*\*/g, "^").replace(/\binf(inity)?\b|∞/gi, "Infinity").replace(/\boo\b/g, "Infinity");
const parse = (s: string): MathNode => math.parse(clean(s));
/** Evaluate a constant expression to a number (throws if not numeric). */
export function toNumber(s: string): number {
  const v = parse(s).evaluate({ pi: Math.PI, e: Math.E });
  if (typeof v === "number") return v;
  if (v && typeof v.valueOf() === "number") return v.valueOf();
  throw new Error("not numeric");
}
const close = (a: number, b: number, tol: number) => a === b || Math.abs(a - b) <= Math.max(tol, Math.abs(b) * 1e-9, tol * Math.abs(b));

export function numericEqual(a: string, b: string, tol = 1e-9): boolean {
  try { return close(toNumber(a), toNumber(b), tol); } catch { return false; }
}

const SAMPLE = [0.37, 1.13, 1.91, 2.43, 3.17, 0.71, 2.89, 1.61, 4.2, 0.53];
/** Symbolic equivalence by random-point evaluation (needs >= 4 valid sample points). */
export function expressionEqual(a: string, b: string): boolean {
  let na: MathNode, nb: MathNode;
  try { na = parse(a); nb = parse(b); } catch { return false; }
  const vars = new Set<string>();
  for (const n of [na, nb]) n.traverse((x, _p, parent) => { if (x.type === "SymbolNode" && !(parent?.type === "FunctionNode" && (parent as unknown as { fn: MathNode }).fn === x) && !["pi", "e", "Infinity"].includes((x as unknown as { name: string }).name)) vars.add((x as unknown as { name: string }).name); });
  const names = [...vars]; let valid = 0;
  for (let i = 0; i < SAMPLE.length; i++) {
    const scope: Record<string, number> = { pi: Math.PI, e: Math.E };
    names.forEach((n, j) => (scope[n] = SAMPLE[(i + j * 3) % SAMPLE.length] * (i % 2 ? -1 : 1) + j * 0.07));
    try {
      const x = Number(na.evaluate({ ...scope })), y = Number(nb.evaluate({ ...scope }));
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      if (!close(x, y, 1e-6)) return false; valid++;
    } catch { /* skip pole / domain error */ }
  }
  return valid >= 4;
}

/** Split on top-level commas (ignores commas inside brackets). */
function splitTop(s: string): string[] {
  const out: string[] = []; let d = 0, cur = "";
  for (const c of s) { if ("([{".includes(c)) d++; if (")]}".includes(c)) d--; if (c === "," && d === 0) { out.push(cur); cur = ""; } else cur += c; }
  if (cur.trim()) out.push(cur); return out.map((x) => x.trim());
}
const unwrap = (s: string, o: string, c: string) => { const t = s.trim(); return t.startsWith(o) && t.endsWith(c) ? t.slice(1, -1) : t; };

export function setEqual(a: string, b: string): boolean {
  try {
    const f = (s: string) => splitTop(unwrap(s, "{", "}")).filter(Boolean).map((x) => toNumber(x)).sort((p, q) => p - q);
    const A = f(a), B = f(b);
    const uniq = (x: number[]) => x.filter((v, i) => i === 0 || Math.abs(v - x[i - 1]) > 1e-9);
    const UA = uniq(A), UB = uniq(B);
    return UA.length === UB.length && UA.every((v, i) => close(v, UB[i], 1e-9));
  } catch { return false; }
}
export function tupleEqual(a: string, b: string, tol = 1e-9): boolean {
  try {
    const f = (s: string) => splitTop(unwrap(unwrap(s, "(", ")"), "[", "]"));
    const A = f(a), B = f(b);
    return A.length === B.length && A.every((x, i) => numericEqual(x, B[i], tol));
  } catch { return false; }
}

interface Iv { lo: number; hi: number; loOpen: boolean; hiOpen: boolean }
function parseIntervals(s: string): Iv[] {
  const t = s.trim(); const out: Iv[] = [];
  if (/Interval|Union/.test(t)) { // SymPy syntax
    const re = /Interval(?:\.(open|Lopen|Ropen))?\(\s*([^,()]+(?:\([^)]*\))?)\s*,\s*([^,()]+(?:\([^)]*\))?)\s*\)/g; let m;
    while ((m = re.exec(t))) out.push({ lo: toNumber(m[2]), hi: toNumber(m[3]), loOpen: m[1] === "open" || m[1] === "Lopen", hiOpen: m[1] === "open" || m[1] === "Ropen" });
  } else {
    for (const part of t.split(/\s*(?:∪|U|\bunion\b)\s*/i)) {
      const m = part.trim().match(/^([\[(])\s*(.+?)\s*,\s*(.+?)\s*([\])])$/); if (!m) throw new Error("bad interval");
      out.push({ lo: toNumber(m[2]), hi: toNumber(m[3]), loOpen: m[1] === "(", hiOpen: m[4] === ")" });
    }
  }
  for (const iv of out) { if (iv.lo === -Infinity) iv.loOpen = true; if (iv.hi === Infinity) iv.hiOpen = true; } // SymPy: infinite ends are open
  out.sort((a, b) => a.lo - b.lo || Number(a.loOpen) - Number(b.loOpen));
  const merged: Iv[] = [];
  for (const iv of out) { const l = merged[merged.length - 1];
    if (l && (iv.lo < l.hi || (iv.lo === l.hi && !(iv.loOpen && l.hiOpen)))) { if (iv.hi > l.hi || (iv.hi === l.hi && !iv.hiOpen)) { l.hi = iv.hi; l.hiOpen = iv.hiOpen; } } else merged.push({ ...iv }); }
  return merged;
}
export function intervalEqual(a: string, b: string): boolean {
  try { const A = parseIntervals(a), B = parseIntervals(b);
    return A.length === B.length && A.every((x, i) => x.lo === B[i].lo && x.hi === B[i].hi && x.loOpen === B[i].loOpen && x.hiOpen === B[i].hiOpen); } catch { return false; }
}

const truthy = (s: string) => /^(t|true|yes|y|1)$/i.test(s.trim()) ? "true" : /^(f|false|no|n|0)$/i.test(s.trim()) ? "false" : s.trim().toLowerCase();

/** Returns true/false, or null when the item cannot be auto-graded (explain). */
export function grade(q: GradeInput, answer: string): boolean | null {
  const a = answer.trim(); if (!a) return false;
  switch (q.type) {
    case "numeric": return numericEqual(a, q.canonical, q.tolerance ?? 1e-9);
    case "expression": return expressionEqual(a, q.canonical);
    case "set": return setEqual(a, q.canonical);
    case "tuple": return tupleEqual(a, q.canonical, q.tolerance ?? 1e-9);
    case "interval": return intervalEqual(a, q.canonical);
    case "mcq": return a.toLowerCase() === q.canonical.trim().toLowerCase();
    case "true_false": return truthy(a) === truthy(q.canonical);
    case "multi_select": { const f = (s: string) => s.split(/[\s,]+/).filter(Boolean).map((x) => x.toLowerCase()).sort().join(","); return f(a) === f(q.canonical); }
    case "explain": return null;
  }
}
