// Validates and files content written by a Claude subagent, with the same post-processing as the API generator.
// Usage: tsx scripts/gen/claude-ingest.mts lesson <lessonId> <lesson.json> <questions.json>
//        tsx scripts/gen/claude-ingest.mts formulas <chapterNumber> <formulas.json>
import fs from "node:fs";
import { readJson, writeJson, retrieve, officialFor, pad } from "./common.mts";
import { LessonGen, QuestionGen, LessonSchema, QuestionSchema, FormulaGen, FormulaSchema, dropNulls } from "./schemas.mts";
const [kind, a, b, c] = process.argv.slice(2); const MODEL = "claude-sonnet-5-5";
if (kind === "lesson") {
  const id = a; const plan = readJson<any>("content/plan.json", { chapters: [] });
  const ch = plan.chapters.find((p: any) => p.lessons.some((l: any) => l.id === id)); const lesson = ch?.lessons.find((l: any) => l.id === id);
  if (!ch || !lesson) { console.error("unknown lesson"); process.exit(1); }
  const chapter = ch.chapter;
  const chunks = retrieve(lesson.topics, chapter, 12_000);
  const sources = [...new Map(chunks.map((k) => [k.resourceId, { resourceId: k.resourceId, pages: [] as number[] }])).values()];
  for (const k of chunks) { const s = sources.find((x) => x.resourceId === k.resourceId)!; for (let p = k.pages[0]; p <= k.pages[1]; p++) if (!s.pages.includes(p)) s.pages.push(p); }
  const L = dropNulls(JSON.parse(fs.readFileSync(a === id ? b : a, "utf8")));
  const parsed = LessonGen.safeParse(L); if (!parsed.success) { console.error("LESSON INVALID", JSON.stringify(parsed.error.issues.slice(0, 4))); process.exit(2); }
  const lv = (x: string) => L.sections.examples.filter((e: any) => e.level === x).length;
  if (["beginner", "intermediate", "advanced"].some((x) => lv(x) < 1)) { console.error("LESSON NEEDS >=1 example per level (beginner/intermediate/advanced)"); process.exit(2); }
  const out = { ...L, id, chapter, title: lesson.title, topics: lesson.topics, prerequisites: lesson.prerequisites ?? [], minutes: lesson.minutes, sources, generatedBy: "claude", model: MODEL };
  const chk = LessonSchema.safeParse(out); if (!chk.success) { console.error("LESSON INVALID", JSON.stringify(chk.error.issues.slice(0, 4))); process.exit(2); }
  const Q = dropNulls(JSON.parse(fs.readFileSync(c, "utf8"))); const qs = Array.isArray(Q) ? Q : Q.questions;
  const off = officialFor(chapter);
  const m = new Map<string, string>(qs.map((q: any, i: number) => [q.id, `${id}-q${String(i + 1).padStart(2, "0")}`]));
  const good: any[] = []; const bad: string[] = [];
  for (const q of qs) {
    const x: any = { ...q, id: m.get(q.id), similarId: q.similarId ? m.get(q.similarId) : undefined, prompt: String(q.prompt).replace(/^\s*Official exercise:\s*/i, ""), verify: q.verify ?? null, chapter, lesson: id, status: "unverified", generatedBy: "claude" };
    if (x.source?.kind === "official" && !off.some((o) => o.resourceId === x.source.resourceId && o.page === x.source.page)) x.source = { kind: "ai_generated" };
    const r = QuestionSchema.safeParse(x); if (r.success) good.push(x); else bad.push(`${q.id}: ${JSON.stringify(r.error.issues[0])}`);
  }
  if (bad.length) { console.error("QUESTIONS INVALID:\n" + bad.join("\n")); process.exit(2); }
  const n = (t: string) => good.filter((q) => q.difficulty === t).length;
  if (good.length < 9 || ["beginner", "intermediate", "advanced"].some((t) => n(t) < 3)) { console.error(`NEED >=9 questions, >=3 per difficulty (have ${good.length}: ${n("beginner")}/${n("intermediate")}/${n("advanced")})`); process.exit(2); }
  writeJson(`content/lessons/${id}.json`, out); writeJson(`content/questions/${id}.json`, good); console.log(`OK ${id}: lesson + ${good.length} questions filed`);
} else if (kind === "formulas") {
  const chapter = Number(a); const F = dropNulls(JSON.parse(fs.readFileSync(b, "utf8"))); const arr = Array.isArray(F) ? F : F.formulas;
  const parsed = FormulaGen.safeParse({ formulas: arr }); if (!parsed.success) { console.error("FORMULAS INVALID", JSON.stringify(parsed.error.issues.slice(0, 4))); process.exit(2); }
  const out = arr.map((x: any) => ({ ...x, chapter, status: "unverified", generatedBy: "claude" })).filter((x: any) => FormulaSchema.safeParse(x).success);
  const lessons = fs.readdirSync("content/lessons").map((f) => readJson<any>("content/lessons/" + f, {})).filter((l) => l.chapter === chapter);
  const need = [...new Set(lessons.flatMap((l) => l.sections?.formulaIds ?? []))]; const have = new Set(out.map((x: any) => x.id)); const missing = need.filter((i) => !have.has(i));
  writeJson(`content/formulas/ch${pad(chapter)}.json`, out); console.log(`OK ch${chapter}: ${out.length} formulas filed` + (missing.length ? `; STILL MISSING ids used by lessons: ${missing.join(", ")}` : "; every formula id used by lessons is defined"));
}
process.exit(0);
