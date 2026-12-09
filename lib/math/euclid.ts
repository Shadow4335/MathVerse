export type EStep = { a: number; b: number; q: number; r: number };
export function euclid(a: number, b: number): { steps: EStep[]; gcd: number } {
  if (![a, b].every(Number.isInteger) || a <= 0 || b <= 0) throw new Error("Enter two positive integers.");
  let x = Math.max(a, b), y = Math.min(a, b); const steps: EStep[] = [];
  while (y) { const q = Math.floor(x / y), r = x % y; steps.push({ a: x, b: y, q, r }); x = y; y = r; }
  return { steps, gcd: x };
}
/** Extended Euclid: g = a x + b y (Bezout). */
export function extendedEuclid(a: number, b: number) {
  let [r0, r1, s0, s1, t0, t1] = [a, b, 1, 0, 0, 1]; const rows = [{ q: NaN, r: r0, s: s0, t: t0 }, { q: NaN, r: r1, s: s1, t: t1 }];
  while (r1 !== 0) { const q = Math.floor(r0 / r1); [r0, r1] = [r1, r0 - q * r1]; [s0, s1] = [s1, s0 - q * s1]; [t0, t1] = [t1, t0 - q * t1]; rows.push({ q, r: r1, s: s1, t: t1 }); }
  return { g: r0, x: s0, y: t0, rows: rows.slice(0, -1) };
}
/** Rectangle cutting: from an a×b rectangle (a ≥ b) cut q squares of side b, leaving (a mod b)×b, and repeat. */
export function cuts(a: number, b: number) { return euclid(a, b).steps.map((s) => ({ side: s.b, count: s.q, remaining: s.r ? { w: s.r, h: s.b } : null })); }
