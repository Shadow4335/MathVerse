"use client";
import { db } from "@/lib/store/db";
import { STREAM_ERROR_MARK } from "@/lib/ai/marks";
import type { Mode, PageContext } from "./prompt-shared";

export interface AskArgs { messages: { role: "user" | "assistant"; content: string; images?: string[] }[]; mode: Mode; voice: boolean; context?: PageContext; signal?: AbortSignal; onText: (t: string) => void }
export interface AskResult { ok: boolean; provider?: string; fallback?: boolean; lost?: boolean; error?: string; missing?: { gemini: boolean; groq: boolean }; text: string }

/** Stream a tutor reply. Uploaded-document chunks go along so search_course_material can use them. */
export async function askTutor(a: AskArgs): Promise<AskResult> {
  const uploadChunks = (await db.uploadChunks.limit(600).toArray()).map((c) => ({ id: c.id, resourceId: c.resourceId, title: c.title, pages: c.pages, text: c.text }));
  let r: Response;
  try { r = await fetch("/api/tutor", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ messages: a.messages, mode: a.mode, voice: a.voice, context: a.context, uploadChunks }), signal: a.signal }); }
  catch (e) { return { ok: false, error: (e as Error).name === "AbortError" ? "Stopped." : "Could not reach the server.", text: "" }; }
  if (!r.ok) {
    const j = await r.json().catch(() => ({} as { error?: string; gemini?: boolean; groq?: boolean }));
    return { ok: false, error: j.error ?? `Server error ${r.status}`, missing: j.gemini === false && j.groq === false ? { gemini: false, groq: false } : undefined, text: "" };
  }
  const provider = r.headers.get("x-provider") ?? undefined; const fallback = r.headers.get("x-fallback") === "true";
  const rd = r.body!.getReader(); const dec = new TextDecoder(); let text = ""; let lost = false;
  try {
    for (;;) {
      const { done, value } = await rd.read(); if (done) break;
      text += dec.decode(value, { stream: true });
      const i = text.indexOf(STREAM_ERROR_MARK); if (i >= 0) { text = text.slice(0, i); lost = true; }
      a.onText(text);
    }
  } catch { lost = true; }
  return { ok: !lost, lost, provider, fallback, text };
}

/** Models sometimes use \( \) and \[ \]; the renderer wants $ and $$. */
export const normalizeMd = (s: string) => s.replace(/\\\[([\s\S]+?)\\\]/g, (_m, t) => `$$${t}$$`).replace(/\\\(([\s\S]+?)\\\)/g, (_m, t) => `$${t}$`);

export const CHIPS: { label: string; prompt: string }[] = [
  { label: "Explain again differently", prompt: "Explain that again, but in a completely different way." },
  { label: "Simpler", prompt: "Make that simpler. Pretend I am new to this." },
  { label: "Another example", prompt: "Give me another worked example." },
  { label: "Real-life", prompt: "Explain it using a real-life situation." },
  { label: "Why this formula?", prompt: "Why does this formula work? Where does it come from?" },
  { label: "Quiz me", prompt: "Quiz me on this, one question at a time." },
  { label: "Check my answer", prompt: "I will type my answer next. Check it step by step and tell me where I went wrong, if anywhere." },
];
