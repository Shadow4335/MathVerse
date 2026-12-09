import { describe, it, expect } from "vitest";
import { grade, expressionEqual, numericEqual, intervalEqual, setEqual, tupleEqual } from "./index";
describe("grading", () => {
  it("expressions", () => { expect(expressionEqual("2(x+1)", "2x+2")).toBe(true); expect(expressionEqual("(x+1)^2", "x^2+1")).toBe(false); expect(expressionEqual("x^2-1", "(x-1)(x+1)")).toBe(true); });
  it("numeric", () => { expect(numericEqual("0.5", "1/2")).toBe(true); expect(numericEqual("2*sqrt(3)", "3.46")).toBe(false); expect(numericEqual("2√3", "2*sqrt(3)")).toBe(true); expect(numericEqual("0.333", "1/3", 0.01)).toBe(true); });
  it("intervals", () => { expect(intervalEqual("[2,3)", "(2,3)")).toBe(false); expect(intervalEqual("(-inf,2) U [3,inf)", "Union(Interval.open(-oo, 2), Interval(3, oo))")).toBe(true); expect(intervalEqual("[2,3)", "Interval.Ropen(2, 3)")).toBe(true); });
  it("sets and tuples", () => { expect(setEqual("{3, 2}", "{2, 3}")).toBe(true); expect(setEqual("{2}", "{2, 3}")).toBe(false); expect(tupleEqual("(1,-2)", "(1, -2)")).toBe(true); expect(tupleEqual("(-2,1)", "(1,-2)")).toBe(false); });
  it("grade dispatch", () => { expect(grade({ type: "true_false", canonical: "true" }, "T")).toBe(true); expect(grade({ type: "explain", canonical: "x" }, "why")).toBeNull(); expect(grade({ type: "mcq", canonical: "b" }, "B")).toBe(true); expect(grade({ type: "numeric", canonical: "12" }, "")).toBe(false); });
});
