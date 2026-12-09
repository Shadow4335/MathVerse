import { evaluate } from "mathjs";
import type { Ctx, FieldDef } from "./types";
import { ValidationError } from "@/lib/math/format";
const toNum = (raw: string, label: string): number => {
  if (raw.trim() === "") throw new ValidationError(`${label}: enter a value.`);
  try { const v = evaluate(raw.replace(/π/g, "pi").replace(/−/g, "-"), { pi: Math.PI, e: Math.E }); const n = typeof v === "number" ? v : Number(v?.valueOf?.()); if (!Number.isFinite(n)) throw new Error(); return n; }
  catch { throw new ValidationError(`${label}: "${raw}" is not a number (fractions like 1/2 are fine).`); }
};
/** Validation helpers: every failure becomes a readable message naming the field. */
export function makeCtx(fields: FieldDef[], values: Record<string, string>): Ctx {
  const f = (k: string) => fields.find((x) => x.key === k)!; const raw = (k: string) => values[k] ?? f(k)?.def ?? "";
  const num = (k: string) => { const n = toNum(raw(k), f(k).label); const d = f(k); if (d.min !== undefined && n < d.min) throw new ValidationError(`${d.label} must be at least ${d.min}.`); if (d.max !== undefined && n > d.max) throw new ValidationError(`${d.label} must be at most ${d.max}.`); return n; };
  return { raw, num, str: (k) => raw(k).trim(), opt: (k) => (raw(k).trim() === "" ? null : num(k)),
    int: (k) => { const n = num(k); if (!Number.isInteger(n)) throw new ValidationError(`${f(k).label} must be a whole number.`); return n; } };
}
