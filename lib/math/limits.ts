import { compileFn, type Fn } from "./functions";
export const STEPS = [1, 0.1, 0.01, 0.001, 0.0001, 0.00001];
export type Side = { h: number; x: number; y: number }[];
export function table(f: Fn, c: number) { return { left: STEPS.map((h) => ({ h, x: c - h, y: f(c - h) })) as Side, right: STEPS.map((h) => ({ h, x: c + h, y: f(c + h) })) as Side }; }
export type Verdict = { kind: "limit"; value: number } | { kind: "infinite"; sign: 1 | -1 } | { kind: "dne"; left: number | null; right: number | null };
const settle = (s: Side): number | "inf+" | "inf-" | null => {
  const ys = s.map((r) => r.y).filter(Number.isFinite); if (ys.length < 4) return null;
  const last = ys[ys.length - 1], prev = ys[ys.length - 2];
  if (Math.abs(last) > 1e4 && Math.abs(last) > 5 * Math.abs(prev)) return last > 0 ? "inf+" : "inf-";
  return Math.abs(last - prev) < 1e-3 * Math.max(1, Math.abs(last)) ? last : null;
};
/** Numerical estimate of the two-sided limit from the table (an estimate, not a proof). */
export function estimate(f: Fn, c: number): Verdict {
  const t = table(f, c), L = settle(t.left), R = settle(t.right);
  if (typeof L === "number" && typeof R === "number") return Math.abs(L - R) < 1e-3 * Math.max(1, Math.abs(L)) ? { kind: "limit", value: Math.round(((L + R) / 2) * 1e6) / 1e6 } : { kind: "dne", left: L, right: R };
  if (typeof L === "string" && L === R) return { kind: "infinite", sign: L === "inf+" ? 1 : -1 };
  return { kind: "dne", left: typeof L === "number" ? L : null, right: typeof R === "number" ? R : null };
}
export type Continuity = { continuous: boolean; kind: "continuous" | "removable" | "jump" | "infinite" | "undefined"; left: number | null; right: number | null; value: number | null; why: string };
/** f(x) = expr1 for x < c, value at c (optional), expr2 for x > c. */
export function checkContinuity(expr1: string, expr2: string, c: number, valueAtC: number | null): Continuity {
  const f1 = compileFn(expr1), f2 = compileFn(expr2);
  const L = settle(STEPS.map((h) => ({ h, x: c - h, y: f1(c - h) }))), R = settle(STEPS.map((h) => ({ h, x: c + h, y: f2(c + h) })));
  if (typeof L !== "number" || typeof R !== "number") return { continuous: false, kind: "infinite", left: typeof L === "number" ? L : null, right: typeof R === "number" ? R : null, value: valueAtC, why: "A one-sided limit does not exist as a finite number (the values grow without bound or oscillate)." };
  const l = Math.round(L * 1e6) / 1e6, r = Math.round(R * 1e6) / 1e6;
  if (Math.abs(l - r) > 1e-3 * Math.max(1, Math.abs(l))) return { continuous: false, kind: "jump", left: l, right: r, value: valueAtC, why: `Left limit ${l} ≠ right limit ${r}: a jump discontinuity.` };
  if (valueAtC === null) return { continuous: false, kind: "undefined", left: l, right: r, value: null, why: `Both one-sided limits equal ${l}, but f(${c}) is not defined: a removable gap.` };
  if (Math.abs(valueAtC - l) > 1e-3 * Math.max(1, Math.abs(l))) return { continuous: false, kind: "removable", left: l, right: r, value: valueAtC, why: `The limit ${l} exists but f(${c}) = ${valueAtC}: a removable discontinuity.` };
  return { continuous: true, kind: "continuous", left: l, right: r, value: valueAtC, why: `Left limit = right limit = f(${c}) = ${l}: all three conditions hold.` };
}
