import { NextResponse, type NextRequest } from "next/server";
import type { ModelMessage } from "ai";
import { aiConfig, aiChat, configuredProviders } from "@/lib/ai/provider";
import { MODES, resolveContext, systemPrompt, type Mode, type PageContext } from "@/lib/tutor/prompt";
import { tutorTools } from "@/lib/tutor/tools";
import { checkLimits } from "@/lib/tutor/limits";
import type { Chunk } from "@/lib/tutor/search";

export const runtime = "nodejs";
export const maxDuration = 120;

interface Body { provider?: "gemini" | "groq"; messages: { role: "user" | "assistant"; content: string; images?: string[] }[]; mode?: Mode; voice?: boolean; context?: PageContext; uploadChunks?: Chunk[] }
const MAX_IMG = 5 * 1024 * 1024;

export async function POST(req: NextRequest) {
  const have = new Set(configuredProviders());
  if (!have.size) return NextResponse.json({ error: "Not configured: set GEMINI_API_KEY or GROQ_API_KEY", gemini: false, groq: false }, { status: 503 });
  let body: Body;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Bad request" }, { status: 400 }); }
  if (!Array.isArray(body.messages) || !body.messages.length) return NextResponse.json({ error: "No messages" }, { status: 400 });
  const lim = checkLimits();
  if (!lim.ok) return NextResponse.json({ error: lim.why }, { status: lim.status });

  const mode: Mode = MODES.includes(body.mode as Mode) ? (body.mode as Mode) : "simple";
  const hasImage = body.messages.some((m) => m.images?.length);
  const visionGroq = process.env.GROQ_VISION_MODEL;
  // Images go to Gemini; Groq only if a vision model is configured.
  const order: { provider: "gemini" | "groq"; model?: string }[] = hasImage
    ? [{ provider: "gemini" as const }, ...(visionGroq ? [{ provider: "groq" as const, model: visionGroq }] : [])]
    : [{ provider: "gemini" as const }, { provider: "groq" as const }];
  // Optional override (testing): force one provider, no fallback.
  if (body.provider === "gemini" || body.provider === "groq") { order.length = 0; order.push({ provider: body.provider }); }
  if (hasImage && !order.some((o) => have.has(o.provider))) return NextResponse.json({ error: "Image questions need Gemini right now; type the question instead." }, { status: 503 });

  const messages: ModelMessage[] = [];
  for (const m of body.messages.slice(-20)) {
    if (m.role === "assistant") { messages.push({ role: "assistant", content: m.content.slice(0, 8000) }); continue; }
    const parts: Extract<ModelMessage, { role: "user" }>["content"] = [{ type: "text", text: m.content.slice(0, 8000) }];
    for (const img of m.images ?? []) {
      const b64 = img.replace(/^data:[^;]+;base64,/, "");
      if (b64.length * 0.75 > MAX_IMG) return NextResponse.json({ error: "Image is over 5 MB." }, { status: 413 });
      (parts as unknown[]).push({ type: "image", image: b64, mediaType: img.match(/^data:([^;]+);/)?.[1] ?? "image/jpeg" });
    }
    messages.push({ role: "user", content: parts });
  }

  const ctx = resolveContext(body.context);
  try {
    const r = await aiChat({ system: systemPrompt(mode, !!body.voice, ctx), messages, tools: tutorTools((body.uploadChunks ?? []).slice(0, 600)), order });
    return new Response(r.stream, { headers: { "content-type": "text/plain; charset=utf-8", "x-provider": r.provider, "x-fallback": String(r.fallback), "x-model": r.provider === "gemini" ? aiConfig().gemini.model : aiConfig().groq.model, "cache-control": "no-store" } });
  } catch (e) {
    const msg = hasImage && !visionGroq ? "Image questions need Gemini right now; type the question instead." : "Both AI providers are unavailable right now. Try again in a minute.";
    return NextResponse.json({ error: msg, detail: String((e as Error).message).slice(0, 160) }, { status: 503 });
  }
}
