export const fact = (n: number): bigint => { if (!Number.isInteger(n) || n < 0) throw new Error("n must be a non-negative integer."); if (n > 2000) throw new Error("n is too large (max 2000)."); let r = 1n; for (let i = 2n; i <= BigInt(n); i++) r *= i; return r; };
export const nPr = (n: number, r: number): bigint => { chk(n, r); let x = 1n; for (let i = 0; i < r; i++) x *= BigInt(n - i); return x; };
export const nCr = (n: number, r: number): bigint => { chk(n, r); const k = Math.min(r, n - r); let x = 1n; for (let i = 1; i <= k; i++) x = (x * BigInt(n - k + i)) / BigInt(i); return x; };
function chk(n: number, r: number) { if (![n, r].every(Number.isInteger) || n < 0 || r < 0) throw new Error("n and r must be non-negative integers."); if (r > n) throw new Error("r cannot exceed n."); if (n > 2000) throw new Error("n is too large (max 2000)."); }
export const permWithRepetition = (n: number, r: number): bigint => { if (n < 0 || r < 0) throw new Error("n and r must be non-negative."); return BigInt(n) ** BigInt(r); };
export const combWithRepetition = (n: number, r: number): bigint => { if (n < 1 || r < 0) throw new Error("n must be at least 1 and r non-negative."); return nCr(n + r - 1, r); };
/** Arrangements of n objects with repeated groups: n! / (n1! n2! ...). */
export function identicalArrangements(counts: number[]): bigint { const n = counts.reduce((a, b) => a + b, 0); let d = 1n; for (const c of counts) d *= fact(c); return fact(n) / d; }
/** Distinct arrangements of a word (letters repeat). */
export const wordArrangements = (w: string) => { const m = new Map<string, number>(); for (const ch of w) m.set(ch, (m.get(ch) ?? 0) + 1); return identicalArrangements([...m.values()]); };
export const MAX_LIST = 200;
export function listPermutations(items: string[], r: number, cap = MAX_LIST): { list: string[]; truncated: boolean } {
  const out: string[] = []; let truncated = false;
  const rec = (cur: string[], used: boolean[]) => { if (out.length >= cap) { truncated = true; return; } if (cur.length === r) { out.push(cur.join("")); return; } items.forEach((it, i) => { if (!used[i]) { used[i] = true; rec([...cur, it], used); used[i] = false; } }); };
  rec([], []); return { list: out, truncated };
}
export function listCombinations(items: string[], r: number, cap = MAX_LIST): { list: string[]; truncated: boolean } {
  const out: string[] = []; let truncated = false;
  const rec = (start: number, cur: string[]) => { if (out.length >= cap) { truncated = true; return; } if (cur.length === r) { out.push(cur.join("")); return; } for (let i = start; i < items.length; i++) rec(i + 1, [...cur, items[i]]); };
  rec(0, []); return { list: out, truncated };
}
export const starsAndBars = (n: number, k: number): bigint => { if (n < 0 || k < 1) throw new Error("Need n ≥ 0 identical objects and k ≥ 1 boxes."); return nCr(n + k - 1, k - 1); };
