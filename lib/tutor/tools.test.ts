import { describe, it, expect } from "vitest";
import { calc } from "./tools";
import { checkLimits } from "./limits";
describe("tutor tools", () => {
  it("calc exact", () => { expect(calc("(-7)^2 - 4*2*3")).toBe("25"); expect(calc("sqrt(16)")).toBe("4"); expect(calc("factorial(5)")).toBe("120"); });
  it("calc rejects junk", () => { expect(() => calc("x".repeat(400))).toThrow(); });
  it("rate limit trips at 20/min", () => { const t = 1e12; let last; for (let i = 0; i < 21; i++) last = checkLimits(t + i); expect(last).toMatchObject({ ok: false, status: 429 }); expect(checkLimits(t + 120_000).ok).toBe(true); });
});
