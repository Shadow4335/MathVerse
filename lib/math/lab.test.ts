import { describe, it, expect } from "vitest";
import * as L from "./lines"; import * as C from "./circles"; import { solveLinear } from "./linear"; import * as Q from "./quadratic";
import * as K from "./counting"; import * as G from "./gcd"; import * as E from "./euclid"; import * as M from "./modular"; import * as S from "./sequences";
import * as F from "./functions"; import * as Lim from "./limits"; import { plain, toFrac, near } from "./format";

describe("format", () => { it("fractions", () => { expect(toFrac(0.5)).toEqual([1, 2]); expect(plain(-0.75)).toBe("-3/4"); expect(plain(1 / 3)).toBe("1/3"); expect(plain(Math.PI)).toBe("3.1415927"); }); });
describe("lines", () => {
  const P = (x: number, y: number) => ({ x, y });
  it("distance, midpoint, slope", () => { expect(L.distance(P(0, 0), P(3, 4))).toBe(5); expect(L.midpoint(P(1, 2), P(3, 6))).toEqual(P(2, 4)); expect(L.slope(P(1, 1), P(3, 5))).toBe(2); expect(L.slope(P(2, 1), P(2, 5))).toBeNull(); });
  it("line through points, vertical and horizontal", () => { const l = L.normalise(L.lineThrough(P(0, 1), P(2, 5))); expect(l).toEqual({ A: 2, B: -1, C: 1 }); expect(L.lineSlope(L.lineThrough(P(2, 1), P(2, 5)))).toBeNull(); expect(L.lineSlope(L.lineThrough(P(0, 3), P(5, 3)))).toBe(-0); });
  it("same point is rejected", () => { expect(() => L.lineThrough(P(1, 1), P(1, 1))).toThrow(); });
  it("parallel / perpendicular", () => { const l = L.lineThrough(P(0, 0), P(1, 2)); const par = L.parallelThrough(l, P(0, 5)); const perp = L.perpendicularThrough(l, P(0, 5)); expect(L.areParallel(l, par)).toBe(true); expect(par.A * 0 + par.B * 5 + par.C).toBeCloseTo(0); expect(L.arePerpendicular(l, perp)).toBe(true); });
  it("intersection cases", () => { expect(L.intersect({ A: 1, B: -1, C: 0 }, { A: 1, B: 1, C: -4 })).toEqual({ kind: "point", p: P(2, 2) }); expect(L.intersect({ A: 1, B: 1, C: 0 }, { A: 1, B: 1, C: 5 }).kind).toBe("parallel"); expect(L.intersect({ A: 1, B: 1, C: 1 }, { A: 2, B: 2, C: 2 }).kind).toBe("coincident"); });
  it("forms: no intercept form through origin; vertical has no slope", () => { expect(L.forms({ A: 1, B: -1, C: 0 }).intercept).toBeNull(); expect(L.forms({ A: 1, B: 0, C: -3 }).slopeIntercept).toBe("x = 3"); expect(L.forms({ A: 2, B: -1, C: 1 }).slopeIntercept).toBe("y = 2x + 1"); expect(L.forms({ A: 1, B: 1, C: -2 }).intercept).toContain("\\dfrac{x}{2}"); });
});
describe("circles", () => {
  it("standard <-> general", () => { const g = C.standardToGeneral({ h: 1, k: -2, r: 3 }); expect(g).toEqual({ D: -2, E: 4, F: -4 }); const b = C.generalToStandard(g); expect(b.kind === "circle" && b.circle).toEqual({ h: 1, k: -2, r: 3 }); });
  it("degenerate: point circle and no circle", () => { expect(C.generalToStandard({ D: 0, E: 0, F: 0 }).kind).toBe("point"); expect(C.generalToStandard({ D: 0, E: 0, F: 1 }).kind).toBe("none"); });
  it("position", () => { const c = { h: 0, k: 0, r: 5 }; expect(C.positionOf(c, { x: 3, y: 4 })).toBe("on"); expect(C.positionOf(c, { x: 1, y: 1 })).toBe("inside"); expect(C.positionOf(c, { x: 6, y: 0 })).toBe("outside"); });
  it("tangent at a point", () => { expect(C.tangentAt({ h: 0, k: 0, r: 5 }, { x: 3, y: 4 })).toEqual({ A: 3, B: 4, C: -25 }); expect(() => C.tangentAt({ h: 0, k: 0, r: 5 }, { x: 1, y: 1 })).toThrow(); });
  it("line-circle: none, tangent, secant", () => { const c = { h: 0, k: 0, r: 5 }; expect(C.lineCircle({ A: 0, B: 1, C: -6 }, c).kind).toBe("none"); expect(C.lineCircle({ A: 0, B: 1, C: -5 }, c).kind).toBe("tangent"); const s = C.lineCircle({ A: 0, B: 1, C: -3 }, c); expect(s.kind).toBe("secant"); if (s.kind === "secant") expect(Math.abs(s.p.x)).toBeCloseTo(4); });
  it("tangents from an external point are tangent (distance = r)", () => { const c = { h: 0, k: 0, r: 5 }; const t = C.tangentsFrom(c, { x: 13, y: 0 }); expect(t.lines).toHaveLength(2); for (const l of t.lines) { expect(Math.abs(l.C) / Math.hypot(l.A, l.B)).toBeCloseTo(5); expect(l.A * 13 + l.C).toBeCloseTo(0); } expect(C.tangentsFrom(c, { x: 1, y: 0 }).lines).toHaveLength(0); });
});
describe("linear", () => { it("unique / none / infinite", () => { expect(solveLinear(2, 3, 0, 11).result).toEqual({ kind: "unique", x: 4 }); expect(solveLinear(2, 1, 2, 5).result.kind).toBe("none"); expect(solveLinear(2, 1, 2, 1).result.kind).toBe("infinite"); expect(solveLinear(3, 0, 1, 1).result).toEqual({ kind: "unique", x: 0.5 }); }); });
describe("quadratic", () => {
  it("roots by discriminant", () => { expect(Q.roots({ a: 1, b: -5, c: 6 })).toEqual({ kind: "two", r1: 2, r2: 3 }); expect(Q.roots({ a: 1, b: -2, c: 1 })).toEqual({ kind: "one", r: 1 }); expect(Q.roots({ a: 1, b: 0, c: 1 })).toMatchObject({ kind: "complex", im: 1 }); expect(() => Q.roots({ a: 0, b: 1, c: 1 })).toThrow(); });
  it("negative leading coefficient", () => { expect(Q.roots({ a: -1, b: 0, c: 4 })).toEqual({ kind: "two", r1: -2, r2: 2 }); expect(Q.vertex({ a: -1, b: 0, c: 4 }).y).toBe(4); });
  it("vertex, sum/product, factorise", () => { expect(Q.vertex({ a: 1, b: -4, c: 3 })).toEqual({ x: 2, y: -1 }); expect(Q.sumProduct({ a: 2, b: -6, c: 4 })).toEqual({ sum: 3, product: 2 }); const [p, q, r, t] = Q.factorise({ a: 1, b: -5, c: 6 })!; expect([p * r, p * t + q * r, q * t]).toEqual([1, -5, 6]); expect(Q.factorise({ a: 1, b: 0, c: 2 })).toBeNull(); expect(Q.factorise({ a: 2, b: 7, c: 3 })).not.toBeNull(); });
  it("nature", () => { expect(Q.nature({ a: 1, b: 2, c: 1 })).toContain("equal"); expect(Q.nature({ a: 1, b: 1, c: 1 })).toContain("no real"); });
});
describe("counting (exact BigInt)", () => {
  it("factorial, nPr, nCr", () => { expect(K.fact(0)).toBe(1n); expect(K.fact(20)).toBe(2432902008176640000n); expect(K.fact(25)).toBe(15511210043330985984000000n); expect(K.nPr(5, 2)).toBe(20n); expect(K.nCr(52, 5)).toBe(2598960n); expect(K.nCr(100, 50)).toBe(100891344545564193334812497256n); expect(K.nCr(5, 0)).toBe(1n); expect(K.nCr(5, 5)).toBe(1n); });
  it("errors", () => { expect(() => K.nCr(3, 5)).toThrow(); expect(() => K.fact(-1)).toThrow(); expect(() => K.fact(2.5)).toThrow(); });
  it("repetition and identical objects", () => { expect(K.permWithRepetition(3, 4)).toBe(81n); expect(K.combWithRepetition(3, 2)).toBe(6n); expect(K.wordArrangements("MISSISSIPPI")).toBe(34650n); expect(K.starsAndBars(5, 3)).toBe(21n); });
  it("enumeration lists", () => { expect(K.listPermutations(["a", "b", "c"], 2).list).toHaveLength(6); expect(K.listCombinations(["a", "b", "c", "d"], 2).list).toEqual(["ab", "ac", "ad", "bc", "bd", "cd"]); expect(K.listPermutations("abcdefg".split(""), 7).truncated).toBe(true); });
});
describe("gcd / lcm / factors", () => {
  it("basics", () => { expect(G.gcd(48, 18)).toBe(6); expect(G.lcm(4, 6)).toBe(12); expect(G.gcd(0, 5)).toBe(5); expect(G.coprime(8, 15)).toBe(true); });
  it("prime factorisation incl. prime and large", () => { expect(G.primeFactors(360)).toEqual([[2, 3], [3, 2], [5, 1]]); expect(G.primeFactors(97)).toEqual([[97, 1]]); expect(G.primeFactors(999999999989)).toEqual([[999999999989, 1]]); expect(() => G.primeFactors(1)).toThrow(); });
  it("methods agree", () => { const v = G.viaFactors(84, 90), d = G.divisionMethod(84, 90); expect([v.gcd, v.lcm]).toEqual([6, 1260]); expect([d.gcd, d.lcm]).toEqual([6, 1260]); expect(v.gcd * v.lcm).toBe(84 * 90); });
});
describe("euclid", () => {
  it("steps and gcd, either order", () => { expect(E.euclid(252, 105).gcd).toBe(21); expect(E.euclid(105, 252).steps[0]).toEqual({ a: 252, b: 105, q: 2, r: 42 }); expect(E.euclid(7, 7).gcd).toBe(7); expect(() => E.euclid(0, 5)).toThrow(); });
  it("extended euclid satisfies Bezout", () => { for (const [a, b] of [[240, 46], [17, 5], [100, 100], [1, 9]]) { const r = E.extendedEuclid(a, b); expect(a * r.x + b * r.y).toBe(r.g); } });
  it("cuts reproduce the rectangle", () => { const c = E.cuts(21, 8); expect(c.map((x) => x.side)).toEqual([8, 5, 3, 2, 1]); });
});
describe("modular", () => {
  it("negative numbers use the mathematical mod", () => { expect(M.mod(-7, 3)).toBe(2n); expect(M.mod(7, 3)).toBe(1n); expect(M.negativeRep(7, 3)).toBe(-2n); expect(M.negativeRep(6, 3)).toBe(0n); expect(() => M.mod(5, 0)).toThrow(); });
  it("congruence", () => { expect(M.congruent(17, -4, 7)).toBe(true); expect(M.congruent(17, 5, 7)).toBe(false); });
  it("fast exponentiation", () => { expect(M.modPow(2, 10, 1000).value).toBe(24n); expect(M.modPow(7, 0, 13).value).toBe(1n); expect(M.modPow(5, 3, 1).value).toBe(0n); expect(M.modPow(3, 200, 13).value).toBe(BigInt(Number(3n ** 200n % 13n))); expect(M.modPow(123456789, 987654321, 1000000007).value).toBe(652541198n); });
  it("inverse", () => { expect(M.inverse(3, 7)).toBe(5); expect(M.inverse(2, 4)).toBeNull(); });
});
describe("sequences", () => {
  it("AP / GP", () => { expect(S.apNth(2, 3, 10)).toBe(29); expect(S.apSum(2, 3, 10)).toBe(155); expect(S.gpNth(3, 2, 5)).toBe(48); expect(S.gpSum(1, 2, 10)).toBe(1023); expect(S.gpSum(5, 1, 4)).toBe(20); expect(S.gpInfiniteSum(1, 0.5)).toBe(2); expect(S.gpInfiniteSum(1, 1)).toBeNull(); expect(() => S.apNth(1, 1, 0)).toThrow(); });
  it("missing values", () => { expect(S.apFromTerms(3, 7, 8, 22)).toEqual({ a: 1, d: 3 }); const g = S.gpFromTerms(1, 3, 3, 12); expect(g.map((x) => x.r).sort()).toEqual([-2, 2]); expect(S.gpFromTerms(1, 2, 2, 6)[0]).toEqual({ a: 2, r: 3 }); expect(() => S.gpFromTerms(1, 2, 2, 0.0 * 0 - 0 === 0 ? 2 : 2).length).not.toThrow(); expect(() => S.gpFromTerms(1, -1, 3, -4).length).not.toThrow(); expect(() => S.gpFromTerms(1, 1, 3, -4)).toThrow(); });
  it("sigma and telescoping", () => { expect(S.sigma((i) => i * i, 1, 10).sum).toBe(385); expect(() => S.sigma((i) => i, 5, 1)).toThrow(); expect(S.telescope(9).closed).toBeCloseTo(0.9); const s = S.sigma((i) => 1 / (i * (i + 1)), 1, 9).sum; expect(s).toBeCloseTo(0.9); });
});
describe("functions", () => {
  it("transformation substitutes x", () => { const g = F.compileFn(F.transformedExpr("x^2", 2, 1, 3, -1)); expect(g(3)).toBe(-1); expect(g(5)).toBe(7); const r = F.compileFn(F.transformedExpr("abs(x)", -1, 2, 0, 0)); expect(r(-3)).toBe(-6); });
  it("bad expressions raise readable errors", () => { expect(() => F.compileFn("2**")).toThrow(/Cannot read/); });
  it("approximate extrema", () => { const e = F.approxExtrema(F.compileFn("-(x-2)^2+5"), -5, 8); expect(e.max!.x).toBeCloseTo(2, 3); expect(e.max!.y).toBeCloseTo(5, 6); expect(e.min!.y).toBeLessThan(-30); });
});
describe("limits & continuity", () => {
  it("removable: (x^2-1)/(x-1) at 1", () => { const f = F.compileFn("(x^2-1)/(x-1)"); expect(Lim.estimate(f, 1)).toEqual({ kind: "limit", value: 2 }); });
  it("jump and DNE: |x|/x at 0", () => { const v = Lim.estimate(F.compileFn("abs(x)/x"), 0); expect(v.kind).toBe("dne"); });
  it("infinite: 1/x^2 at 0", () => { expect(Lim.estimate(F.compileFn("1/x^2"), 0)).toEqual({ kind: "infinite", sign: 1 }); });
  it("direct substitution: x^2 at 3", () => { expect(Lim.estimate(F.compileFn("x^2"), 3)).toEqual({ kind: "limit", value: 9 }); });
  it("piecewise checker", () => { expect(Lim.checkContinuity("x+1", "3-x", 1, 2).kind).toBe("continuous"); expect(Lim.checkContinuity("x", "x+2", 0, 0).kind).toBe("jump"); expect(Lim.checkContinuity("x^2", "x^2", 0, 1).kind).toBe("removable"); expect(Lim.checkContinuity("x^2", "x^2", 0, null).kind).toBe("undefined"); expect(Lim.checkContinuity("1/x", "1/x", 0, null).kind).toBe("infinite"); });
});
void near;
