import fs from "node:fs";
import { call, chapters, pad, readJson, writeJson, jsonSchemaOf, STYLE, printTotals, pool, FORCE } from "./common.mts";
import { FormulaGen, FormulaSchema, dropNulls } from "./schemas.mts";
const SYS = `${STYLE}\n\nTASK: write formula cards. For EACH requested formula id produce one card: name, latex (KaTeX), explanation from basics, variables with meanings, conditions (when it is valid), whenToUse, ONE worked example (problem, steps[], answer, and a SymPy "verify" evaluating to True or 0 that checks the example), common mistakes. Keep ids exactly as requested.\nOutput schema:\n${jsonSchemaOf(FormulaGen)}`;
await pool(chapters(), async (c) => {
  const f = `content/formulas/ch${pad(c.number)}.json`; if (!FORCE && readJson<any[]>(f, []).length) return;
  const lessons = fs.existsSync("content/lessons") ? fs.readdirSync("content/lessons").map((x) => readJson<any>("content/lessons/" + x, {})).filter((l) => l.chapter === c.number) : [];
  const ids = [...new Set(lessons.flatMap((l) => l.sections?.formulaIds ?? []))] as string[]; if (!ids.length) { console.log(`formulas ch${c.number}: no formula ids in lessons, skipped`); return; }
  const ctx = lessons.map((l) => `Lesson ${l.title}: ${l.sections.formulaIds.join(", ")}`).join("\n");
  const r = await call(f, FormulaGen, SYS, `Chapter ${c.number}: ${c.title}\nRequested formula ids:\n${ids.join("\n")}\n\nWhere they are used:\n${ctx}`);
  const out = dropNulls(r.object).formulas.map((x: any) => ({ ...x, chapter: c.number, status: "unverified", generatedBy: r.provider })).filter((x: any) => { const ok = FormulaSchema.safeParse(x).success; if (!ok) console.warn("  dropped invalid formula", x.id); return ok; });
  writeJson(f, out); console.log(`formulas ch${c.number}: ${out.length}/${ids.length} via ${r.provider}`);
});
printTotals();
