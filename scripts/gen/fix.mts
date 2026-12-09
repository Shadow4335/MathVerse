// Second-opinion repair of items that failed verification (max 2 rounds), preferring the provider that did NOT write the item.
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { call, readJson, writeJson, jsonSchemaOf, STYLE, printTotals, pool, chapters } from "./common.mts";
import { QuestionFix, QuestionSchema, FormulaFix, FormulaSchema, dropNulls } from "./schemas.mts";
const QSYS = `${STYLE}\n\nTASK: an auto-check (SymPy) disagrees with this question. Decide which part is wrong (prompt, canonical answer, display answer, solution or verify) and return the CORRECTED complete question with the same id. Do not weaken it just to pass: the maths must be right.\nOutput schema:\n${jsonSchemaOf(QuestionFix)}`;
const FSYS = `${STYLE}\n\nTASK: the SymPy check of this formula card's worked example failed. Return the CORRECTED complete card with the same id.\nOutput schema:\n${jsonSchemaOf(FormulaFix)}`;
const chs = new Set(chapters().map((c) => c.number));
for (let round = 1; round <= 2; round++) {
  spawnSync("python3", ["scripts/verify_answers.py"], { stdio: "ignore" });
  const problems = readJson<{ problems: { id: string; detail: string }[] }>("content/verify-report.json", { problems: [] }).problems.filter((p) => !p.id.includes("#"));
  const targets: { id: string; detail: string; file: string; kind: "q" | "f"; item: any }[] = [];
  for (const dir of ["questions", "formulas"]) for (const f of fs.existsSync(`content/${dir}`) ? fs.readdirSync(`content/${dir}`) : []) for (const item of readJson<any[]>(`content/${dir}/${f}`, [])) {
    const p = problems.find((x) => x.id === item.id); if (p && chs.has(item.chapter) && (item.status ?? "unverified") === "unverified") targets.push({ id: item.id, detail: p.detail, file: `content/${dir}/${f}`, kind: dir === "questions" ? "q" : "f", item });
  }
  if (!targets.length) { console.log(`fix round ${round}: nothing to fix`); break; }
  console.log(`fix round ${round}: ${targets.length} item(s)`);
  await pool(targets, async (t) => {
    try {
      const r = await call(`fix:${t.id}`, t.kind === "q" ? QuestionFix : FormulaFix, t.kind === "q" ? QSYS : FSYS, `Check result: ${t.detail}\n\nITEM:\n${JSON.stringify(t.item)}`, { avoid: t.item.generatedBy });
      const fixed = { ...dropNulls(r.object), verify: (r.object as any).verify ?? null, chapter: t.item.chapter, ...(t.kind === "q" ? { lesson: t.item.lesson } : {}), status: "unverified", generatedBy: r.provider, fixedRound: round };
      if (!(t.kind === "q" ? QuestionSchema : FormulaSchema).safeParse(fixed).success) return;
      const all = readJson<any[]>(t.file, []).map((x) => (x.id === t.id ? fixed : x)); writeJson(t.file, all);
    } catch (e) { console.warn("  fix failed", t.id, String((e as Error).message).slice(0, 100)); }
  });
}
spawnSync("python3", ["scripts/verify_answers.py"], { stdio: "ignore" }); printTotals();
