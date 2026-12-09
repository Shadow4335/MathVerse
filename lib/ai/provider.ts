// The ONLY module that knows about AI providers. Server-side only.
import { generateText, generateObject, streamText, stepCountIs, APICallError, type ModelMessage, type ToolSet } from "ai";
import type { ZodType } from "zod";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createGroq } from "@ai-sdk/groq";

export type ProviderName = "gemini" | "groq";
export interface AiResult { text: string; provider: ProviderName; fallback: boolean }
export interface AiOptions { system?: string; prompt?: string; messages?: ModelMessage[]; timeoutMs?: number; json?: boolean }

export const aiConfig = () => ({
  gemini: { key: process.env.GEMINI_API_KEY, model: process.env.GEMINI_MODEL || "gemini-3.8-flash" },
  groq: { key: process.env.GROQ_API_KEY, model: process.env.GROQ_MODEL || "openai/gpt-oss-120b" },
});

export function configuredProviders(): ProviderName[] {
  const c = aiConfig();
  const all = [c.gemini.key && "gemini", c.groq.key && "groq"].filter(Boolean) as ProviderName[];
  // AI_PRIMARY (default "gemini") picks which provider is tried first; the other is the fallback.
  return process.env.AI_PRIMARY === "groq" ? all.sort((a) => (a === "groq" ? -1 : 1)) : all;
}

function modelFor(p: ProviderName, modelId?: string) {
  const c = aiConfig();
  if (p === "gemini") return createGoogleGenerativeAI({ apiKey: c.gemini.key })(modelId ?? c.gemini.model);
  return createGroq({ apiKey: c.groq.key })(modelId ?? c.groq.model);
}

/** Fall back on 429, 5xx, timeout, quota, safety. NOT on other 4xx (our own bad request). */
export function shouldFallback(err: unknown): boolean {
  // AI SDK wraps retried failures in RetryError; judge the underlying error.
  const inner = (err as { lastError?: unknown })?.lastError;
  if (inner) return shouldFallback(inner);
  const e = err as { name?: string; message?: string; statusCode?: number; finishReason?: string };
  if (APICallError.isInstance(err)) {
    const s = err.statusCode;
    if (s === 429 || (s !== undefined && s >= 500)) return true;
    if (s === 408) return true;
    if (s !== undefined && s >= 400) return /quota|safety|blocked|resource.?exhausted|rate/i.test(err.message);
    return true; // network-level
  }
  if (e?.name === "TimeoutError" || e?.name === "AbortError") return true;
  return /timeout|timed out|quota|safety|blocked|ECONN|ETIMEDOUT|fetch failed|rate limit|high demand|overloaded|unavailable/i.test(e?.message ?? "");
}

export async function aiGenerate(opts: AiOptions): Promise<AiResult> {
  const order = configuredProviders();
  if (!order.length) throw new Error("Not configured: set GEMINI_API_KEY or GROQ_API_KEY");
  let lastErr: unknown;
  for (let i = 0; i < order.length; i++) {
    const p = order[i];
    try {
      const base = { model: modelFor(p), system: opts.system, abortSignal: AbortSignal.timeout(opts.timeoutMs ?? 90_000), maxRetries: 1 };
      const { text, finishReason } = await generateText(
        opts.messages ? { ...base, messages: opts.messages } : { ...base, prompt: opts.prompt ?? "" },
      );
      if (finishReason === "content-filter") throw new Error("safety blocked");
      return { text, provider: p, fallback: i > 0 };
    } catch (err) {
      lastErr = err;
      if (!shouldFallback(err)) throw err;
    }
  }
  throw new Error("All AI providers unavailable: " + ((lastErr as Error)?.message ?? "unknown"));
}

