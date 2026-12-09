// Lists provider models and writes chosen ids to .env.example (never prints keys).
import fs from "node:fs";
try { process.loadEnvFile(".env.local"); } catch { /* CI: keys come from the environment */ }
const gem = await (await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key=" + process.env.GEMINI_API_KEY)).json();
const flash = (gem.models as { name: string; supportedGenerationMethods?: string[] }[])
  .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
  .map((m) => m.name.replace("models/", ""))
  .filter((n) => /^gemini-\d+(\.\d+)?-flash$/.test(n)) // stable: no preview/lite/tts/image/latest
  .sort((a, b) => parseFloat(b.split("-")[1]) - parseFloat(a.split("-")[1]));
const groq = await (await fetch("https://api.groq.com/openai/v1/models", { headers: { Authorization: "Bearer " + process.env.GROQ_API_KEY } })).json();
const ids: string[] = groq.data.map((m: { id: string }) => m.id);
const vision = ids.find((i) => /vision|llama-4|scout|maverick/i.test(i)) ?? "";
const whisper = ids.includes("whisper-large-v3-turbo") ? "whisper-large-v3-turbo" : "whisper-large-v3";
const out = { GEMINI_MODEL: flash[0], GROQ_MODEL: "openai/gpt-oss-120b", GROQ_VISION_MODEL: vision, GROQ_WHISPER_MODEL: whisper };
console.log(JSON.stringify(out, null, 1));
fs.writeFileSync(".env.example", `GEMINI_API_KEY=
GEMINI_MODEL=${out.GEMINI_MODEL}
GROQ_API_KEY=
GROQ_MODEL=${out.GROQ_MODEL}
GROQ_VISION_MODEL=${out.GROQ_VISION_MODEL}
GROQ_WHISPER_MODEL=${out.GROQ_WHISPER_MODEL}
APP_PASSWORD=
DAILY_REQUEST_LIMIT=500
GEN_CONCURRENCY=3
GEN_RPM=10
`);
