import { near, plain, poly, tex } from "./format";
export type Step = { tex: string; note?: string };
export type LinearResult = { kind: "unique"; x: number } | { kind: "none" } | { kind: "infinite" };
/** Solve a x + b = c x + d with steps. */
export function solveLinear(a: number, b: number, c: number, d: number): { result: LinearResult; steps: Step[] } {
  const steps: Step[] = [{ tex: `${poly([[a, "x"], [b, ""]])} = ${poly([[c, "x"], [d, ""]])}`, note: "Start with the equation" }];
  const A = a - c, B = d - b;
  steps.push({ tex: `${poly([[a, "x"]])}${c ? ` ${c > 0 ? "-" : "+"} ${tex(Math.abs(c))}x` : ""} = ${tex(d)}${b ? ` ${b > 0 ? "-" : "+"} ${tex(Math.abs(b))}` : ""}`, note: "Collect x terms on the left and numbers on the right" });
  steps.push({ tex: `${near(A, 0) ? "0" : `${tex(A)}x`} = ${tex(B)}`, note: "Simplify both sides" });
  if (near(A, 0)) return near(B, 0) ? { result: { kind: "infinite" }, steps: [...steps, { tex: "0 = 0", note: "Always true: every x is a solution" }] } : { result: { kind: "none" }, steps: [...steps, { tex: `0 = ${tex(B)}`, note: "Never true: no solution" }] };
  const x = B / A; steps.push({ tex: `x = \\dfrac{${tex(B)}}{${tex(A)}} = ${tex(x)}`, note: `Divide both sides by ${plain(A)}` });
  steps.push({ tex: `${poly([[a, "(" + plain(x) + ")"], [b, ""]])} = ${plain(a * x + b)} \\quad\\text{and}\\quad ${poly([[c, "(" + plain(x) + ")"], [d, ""]])} = ${plain(c * x + d)}`, note: "Check by substituting back" });
  return { result: { kind: "unique", x }, steps };
}
