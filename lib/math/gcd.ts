export const gcd = (a: number, b: number): number => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
export const lcm = (a: number, b: number) => (a === 0 || b === 0 ? 0 : Math.abs(a / gcd(a, b) * b));
export function primeFactors(n: number): [number, number][] {
  if (!Number.isInteger(n) || n < 2) throw new Error("Enter an integer ≥ 2."); if (n > 1e12) throw new Error("Number too large (max 10^12).");
  const out: [number, number][] = []; let m = n;
  for (let p = 2; p * p <= m; p += p === 2 ? 1 : 2) { let e = 0; while (m % p === 0) { m /= p; e++; } if (e) out.push([p, e]); }
  if (m > 1) out.push([m, 1]); return out;
}
export const factorTex = (f: [number, number][]) => f.map(([p, e]) => (e > 1 ? `${p}^{${e}}` : `${p}`)).join(" \\times ");
export const isPrime = (n: number) => n >= 2 && primeFactors(n).length === 1 && primeFactors(n)[0][1] === 1;
/** GCD and LCM by prime factorisation: min / max exponents. */
export function viaFactors(a: number, b: number) {
  const fa = new Map(primeFactors(a)), fb = new Map(primeFactors(b)); const primes = [...new Set([...fa.keys(), ...fb.keys()])].sort((x, y) => x - y);
  const rows = primes.map((p) => ({ p, ea: fa.get(p) ?? 0, eb: fb.get(p) ?? 0, min: Math.min(fa.get(p) ?? 0, fb.get(p) ?? 0), max: Math.max(fa.get(p) ?? 0, fb.get(p) ?? 0) }));
  return { rows, gcd: rows.reduce((x, r) => x * r.p ** r.min, 1), lcm: rows.reduce((x, r) => x * r.p ** r.max, 1) };
}
/** Division (ladder) method: divide both by a common prime until none remains. */
export function divisionMethod(a: number, b: number) {
  const rows: { p: number; a: number; b: number }[] = []; let x = a, y = b;
  for (;;) { let p = 0; for (let d = 2; d <= Math.min(x, y); d++) if (x % d === 0 && y % d === 0) { p = d; break; } if (!p) break; rows.push({ p, a: x, b: y }); x /= p; y /= p; }
  const g = rows.reduce((t, r) => t * r.p, 1); return { rows, rest: [x, y] as [number, number], gcd: g, lcm: g * x * y };
}
export const coprime = (a: number, b: number) => gcd(a, b) === 1;
