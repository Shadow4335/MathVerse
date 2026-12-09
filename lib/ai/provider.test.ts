import { describe, it, expect } from "vitest";
import { APICallError } from "ai";
import { shouldFallback, parseJson } from "./provider";
const err = (statusCode: number, message = "x") => new APICallError({ message, url: "u", requestBodyValues: {}, statusCode });
describe("shouldFallback", () => {
  it("falls back on 429 and 5xx", () => { expect(shouldFallback(err(429))).toBe(true); expect(shouldFallback(err(503))).toBe(true); });
  it("does not fall back on our own 400", () => { expect(shouldFallback(err(400, "bad request"))).toBe(false); expect(shouldFallback(err(404))).toBe(false); });
  it("falls back on quota/timeout text", () => { expect(shouldFallback(new Error("request timed out"))).toBe(true); expect(shouldFallback(err(403, "quota exceeded"))).toBe(true); });
});
describe("parseJson", () => { it("strips fences", () => expect(parseJson('```json\n{"a":1}\n```')).toEqual({ a: 1 })); });
