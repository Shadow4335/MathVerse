export const apNth = (a: number, d: number, n: number) => { if (!Number.isInteger(n) || n < 1) throw new Error("n must be a positive integer."); return a + (n - 1) * d; };
export const apSum = (a: number, d: number, n: number) => (n * (2 * a + (n - 1) * d)) / 2;
export const gpNth = (a: number, r: number, n: number) => { if (!Number.isInteger(n) || n < 1) throw new Error("n must be a positive integer."); return a * r ** (n - 1); };
export const gpSum = (a: number, r: number, n: number) => (r === 1 ? a * n : (a * (1 - r ** n)) / (1 - r));
export const gpInfiniteSum = (a: number, r: number): number | null => (Math.abs(r) < 1 ? a / (1 - r) : null);
/** Find AP (a, d) from the p-th and q-th terms. */
export function apFromTerms(p: number, vp: number, q: number, vq: number) { if (p === q) throw new Error("Choose two different positions."); const d = (vq - vp) / (q - p); return { a: vp - (p - 1) * d, d }; }
/** Find GP (a, r) from the p-th and q-th terms; returns both ratios when the gap is even (± root). */
export function gpFromTerms(p: number, vp: number, q: number, vq: number): { a: number; r: number }[] {
  if (p === q) throw new Error("Choose two different positions."); if (vp === 0) throw new Error("The first given term cannot be 0.");
  const gap = q - p, ratio = vq / vp; const sol: number[] = [];
  if (gap > 0 ? true : true) { const g = Math.abs(gap); const root = Math.abs(ratio) ** (1 / g); if (ratio >= 0) { sol.push(gap > 0 ? root : 1 / root); if (g % 2 === 0) sol.push(-(gap > 0 ? root : 1 / root)); } else if (g % 2 === 1) sol.push(-(gap > 0 ? root : 1 / root)); }
  if (!sol.length) throw new Error("No real common ratio fits these terms."); return sol.map((r) => ({ r, a: vp / r ** (p - 1) }));
}
export function sigma(f: (i: number) => number, m: number, n: number) { if (!Number.isInteger(m) || !Number.isInteger(n) || n < m) throw new Error("Need integers with n ≥ m."); if (n - m > 100000) throw new Error("Range too large (max 100000 terms)."); let s = 0; const terms: number[] = []; for (let i = m; i <= n; i++) { const v = f(i); s += v; if (terms.length < 12) terms.push(v); } return { sum: s, terms }; }
/** Telescoping demo for Σ 1/(i(i+1)) = 1 − 1/(n+1). */
export function telescope(n: number) { if (!Number.isInteger(n) || n < 1) throw new Error("n must be a positive integer."); return { closed: 1 - 1 / (n + 1), pairs: Array.from({ length: Math.min(n, 6) }, (_, k) => ({ i: k + 1 })) }; }
