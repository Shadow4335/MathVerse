import { parse, type MathNode } from "mathjs";
export type Fn = (x: number) => number;
/** Compile an expression in x; throws a readable error if it does not parse. */
export function compileFn(expr: string): Fn {
  try { const c = parse(expr.replace(/\^/g, "^")).compile(); c.evaluate({ x: 1 }); return (x) => { try { const v = c.evaluate({ x }); return typeof v === "number" ? v : NaN; } catch { return NaN; } }; }
  catch (e) { throw new Error(`Cannot read "${expr}": ${(e as Error).message}`); }
}
/** g(x) = a·f(b(x − h)) + k as an expression string, built by substituting into the parsed parent. */
export function transformedExpr(parent: string, a: number, b: number, h: number, k: number): string {
  const sub = (n: MathNode): MathNode => n.transform((node: MathNode) => ((node as unknown as { isSymbolNode?: boolean; name?: string }).isSymbolNode && (node as unknown as { name: string }).name === "x" ? parse(`(${b}*(x-(${h})))`) : node));
  return `${a}*(${sub(parse(parent)).toString()})+(${k})`;
}
/** Approximate extremum on [lo, hi] by dense sampling plus local refinement. Always approximate. */
export function approxExtrema(f: Fn, lo: number, hi: number) {
  if (!(hi > lo)) throw new Error("Interval must have lo < hi."); const N = 4000; let min = { x: NaN, y: Infinity }, max = { x: NaN, y: -Infinity };
  for (let i = 0; i <= N; i++) { const x = lo + ((hi - lo) * i) / N, y = f(x); if (!Number.isFinite(y) || Math.abs(y) > 1e9) continue; if (y < min.y) min = { x, y }; if (y > max.y) max = { x, y }; }
  const refine = (p: { x: number; y: number }, sign: 1 | -1) => { let a = Math.max(lo, p.x - (hi - lo) / N), b = Math.min(hi, p.x + (hi - lo) / N); for (let i = 0; i < 60; i++) { const m1 = a + (b - a) / 3, m2 = b - (b - a) / 3; if (sign * f(m1) < sign * f(m2)) b = m2; else a = m1; } const x = (a + b) / 2; return { x, y: f(x) }; };
  return { min: Number.isFinite(min.y) ? refine(min, 1) : null, max: Number.isFinite(max.y) ? refine(max, -1) : null };
}
export const PARENTS: Record<string, string> = { "x²": "x^2", "x³": "x^3", "|x|": "abs(x)", "√x": "sqrt(x)", "1/x": "1/x", "sin x": "sin(x)", "cos x": "cos(x)", "eˣ": "exp(x)", "ln x": "log(x)", "2ˣ": "2^x" };
