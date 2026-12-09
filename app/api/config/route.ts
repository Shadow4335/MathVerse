import { NextResponse } from "next/server";
// Which features are configured (booleans only; never values).
export const dynamic = "force-dynamic";
export function GET() {
  return NextResponse.json({ gemini: !!process.env.GEMINI_API_KEY, groq: !!process.env.GROQ_API_KEY, groqVision: !!process.env.GROQ_VISION_MODEL, transcribe: !!process.env.GROQ_API_KEY });
}
