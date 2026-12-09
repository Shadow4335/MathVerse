// Shared setup for gen:* scripts: env, args, throttle, structured call + usage log, retrieval, prefixes.
import fs from "node:fs";
import MiniSearch from "minisearch";
import { z, type ZodType } from "zod";
try { process.loadEnvFile(".env.local"); } catch { /* CI: keys come from the environment */ }
const argv = process.argv.slice(2);
export const arg = (n: string) => { const i = argv.indexOf("--" + n); return i < 0 ? undefined : argv[i + 1]?.startsWith("--") || argv[i + 1] === undefined ? "true" : argv[i + 1]; };
export const FORCE = argv.includes("--force");
export const FORCED_PROVIDER = arg("provider") as "gemini" | "groq" | undefined;
// Content generation defaults to Gemini first: Groq's free tier (~8k tokens/min) is too small for a lesson call.
if (!process.env.AI_PRIMARY_APP) process.env.AI_PRIMARY_APP = process.env.AI_PRIMARY ?? "";
process.env.AI_PRIMARY = process.env.GEN_PRIMARY ?? "gemini";
const provider = await import("../../lib/ai/provider.ts");
export const { configuredProviders } = provider;
export type ProviderName = "gemini" | "groq";

export const syllabus = JSON.parse(fs.readFileSync("content/syllabus.json", "utf8")) as { chapters: { id: string; number: number; title: string; slug: string; topics: { id: string; title: string }[] }[] };
export const pad = (n: number) => String(n).padStart(2, "0");
export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48).replace(/-$/, "");
export const chapters = () => { const c = arg("chapter"); return syllabus.chapters.filter((x) => !c || c === "all" || x.number === Number(c)); };
export const readJson = <T,>(p: string, fb: T): T => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return fb; } };
export const writeJson = (p: string, v: unknown) => { fs.mkdirSync(p.split("/").slice(0, -1).join("/"), { recursive: true }); fs.writeFileSync(p, JSON.stringify(v, null, 1)); };

// ---- throttle: GEN_CONCURRENCY parallel, GEN_RPM call starts per minute ----
const CONC = Number(process.env.GEN_CONCURRENCY ?? 3), RPM = Number(process.env.GEN_RPM ?? 10);
let active = 0, nextStart = 0; const waiters: (() => void)[] = [];
async function slot() {
  while (active >= CONC) await new Promise<void>((r) => waiters.push(r));
  active++; const wait = Math.max(0, nextStart - Date.now()); nextStart = Math.max(Date.now(), nextStart) + 60_000 / RPM; if (wait) await new Promise((r) => setTimeout(r, wait));
}
const release = () => { active--; waiters.shift()?.(); };
export async function pool<T>(items: T[], fn: (x: T) => Promise<void>) {
  const q = [...items]; await Promise.all(Array.from({ length: CONC }, async () => { for (let x; (x = q.shift()) !== undefined; ) await fn(x); }));
}

// ---- structured call with backoff + usage log ----
export const totals: Record<string, { calls: number; input: number; output: number; cached: number }> = {};
export async function call<T>(file: string, schema: ZodType<T>, system: string, prompt: string, opts: { provider?: ProviderName; avoid?: ProviderName } = {}) {
  let delay = 20_000;
  for (let attempt = 0; ; attempt++) {
    await slot();
    try {
      const forced = opts.provider ?? FORCED_PROVIDER;
      // "avoid" = prefer the other model for a second opinion, but fall back (e.g. Groq rejects some JSON schemas).
      const prefer = !forced && opts.avoid ? configuredProviders().find((p: ProviderName) => p !== opts.avoid) : undefined;
      const r = await provider.aiObject({ schema, system, prompt, provider: forced, prefer });
      const t = (totals[r.provider] ??= { calls: 0, input: 0, output: 0, cached: 0 }); t.calls++; t.input += r.usage.input; t.output += r.usage.output; t.cached += r.usage.cached;
      fs.appendFileSync("scripts/gen/usage.log", JSON.stringify({ file, provider: r.provider, model: r.model, input_tokens: r.usage.input, output_tokens: r.usage.output, cached_tokens: r.usage.cached, at: new Date().toISOString() }) + "\n");
      return r;
    } catch (e) {
      const m = String((e as Error).message);
      if (/All AI providers (unavailable|failed)|out of quota/.test(m) || attempt >= 3) throw e;
      console.warn(`  retry ${attempt + 1} (${file}): ${m.slice(0, 120)}`); await new Promise((r) => setTimeout(r, delay)); delay *= 2;
    } finally { release(); }
  }
}
export const printTotals = () => { console.log("token totals:", JSON.stringify(totals)); };

