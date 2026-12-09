import fs from "node:fs";
import path from "node:path";
import { SyllabusSchema, LessonSchema, QuestionSchema, FormulaSchema } from "../lib/content/schema.ts";
let bad = 0, n = 0;
const check = (file: string, schema: { safeParse: (x: unknown) => { success: boolean; error?: { issues: unknown[] } } }, label = file) => {
  const r = schema.safeParse(JSON.parse(fs.readFileSync(file, "utf8"))); n++;
  if (!r.success) { bad++; console.error("INVALID", label, JSON.stringify(r.error!.issues.slice(0, 3))); }
};
check("content/syllabus.json", SyllabusSchema);
const each = (dir: string, schema: any, arr = false) => {
  if (!fs.existsSync(dir)) return;
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".json"))) {
    const p = path.join(dir, f);
    if (arr) { const rows = JSON.parse(fs.readFileSync(p, "utf8")); for (const [i, row] of rows.entries()) { n++; const r = schema.safeParse(row); if (!r.success) { bad++; console.error("INVALID", p, i, JSON.stringify(r.error.issues.slice(0, 2))); } } }
    else check(p, schema);
  }
};
each("content/lessons", LessonSchema); each("content/questions", QuestionSchema, true); each("content/formulas", FormulaSchema, true);
console.log(`content:check ${n} items, ${bad} invalid`); if (bad) process.exit(1);

// Duplicate ids break progress tracking: fail loudly.
{ const seen = new Map<string, string>(); let dup = 0;
  for (const [dir, arr] of [["content/lessons", false], ["content/questions", true], ["content/formulas", true]] as const) {
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) { const j = JSON.parse(fs.readFileSync(`${dir}/${f}`, "utf8")); for (const it of arr ? j : [j]) { const k = `${dir}:${it.id}`; if (seen.has(k)) { dup++; console.error(`DUPLICATE id ${it.id} in ${f} and ${seen.get(k)}`); } else seen.set(k, f); } }
  }
  if (dup) { console.error(`${dup} duplicate id(s)`); process.exit(1); } else console.log("no duplicate ids"); }
process.exit(0);