/** Streaming for /api/tutor. Returns the first provider that starts successfully. */
export async function aiStream(opts: AiOptions) {
  const order = configuredProviders();
  if (!order.length) throw new Error("Not configured: set GEMINI_API_KEY or GROQ_API_KEY");
  let lastErr: unknown;
  for (let i = 0; i < order.length; i++) {
    const p = order[i];
    try {
      const base = { model: modelFor(p), system: opts.system, abortSignal: AbortSignal.timeout(opts.timeoutMs ?? 90_000), maxRetries: 1 };
      const result = streamText(opts.messages ? { ...base, messages: opts.messages } : { ...base, prompt: opts.prompt ?? "" });
      // Force the first chunk so connection errors surface here and can trigger fallback.
      const it = result.textStream[Symbol.asyncIterator]();
      const first = await it.next();
      return { provider: p, fallback: i > 0, first: first.done ? "" : first.value, rest: it };
    } catch (err) {
      lastErr = err;
      if (!shouldFallback(err)) throw err;
    }
  }
  throw new Error("All AI providers unavailable: " + ((lastErr as Error)?.message ?? "unknown"));
}

/** Parse JSON from a model reply (strips code fences). */
export function parseJson<T = unknown>(text: string): T {
  const t = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  const start = Math.min(...["{", "["].map((c) => (t.indexOf(c) < 0 ? Infinity : t.indexOf(c))));
  return JSON.parse(start === Infinity ? t : t.slice(start));
}

