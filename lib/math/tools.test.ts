import { describe, it, expect } from "vitest";
import { TOOLS } from "@/components/lab/tools";
import { makeCtx } from "@/components/lab/ctx";

const run = (id: string, over: Record<string, string> = {}) => { const t = TOOLS.find((x) => x.id === id)!; const v = { ...Object.fromEntries(t.fields.map((f) => [f.key, f.def])), ...over }; return t.compute(makeCtx(t.fields, v)); };
describe("every lab tool computes with its defaults", () => {
  it("12 tools", () => expect(TOOLS).toHaveLength(12));
  for (const t of TOOLS) it(t.id, () => { const o = run(t.id); expect(o.blocks.length).toBeGreaterThan(0); expect(JSON.stringify(o)).not.toMatch(/NaN|undefined|Infinity/); });
});
describe("validation and edge cases surface readable errors", () => {
  it("non-numeric input names the field", () => expect(() => run("linear", { a: "abc" })).toThrow(/a: "abc" is not a number/));
  it("fractions are accepted", () => expect(() => run("linear", { a: "1/2" })).not.toThrow());
  it("same two points", () => expect(() => run("points-lines", { x2: "1", y2: "2" })).toThrow(/same/));
  it("a = 0 in the quadratic solver", () => expect(() => run("quadratic", { a: "0" })).toThrow(/a must not be 0/));
  it("r > n in counting", () => expect(() => run("counting", { r: "9" })).toThrow(/cannot exceed/));
  it("non-integer where integer needed", () => expect(() => run("euclid", { a: "2.5" })).toThrow(/whole number/));
  it("circle with negative r2", () => expect(run("circles", { form: "general", D: "0", E: "0", F: "5" }).blocks.at(-1)).toMatchObject({ k: "md" }));
  it("transform b = 0", () => expect(() => run("plotter", { b: "0" })).toThrow(/b cannot be 0/));
  it("bad function text", () => expect(() => run("limits", { expr: "2**" })).toThrow());
  it("circle: tangent line detected", () => { const o = run("circles", { form: "standard", h: "0", k: "0", r: "5", A: "0", B: "1", Cc: "-5" }); expect(JSON.stringify(o)).toContain("tangent"); });
});