// ---- retrieval over resources/chunks.json ----
type Chunk = { id: string; resourceId: string; pages: [number, number]; text: string };
let ms: MiniSearch<Chunk> | null = null; const chunks = readJson<Chunk[]>("resources/chunks.json", []);
export function retrieve(topics: string[], chapter: number, maxChars = 18_000) {
  if (!chunks.length) return [];
  const ext = fs.existsSync("resources/extracted") ? fs.readdirSync("resources/extracted").map((f) => readJson<any>("resources/extracted/" + f, {})) : [];
  const ids = new Set(ext.filter((e) => (e.chapters ?? []).includes(chapter)).map((e) => e.id));
  ms ??= (() => { const m = new MiniSearch<Chunk>({ fields: ["text"], storeFields: ["resourceId", "pages", "text"] }); m.addAll(chunks); return m; })();
  const hits = ms.search(topics.join(" "), { filter: (r) => ids.size === 0 || ids.has(r.resourceId), prefix: true, fuzzy: 0.15 });
  const out: Chunk[] = []; let n = 0;
  for (const h of hits) { const c = chunks.find((x) => x.id === h.id)!; if (n + c.text.length > maxChars) continue; out.push(c); n += c.text.length; if (n > maxChars * 0.95) break; }
  return out;
}
export function officialFor(chapter: number) {
  if (!fs.existsSync("resources/extracted")) return [];
  return fs.readdirSync("resources/extracted").flatMap((f) => { const e = readJson<any>("resources/extracted/" + f, {}); return (e.chapters ?? []).includes(chapter) ? (e.officialQuestions ?? []).map((q: any) => ({ resourceId: e.id, page: q.page, label: q.label, hasAnswers: !!e.hasAnswers })) : []; });
}
export const pageText = (resourceId: string, page: number) => chunks.filter((c) => c.resourceId === resourceId && c.pages[0] <= page && c.pages[1] >= page).map((c) => c.text).join("\n").slice(0, 3000);

export const jsonSchemaOf = (s: ZodType) => JSON.stringify(z.toJSONSchema(s as never));
export const STYLE = `You write study material for a first-year BTech student (India) who may be weak at maths. Rules:
- Teach from absolute basics, in calm plain language. Every worked-example step has a "why" note.
- Use the college's notation and wording when the supplied source excerpts show it; mark parts taken from college material in "official".
- Maths is Markdown with $...$ and $$...$$ LaTeX. No hand-waving; show intermediate steps.
- NEVER invent college attributions, exam years or "previous-year" labels.
- "verify" fields are SymPy (Python) expressions, no imports: for a question, an expression recomputing the answer FROM THE PROMPT (e.g. solve(x**2-5*x+6, x)); for a QUESTION the expression must evaluate to the ANSWER ITSELF (never "answer minus expected" and never "== answer"); for a worked example or formula example, an expression that evaluates to True or to 0 (check by substitution; you may join checks with the word and, and use ==). Use ** for powers, Rational(a,b) for fractions, oo for infinity.
- canonical answer formats: numeric "12" | "-3/4" | "2*sqrt(3)"; expression in x; set "{2, 3}"; interval SymPy syntax like "Union(Interval.open(-oo, 2), Interval(3, oo))"; tuple "(1, -2)"; mcq = the correct option id; true_false "true"/"false"; explain = free text.
- Return only the requested JSON object.`;
