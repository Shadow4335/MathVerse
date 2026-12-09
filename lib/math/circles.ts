import { near, plain, poly, tex } from "./format";
import { distance, normalise, type Line, type Pt } from "./lines";
export type Circle = { h: number; k: number; r: number };
/** x² + y² + Dx + Ey + F = 0 */
export type General = { D: number; E: number; F: number };
export const standardToGeneral = (c: Circle): General => ({ D: -2 * c.h, E: -2 * c.k, F: c.h * c.h + c.k * c.k - c.r * c.r });
export type FromGeneral = { kind: "circle"; circle: Circle } | { kind: "point"; p: Pt } | { kind: "none"; r2: number };
export function generalToStandard(g: General): FromGeneral {
  const h = -g.D / 2, k = -g.E / 2, r2 = h * h + k * k - g.F;
  if (near(r2, 0)) return { kind: "point", p: { x: h, y: k } }; if (r2 < 0) return { kind: "none", r2 };
  return { kind: "circle", circle: { h, k, r: Math.sqrt(r2) } };
}
export type Position = "inside" | "on" | "outside";
export const positionOf = (c: Circle, p: Pt): Position => { const d2 = (p.x - c.h) ** 2 + (p.y - c.k) ** 2, r2 = c.r * c.r; return near(d2, r2) ? "on" : d2 < r2 ? "inside" : "outside"; };
/** Tangent at a point ON the circle: (x0-h)(x-h) + (y0-k)(y-k) = r². */
export function tangentAt(c: Circle, p: Pt): Line {
  if (positionOf(c, p) !== "on") throw new Error("The point is not on the circle.");
  const a = p.x - c.h, b = p.y - c.k; // radius direction = normal of the tangent
  return normalise({ A: a, B: b, C: -(a * p.x + b * p.y) });
}
export type LC = { kind: "none" } | { kind: "tangent"; p: Pt } | { kind: "secant"; p: Pt; q: Pt };
export function lineCircle(l: Line, c: Circle): LC & { dist: number } {
  const n = Math.hypot(l.A, l.B), dist = Math.abs(l.A * c.h + l.B * c.k + l.C) / n;
  if (dist > c.r + 1e-9) return { kind: "none", dist };
  const t = (l.A * c.h + l.B * c.k + l.C) / (n * n), foot = { x: c.h - l.A * t, y: c.k - l.B * t };
  if (near(dist, c.r, 1e-9)) return { kind: "tangent", p: foot, dist };
  const half = Math.sqrt(c.r * c.r - dist * dist), ux = -l.B / n, uy = l.A / n;
  return { kind: "secant", p: { x: foot.x + ux * half, y: foot.y + uy * half }, q: { x: foot.x - ux * half, y: foot.y - uy * half }, dist };
}
/** Tangents from an external point via the chord of contact; returns [] when the point is inside, one for on-circle. */
export function tangentsFrom(c: Circle, p: Pt): { lines: Line[]; touch: Pt[] } {
  const pos = positionOf(c, p); if (pos === "inside") return { lines: [], touch: [] };
  if (pos === "on") return { lines: [tangentAt(c, p)], touch: [p] };
  // chord of contact: (x1-h)(x-h)+(y1-k)(y-k)=r^2  ->  a x + b y - (a h + b k + r^2) = 0
  const a = p.x - c.h, b = p.y - c.k; const chord: Line = { A: a, B: b, C: -(a * c.h + b * c.k + c.r * c.r) };
  const hit = lineCircle(chord, c); if (hit.kind !== "secant") return { lines: [], touch: [] };
  return { lines: [tangentAt(c, hit.p), tangentAt(c, hit.q)], touch: [hit.p, hit.q] };
}
export const standardTex = (c: Circle) => `(x ${c.h < 0 ? "+" : "-"} ${tex(Math.abs(c.h))})^2 + (y ${c.k < 0 ? "+" : "-"} ${tex(Math.abs(c.k))})^2 = ${tex(c.r * c.r)}`.replace(/\(x - 0\)/, "x").replace(/\(y - 0\)/, "y");
export const generalTex = (g: General) => `x^2 + y^2${poly([[g.D, "x"], [g.E, "y"], [g.F, ""]]).replace(/^(?!\s)/, " + ")} = 0`;
export { distance, plain };
