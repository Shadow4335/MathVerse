import { near, plain, poly, tex } from "./format";
export type Pt = { x: number; y: number };
/** General form A x + B y + C = 0. */
export type Line = { A: number; B: number; C: number };
export const distance = (p: Pt, q: Pt) => Math.hypot(q.x - p.x, q.y - p.y);
export const midpoint = (p: Pt, q: Pt): Pt => ({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 });
/** Slope, or null for a vertical line. */
export const slope = (p: Pt, q: Pt) => (near(p.x, q.x) ? null : (q.y - p.y) / (q.x - p.x));
export function lineThrough(p: Pt, q: Pt): Line {
  if (near(p.x, q.x) && near(p.y, q.y)) throw new Error("The two points are the same: infinitely many lines pass through one point.");
  return { A: p.y - q.y, B: q.x - p.x, C: p.x * q.y - q.x * p.y };
}
export const lineFromSlopePoint = (m: number, p: Pt): Line => ({ A: -m, B: 1, C: m * p.x - p.y });
export const isVertical = (l: Line) => near(l.B, 0);
export const lineSlope = (l: Line) => (isVertical(l) ? null : -l.A / l.B);
export const yIntercept = (l: Line) => (isVertical(l) ? null : -l.C / l.B);
export const xIntercept = (l: Line) => (near(l.A, 0) ? null : -l.C / l.A);
export const parallelThrough = (l: Line, p: Pt): Line => ({ A: l.A, B: l.B, C: -(l.A * p.x + l.B * p.y) });
export const perpendicularThrough = (l: Line, p: Pt): Line => ({ A: l.B, B: -l.A, C: -(l.B * p.x - l.A * p.y) });
export type Intersection = { kind: "point"; p: Pt } | { kind: "parallel" } | { kind: "coincident" };
export function intersect(l1: Line, l2: Line): Intersection {
  const det = l1.A * l2.B - l2.A * l1.B;
  if (near(det, 0)) { const same = near(l1.A * l2.C, l2.A * l1.C) && near(l1.B * l2.C, l2.B * l1.C); return same ? { kind: "coincident" } : { kind: "parallel" }; }
  return { kind: "point", p: { x: (l1.B * l2.C - l2.B * l1.C) / det, y: (l2.A * l1.C - l1.A * l2.C) / det } };
}
export const areParallel = (a: Line, b: Line) => near(a.A * b.B - a.B * b.A, 0);
export const arePerpendicular = (a: Line, b: Line) => near(a.A * b.A + a.B * b.B, 0);
/** Normalise to the smallest integer-ish coefficients with A > 0 (or A = 0, B > 0). */
export function normalise(l: Line): Line {
  let { A, B, C } = l; for (let d = 1; d <= 1000; d++) { if ([A, B, C].every((v) => near(v * d, Math.round(v * d)))) { A *= d; B *= d; C *= d; break; } }
  const g = (a: number, b: number): number => (b === 0 ? Math.abs(a) : g(b, a % b)); const ints = [A, B, C].map(Math.round);
  if ([A, B, C].every((v, i) => near(v, ints[i]))) { const k = g(g(ints[0], ints[1]), ints[2]) || 1; A = ints[0] / k; B = ints[1] / k; C = ints[2] / k; }
  if (A < 0 || (near(A, 0) && B < 0)) { A = -A; B = -B; C = -C; } return { A, B, C };
}
/** All five forms as LaTeX (null where a form does not exist). Point forms use two lattice-friendly points on the line. */
export function forms(l0: Line) {
  const l = normalise(l0); const m = lineSlope(l), c = yIntercept(l), xi = xIntercept(l);
  const [p1, p2] = isVertical(l) ? twoPointsOn(l) : near(l.A, 0) ? [{ x: 0, y: c! }, { x: 1, y: c! }] : [{ x: xi!, y: 0 }, { x: xi! + l.B, y: -l.A }];
  const sub = (v: string, n: number) => (near(n, 0) ? v : `${v} ${n < 0 ? "+" : "-"} ${tex(Math.abs(n))}`);
  return {
    general: `${poly([[l.A, "x"], [l.B, "y"], [l.C, ""]])} = 0`,
    slopeIntercept: m === null ? `x = ${tex(-l.C / l.A)}` : `y = ${poly([[m, "x"], [c!, ""]])}`,
    pointSlope: m === null ? null : `${sub("y", p1.y)} = ${tex(m)}\\left(${sub("x", p1.x)}\\right)`,
    intercept: xi === null || c === null || near(xi, 0) || near(c, 0) ? null : `\\dfrac{x}{${tex(xi)}} + \\dfrac{y}{${tex(c)}} = 1`,
    twoPoint: isVertical(l) || near(l.A, 0) ? null : `\\dfrac{${sub("y", p1.y)}}{${tex(p2.y - p1.y)}} = \\dfrac{${sub("x", p1.x)}}{${tex(p2.x - p1.x)}}`,
    points: [p1, p2] as [Pt, Pt],
  };
}
export const lineTex = (l: Line) => `${poly([[normalise(l).A, "x"], [normalise(l).B, "y"], [normalise(l).C, ""]])} = 0`;
export const ptTex = (p: Pt) => `(${plain(p.x)}, ${plain(p.y)})`;
/** Two points on the line, for plotting. */
export function twoPointsOn(l: Line): [Pt, Pt] { return isVertical(l) ? [{ x: -l.C / l.A, y: 0 }, { x: -l.C / l.A, y: 1 }] : [{ x: 0, y: -l.C / l.B }, { x: 1, y: -(l.A + l.C) / l.B }]; }
