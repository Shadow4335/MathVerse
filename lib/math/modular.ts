/** Mathematical (always non-negative) remainder. */
export const mod = (a: bigint | number, n: bigint | number): bigint => { const N = BigInt(n); if (N <= 0n) throw new Error("Modulus must be positive."); return ((BigInt(a) % N) + N) % N; };
export const negativeRep = (a: bigint | number, n: bigint | number): bigint => { const r = mod(a, n); return r === 0n ? 0n : r - BigInt(n); };
export const congruent = (a: bigint | number, b: bigint | number, n: bigint | number) => mod(a, n) === mod(b, n);
/** Square-and-multiply with a step table. */
export function modPow(base: bigint | number, exp: bigint | number, n: bigint | number) {
  const N = BigInt(n); const e = BigInt(exp); if (e < 0n) throw new Error("Exponent must be non-negative."); if (N <= 0n) throw new Error("Modulus must be positive.");
  let b = mod(base, N), r = 1n % N; const rows: { bit: string; base: bigint; result: bigint }[] = [];
  const bits = e.toString(2).split("").reverse();
  for (const bit of bits) { if (bit === "1") r = (r * b) % N; rows.push({ bit, base: b, result: r }); b = (b * b) % N; }
  return { value: r, rows, binary: e.toString(2) };
}
export function family(a: number, n: number, count = 3) { const r = Number(mod(a, n)); const out: number[] = []; for (let k = -count; k <= count; k++) out.push(r + k * n); return out; }
/** Modular inverse via extended Euclid; null if gcd != 1. */
export function inverse(a: number, n: number): number | null { let [r0, r1, s0, s1] = [Number(mod(a, n)), n, 1, 0]; while (r1) { const q = Math.floor(r0 / r1); [r0, r1] = [r1, r0 - q * r1]; [s0, s1] = [s1, s0 - q * s1]; } return r0 === 1 ? Number(mod(s0, n)) : null; }
