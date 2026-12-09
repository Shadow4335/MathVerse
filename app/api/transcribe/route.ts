import { NextResponse, type NextRequest } from "next/server";
import { checkLimits } from "@/lib/tutor/limits";
export const runtime = "nodejs";

/** Groq Whisper fallback for browsers without the Web Speech API. Audio comes from MediaRecorder. */
export async function POST(req: NextRequest) {
  const key = process.env.GROQ_API_KEY;
  if (!key) return NextResponse.json({ error: "Not configured: set GROQ_API_KEY" }, { status: 503 });
  const lim = checkLimits();
  if (!lim.ok) return NextResponse.json({ error: lim.why }, { status: lim.status });
  const form = await req.formData();
  const file = form.get("audio");
  if (!(file instanceof Blob) || file.size === 0) return NextResponse.json({ error: "No audio" }, { status: 400 });
  if (file.size > 10 * 1024 * 1024) return NextResponse.json({ error: "Audio over 10 MB" }, { status: 413 });
  const out = new FormData();
  out.append("file", file, "speech.webm");
  out.append("model", process.env.GROQ_WHISPER_MODEL || "whisper-large-v3");
  out.append("language", "en");
  out.append("response_format", "json");
  const r = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", { method: "POST", headers: { authorization: `Bearer ${key}` }, body: out });
  if (!r.ok) return NextResponse.json({ error: `Transcription failed (HTTP ${r.status})` }, { status: 502 });
  const j = (await r.json()) as { text?: string };
  return NextResponse.json({ text: (j.text ?? "").trim() });
}
