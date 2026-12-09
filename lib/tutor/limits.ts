// In-memory limits (per server instance). On serverless each instance counts separately, so the daily cap is best-effort.
const hits: number[] = [];
let day = ""; let count = 0;
export function checkLimits(now = Date.now()): { ok: true } | { ok: false; why: string; status: number } {
  const perMin = 20;
  while (hits.length && now - hits[0] > 60_000) hits.shift();
  if (hits.length >= perMin) return { ok: false, why: "Rate limit: 20 requests per minute. Wait a moment.", status: 429 };
  const d = new Date(now + 5.5 * 3600_000).toISOString().slice(0, 10);
  if (d !== day) { day = d; count = 0; }
  const cap = Number(process.env.DAILY_REQUEST_LIMIT || 300);
  if (count >= cap) return { ok: false, why: `Daily limit of ${cap} tutor requests reached. It resets at midnight IST.`, status: 429 };
  hits.push(now); count++;
  return { ok: true };
}
