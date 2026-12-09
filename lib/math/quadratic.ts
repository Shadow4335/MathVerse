import { near, plain, poly, tex } from "./format";
import type { Step } from "./linear";
export type Quad = { a: number; b: number; c: number };
export type Roots = { kind: "two"; r1: number; r2: number } | { kind: "one"; r: number } | { kind: "complex"; re: number; im: number };
export const discriminant = ({ a, b, c }: Quad) => b * b - 4 * a * c;
export function roots(q: Quad): Roots {
  if (near(q.a, 0)) throw new Error("a must not be 0 (that would be a linear equation).");
  const D = discriminant(q);
  if (near(D, 0)) return { kind: "one", r: -q.b / (2 * q.a) };
  if (D > 0) { const s = Math.sqrt(D); const r = [(-q.b + s) / (2 * q.a), (-q.b - s) / (2 * q.a)].sort((x, y) => x - y); return { kind: "two", r1: r[0], r2: r[1] }; }
  return { kind: "complex", re: -q.b / (2 * q.a), im: Math.sqrt(-D) / (2 * Math.abs(q.a)) };
}
export const nature = (q: Quad) => { const D = discriminant(q); return near(D, 0) ? "D = 0: two equal real roots" : D > 0 ? (Number.isInteger(Math.sqrt(D)) && [q.a, q.b, q.c].every(Number.isInteger) ? "D > 0 and a perfect square: two distinct rational roots" : "D > 0: two distinct real roots") : "D < 0: no real roots (a complex-conjugate pair)"; };
export const vertex = ({ a, b, c }: Quad) => { const x = -b / (2 * a); return { x, y: a * x * x + b * x + c }; };
export const sumProduct = ({ a, b, c }: Quad) => ({ sum: -b / a, product: c / a });
/** Integer factorisation a x² + b x + c = (p x + q)(r x + s) for integer coefficients, or null. */
export function factorise({ a, b, c }: Quad): [number, number, number, number] | null {
  if (![a, b, c].every(Number.isInteger)) return null; const D = b * b - 4 * a * c; if (D < 0 || !Number.isInteger(Math.sqrt(D))) return null;
  const s = Math.sqrt(D); const n1 = -b + s, n2 = -b - s, d = 2 * a; const g = (x: number, y: number): number => (y === 0 ? Math.abs(x) : g(y, x % y));
  const f = (n: number): [number, number] => { const k = g(n, d) || 1; let p = d / k, q = -n / k; if (p < 0) { p = -p; q = -q; } return [p, q]; };
  const [p, q] = f(n1), [r, t] = f(n2); const lead = a / (p * r); return Number.isInteger(lead) ? [p * lead, q * lead, r, t] : null;
}
export function quadraticSteps(q: Quad): { formula: Step[]; square: Step[]; factor: Step[] } {
  const { a, b, c } = q, D = discriminant(q), R = roots(q);
  const eq = `${poly([[a, "x^2"], [b, "x"], [c, ""]])} = 0`;
  const formula: Step[] = [{ tex: eq, note: `Here a = ${plain(a)}, b = ${plain(b)}, c = ${plain(c)}` }, { tex: `D = b^2 - 4ac = (${plain(b)})^2 - 4(${plain(a)})(${plain(c)}) = ${plain(D)}`, note: "Discriminant" },
    { tex: `x = \\dfrac{-b \\pm \\sqrt{D}}{2a} = \\dfrac{${plain(-b)} \\pm \\sqrt{${plain(D)}}}{${plain(2 * a)}}`, note: "Quadratic formula" }];
  formula.push({ tex: R.kind === "two" ? `x = ${tex(R.r1)} \\ \\text{or}\\ x = ${tex(R.r2)}` : R.kind === "one" ? `x = ${tex(R.r)} \\ \\text{(repeated)}` : `x = ${tex(R.re)} \\pm ${tex(R.im)}i`, note: "Roots" });
  const h = b / (2 * a), k = c - (b * b) / (4 * a);
  const square: Step[] = [{ tex: `x^2 + ${tex(b / a)}x = ${tex(-c / a)}`.replace("+ -", "- "), note: "Divide by a and move the constant" },
    { tex: `x^2 + ${tex(b / a)}x + \\left(${tex(h)}\\right)^2 = ${tex(-c / a)} + \\left(${tex(h)}\\right)^2`.replace("+ -", "- "), note: "Add (b/2a)² to both sides" },
    { tex: `\\left(x ${h < 0 ? "-" : "+"} ${tex(Math.abs(h))}\\right)^2 = ${tex(h * h - c / a)}`, note: "Left side is a perfect square" },
    { tex: R.kind === "complex" ? `\\text{right side} < 0 \\Rightarrow \\text{no real roots}` : `x = ${tex(-h)} \\pm \\sqrt{${tex(h * h - c / a)}}`, note: "Take square roots" }, { tex: `\\text{vertex form: } y = ${tex(a)}\\left(x ${h < 0 ? "-" : "+"} ${tex(Math.abs(h))}\\right)^2 ${k < 0 ? "-" : "+"} ${tex(Math.abs(k))}`, note: "Completed-square form" }];
  const f = factorise(q);
  const factor: Step[] = f ? [{ tex: eq }, { tex: `(${poly([[f[0], "x"], [f[1], ""]])})(${poly([[f[2], "x"], [f[3], ""]])}) = 0`, note: "Factorised" }, { tex: R.kind === "one" ? `x = ${tex(R.r)}` : R.kind === "two" ? `x = ${tex(R.r1)},\\ ${tex(R.r2)}` : "", note: "Set each factor to 0" }] : [{ tex: eq, note: "Does not factorise over the integers; use completing the square or the formula." }];
  return { formula, square, factor };
}
