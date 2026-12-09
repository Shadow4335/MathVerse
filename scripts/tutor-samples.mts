// Run the 8 Appendix B doubts through /api/tutor and write docs/tutor-samples.md.
// Usage: tsx scripts/tutor-samples.mts <gemini|groq> [--port 3300]   (appends a section to docs/tutor-samples.md)
import fs from "node:fs";
import { AUTH_COOKIE, authToken } from "../lib/auth";
try { process.loadEnvFile(".env.local"); } catch {}
const provider = process.argv[2] as "gemini" | "groq"; const pi = process.argv.indexOf("--port"); const port = pi > 0 ? process.argv[pi + 1] : "3300";
const headers: Record<string, string> = { "content-type": "application/json" };
if (process.env.APP_PASSWORD) headers.cookie = `${AUTH_COOKIE}=${await authToken(process.env.APP_PASSWORD)}`;
type Turn = { role: "user" | "assistant"; content: string };
const ONLY = (process.env.ONLY ?? "").split(",").filter(Boolean).map(Number);
const DOUBTS: { n: number; turns: string[]; mode?: string; skip?: string }[] = [
  { n: 1, turns: ["I don't understand quadratic equations."], mode: "beginner" },
  { n: 2, turns: ["Why do we reverse the inequality sign when multiplying by a negative number?"] },
  { n: 3, turns: ["Explain the Euclidean Algorithm with an example."], mode: "steps" },
  { n: 4, turns: ["How do I know whether to use permutation or combination?"] },
  { n: 5, turns: ["Why is the slope of perpendicular lines the negative reciprocal?"], mode: "concept" },
  { n: 6, turns: ["Solve 2x² − 7x + 3 = 0 step by step.", "Give me another example.", "Explain using a real-life situation."], mode: "steps" },
  { n: 7, turns: ["Explain the change of base formula in simpler words."], mode: "simple" },
  { n: 8, turns: ["Why is this perpendicular?"], skip: "Circles › Tangents lesson not generated yet (only the chapter 12 pilot exists); context resolution is covered by the panel test instead." },
];
let out = `\n## Provider: ${provider}\n\nModel config: ${provider === "gemini" ? process.env.GEMINI_MODEL : process.env.GROQ_MODEL}. Date: ${new Date().toISOString().slice(0, 10)}.\n`;
for (const d of DOUBTS.filter((x) => !ONLY.length || ONLY.includes(x.n))) {
  out += `\n### Doubt ${d.n}${d.mode ? ` (mode: ${d.mode})` : ""}\n`;
  if (d.skip) { out += `\n_Skipped: ${d.skip}_\n`; continue; }
  const hist: Turn[] = [];
  for (const t of d.turns) {
    hist.push({ role: "user", content: t });
    let text = "", note = "";
    for (let attempt = 0; attempt < 3; attempt++) {
      const r = await fetch(`http://localhost:${port}/api/tutor`, { method: "POST", headers, body: JSON.stringify({ messages: hist, mode: d.mode ?? "simple", provider }) });
      if (r.ok) { text = await r.text(); note = `via ${r.headers.get("x-provider")}`; break; }
      const j = await r.json().catch(() => ({})); note = `HTTP ${r.status}: ${(j as { error?: string }).error ?? ""}`;
      await new Promise((s) => setTimeout(s, 20000));
    }
    out += `\n**Student:** ${t}\n\n**Tutor** (${note}):\n\n${text || "_No answer (provider unavailable)._"}\n`;
    hist.push({ role: "assistant", content: text });
    await new Promise((s) => setTimeout(s, 12000));
  }
}
fs.appendFileSync("docs/tutor-samples.md", out);
console.log("written", provider);