// ---- Structured output (content generation) ----
const exhausted = new Set<string>(); // "provider:model" whose daily quota is gone for this process
export interface ObjResult<T> { object: T; provider: ProviderName; model: string; fallback: boolean; usage: { input: number; output: number; cached: number } }
export interface ObjOptions<T> { schema: ZodType<T>; system: string; prompt: string; provider?: ProviderName; /** try this provider first, but fall back to the others */ prefer?: ProviderName; timeoutMs?: number }
const dailyQuota = (e: unknown) => /free_tier|per.?day|\bTPD\b|daily|exceeded your current quota/i.test(String((e as Error)?.message ?? "") + String((e as { lastError?: Error })?.lastError?.message ?? ""));
/** GEMINI_MODEL_POOL (comma list) lets a run move to the next Gemini model when one model's free daily quota is used up (quotas are per model). */
const candidates = (p: ProviderName): string[] => {
  const c = aiConfig();
  if (p === "groq") return [...new Set([c.groq.model, ...(process.env.GROQ_MODEL_POOL ?? "").split(",").map((x) => x.trim()).filter(Boolean)])];
  const pool = (process.env.GEMINI_MODEL_POOL ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  return [...new Set([c.gemini.model, ...pool])];
};

/** generateObject with provider/model fallback. `system` should be a stable shared prefix (implicit caching); put variable content in `prompt`. */
export async function aiObject<T>(o: ObjOptions<T>): Promise<ObjResult<T>> {
  const provs = configuredProviders();
  const ordered = o.provider ? [o.provider] : o.prefer ? [...provs.filter((p) => p === o.prefer), ...provs.filter((p) => p !== o.prefer)] : provs;
  const order = ordered.flatMap((p) => candidates(p).filter((m) => !exhausted.has(`${p}:${m}`)).map((m) => ({ p, m })));
  if (!order.length) throw new Error("All AI providers unavailable or out of quota. Rerun later (the run is resumable).");
  let lastErr: unknown;
  for (let i = 0; i < order.length; i++) {
    const { p, m } = order[i];
    try {
      // Groq: JSON mode (the prompt carries the schema) because its strict mode rejects optional fields; the SDK still validates with zod.
      const providerOptions = p === "groq" ? { groq: { structuredOutputs: false } } : undefined;
      let r: Awaited<ReturnType<typeof generateObject>> | undefined;
      for (let wait = 0; !r; wait++) {
        try { r = await generateObject({ model: modelFor(p, m), schema: o.schema, system: o.system, prompt: o.prompt, providerOptions, abortSignal: AbortSignal.timeout(o.timeoutMs ?? 240_000), maxRetries: 2 }); }
        catch (e) {
          // Per-minute token limit (not daily): wait the time the API asks for, then retry the same model.
          const msg = String((e as Error)?.message ?? "") + String((e as { lastError?: Error })?.lastError?.message ?? "");
          if (wait < 4 && !dailyQuota(e) && /per minute|\bTPM\b|try again in/i.test(msg)) { const sec = Number(msg.match(/try again in ([\d.]+)s/i)?.[1] ?? 30); await new Promise((res) => setTimeout(res, Math.min(70, sec + 3) * 1000)); continue; }
          throw e;
        }
      }
      const u = r.usage as { inputTokens?: number; outputTokens?: number; cachedInputTokens?: number };
      return { object: r.object as T, provider: p, model: m, fallback: i > 0, usage: { input: u.inputTokens ?? 0, output: u.outputTokens ?? 0, cached: u.cachedInputTokens ?? 0 } };
    } catch (err) {
      lastErr = err;
      if (dailyQuota(err)) { exhausted.add(`${p}:${m}`); continue; }
      if (shouldFallback(err) || /schema|validation|parse|No object generated/i.test(String((err as Error).message))) continue;
      throw err;
    }
  }
  throw new Error("All AI providers failed: " + String((lastErr as Error)?.message ?? "unknown").slice(0, 300));
}

// ---- Tutor chat: streaming with tools ----
export interface ChatOptions { system: string; messages: ModelMessage[]; tools?: ToolSet; /** providers allowed, in order (default: Gemini first, then Groq) */ order?: { provider: ProviderName; model?: string }[]; timeoutMs?: number }
export interface ChatStream { provider: ProviderName; fallback: boolean; stream: ReadableStream<Uint8Array> }
/** Marker appended to the text stream when the connection fails after the first token (the UI shows "Connection lost — retry"). */
import { STREAM_ERROR_MARK } from "./marks";
export { STREAM_ERROR_MARK };

/**
 * Streams a tool-using chat reply as plain text. Gemini first; on a retryable error BEFORE the first token it retries once on Groq.
 * A failure mid-stream never switches provider: it ends the stream with STREAM_ERROR_MARK.
 */
export async function aiChat(o: ChatOptions): Promise<ChatStream> {
  const have = new Set(configuredProviders());
  const order = (o.order ?? [{ provider: "gemini" as const }, { provider: "groq" as const }]).filter((x) => have.has(x.provider));
  if (!order.length) throw new Error("No provider available");
  let lastErr: unknown;
  for (let i = 0; i < order.length; i++) {
    const { provider, model } = order[i];
    try {
      const result = streamText({ model: modelFor(provider, model), system: o.system, messages: o.messages, tools: o.tools, stopWhen: stepCountIs(5), abortSignal: AbortSignal.timeout(o.timeoutMs ?? 120_000), maxRetries: 1, onError: () => {} });
      const it = result.fullStream[Symbol.asyncIterator]();
      let pending: string[] = [];
      // Read until the first visible text (or an error / the end), so a failure before any token can fall back.
      for (;;) {
        const n = await it.next();
        if (n.done) break;
        const part = n.value as { type: string; text?: string; error?: unknown };
        if (part.type === "error") throw part.error ?? new Error("stream error");
        if (part.type === "text-delta" && part.text) { pending.push(part.text); break; }
      }
      const enc = new TextEncoder();
      const stream = new ReadableStream<Uint8Array>({
        async start(ctl) {
          try {
            for (const t of pending) ctl.enqueue(enc.encode(t));
            pending = [];
            for (;;) {
              const n = await it.next();
              if (n.done) break;
              const part = n.value as { type: string; text?: string; error?: unknown };
              if (part.type === "error") throw part.error;
              if (part.type === "text-delta" && part.text) ctl.enqueue(enc.encode(part.text));
            }
          } catch { ctl.enqueue(enc.encode(STREAM_ERROR_MARK)); }
          ctl.close();
        },
      });
      return { provider, fallback: i > 0, stream };
    } catch (err) {
      lastErr = err;
      if (!shouldFallback(err) && !/quota/i.test(String((err as Error)?.message))) throw err;
    }
  }
  throw new Error("All AI providers unavailable: " + String((lastErr as Error)?.message ?? "unknown").slice(0, 200));
}
