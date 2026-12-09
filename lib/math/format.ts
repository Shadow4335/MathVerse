// Exact-friendly number formatting shared by all lab tools.
export const EPS = 1e-9;
export const near = (a: number, b: number, e = 1e-9) => Math.abs(a - b) <= e * Math.max(1, Math.abs(a), Math.abs(b));
/** Rational approximation p/q (q <= maxDen) if x is within 1e-9 of one, else null. */
export function toFrac(x: number, maxDen = 1000): [number, number] | null {
  if (!Number.isFinite(x)) return null; if (Number.isInteger(x)) return [x, 1];
  let [h1, h0, k1, k0, y] = [1, 0, 0, 1, Math.abs(x)];
  for (let i = 0; i < 40; i++) { const a = Math.floor(y); [h1, h0] = [a * h1 + h0, h1]; [k1, k0] = [a * k1 + k0, k1];
    if (k1 > maxDen) return null; if (Math.abs(Math.abs(x) - h1 / k1) < 1e-9) return [x < 0 ? -h1 : h1, k1]; const f = y - a; if (f < 1e-12) break; y = 1 / f; }
  return null;
}
export const plain = (x: number): string => { const f = toFrac(x); if (f) return f[1] === 1 ? String(f[0]) : `${f[0]}/${f[1]}`; return String(Number(x.toPrecision(8))); };
export const tex = (x: number): string => { const f = toFrac(x); if (f) return f[1] === 1 ? String(f[0]) : `${f[0] < 0 ? "-" : ""}\\frac{${Math.abs(f[0])}}{${f[1]}}`; return String(Number(x.toPrecision(8))); };
/** "+ 3x", "- x", "+ 2" style term for building polynomials in LaTeX. first=true omits a leading "+". */
export function term(c: number, v = "", first = false): string {
  if (near(c, 0)) return ""; const a = Math.abs(c); const body = v ? (near(a, 1) ? v : `${tex(a)}${v}`) : tex(a);
  return c < 0 ? (first ? `-${body}` : ` - ${body}`) : (first ? body : ` + ${body}`);
}
export const poly = (terms: [number, string][]) => { let s = "", first = true; for (const [c, v] of terms) { const t = term(c, v, first); if (t) { s += t; first = false; } } return s || "0"; };
export class ValidationError extends Error {}
