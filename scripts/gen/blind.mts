// Blind second opinion for unverified items with no SymPy check: a different model answers from the prompt alone.
import fs from "node:fs";
import { call, readJson, writeJson, jsonSchemaOf, STYLE, printTotals, pool, chapters } from "./common.mts";
import { BlindAnswer } from "./schemas.mts";
import { grade } from "../../lib/grading/index.ts";
const SYS = `You are a careful maths student. Answer the question using ONLY the prompt (and options if any). Reply in the requested canonical format: numeric "12"/"-3/4"; expression in x; set "{2, 3}"; interval like "(-inf, 2) U [3, inf)"; tuple "(1, -2)"; for mcq reply with the option id only; true_false "true"/"false". Briefly reason first.\nOutput schema:\n${jsonSchemaOf(BlindAnswer)}`;
const chs = new Set(chapters().map((c) => c.number));
const files = fs.existsSync("content/questions") ? fs.readdirSync("content/questions") : [];
let agreed = 0, disagreed = 0, skipped = 0;
await pool(files, async (f) => {
  const path = `content/questions/${f}`; const qs = readJson<any[]>(path, []); let changed = false;
  for (const q of qs) {
    if (!chs.has(q.chapter) || q.status !== "unverified" || q.verify) continue;
    if (q.type === "explain" || q.type === "multi_select") { skipped++; continue; } // free text cannot be matched mechanically
    const opts = (q.options ?? []).map((o: any) => `${o.id}) ${o.text}`).join("\n");
    try {
      const r = await call(`blind:${q.id}`, BlindAnswer, SYS, `Type: ${q.type}\nQuestion: ${q.prompt}\n${opts}`, { avoid: q.generatedBy });
      const ok = grade({ type: q.type, canonical: q.answer.canonical, tolerance: q.answer.tolerance ?? undefined }, r.object.answer);
      if (ok) { q.status = "blind_agreed"; q.blindBy = r.provider; changed = true; agreed++; } else disagreed++;
    } catch (e) { console.warn("  blind failed", q.id, String((e as Error).message).slice(0, 100)); }
  }
  if (changed) writeJson(path, qs);
});
console.log(`blind: agreed ${agreed}, disagreed ${disagreed}, skipped(explain/multi_select) ${skipped}`); printTotals();
