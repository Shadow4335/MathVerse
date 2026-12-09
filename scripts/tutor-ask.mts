// Ask the running dev server's /api/tutor a question. Usage: tsx scripts/tutor-ask.mts "<question>" [--mode simple] [--port 3300] [--lesson id]
import { AUTH_COOKIE, authToken } from "../lib/auth";
try { process.loadEnvFile(".env.local"); } catch {}
const a = process.argv.slice(2); const flag = (n: string, d = "") => { const i = a.indexOf("--" + n); return i >= 0 ? a[i + 1] : d; };
const q = a.filter((x, i) => !x.startsWith("--") && !a[i - 1]?.startsWith("--"))[0];
const headers: Record<string, string> = { "content-type": "application/json" };
if (process.env.APP_PASSWORD) headers.cookie = `${AUTH_COOKIE}=${await authToken(process.env.APP_PASSWORD)}`;
const history = flag("history") ? JSON.parse(flag("history")) : [];
const r = await fetch(`http://localhost:${flag("port", "3300")}/api/tutor`, { method: "POST", headers, body: JSON.stringify({ messages: [...history, { role: "user", content: q }], mode: flag("mode", "simple"), voice: flag("voice") === "1", context: flag("lesson") ? { lesson: flag("lesson") } : undefined }) });
console.log(`HTTP ${r.status} provider=${r.headers.get("x-provider")} fallback=${r.headers.get("x-fallback")}`);
console.log((await r.text()).slice(0, Number(flag("max", "1500"))));
