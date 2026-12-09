import { describe, it, expect } from "vitest";
import { importAll } from "./db";
describe("importAll", () => { it("rejects foreign files", async () => { await expect(importAll({ app: "other" })).rejects.toThrow(); }); });
