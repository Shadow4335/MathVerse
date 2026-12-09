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
console.log(`content:check ${n} items, ${bad} invalid`); process.exit(bad ? 1 : 0);
