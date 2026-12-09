import fs from "node:fs";
import { call, chapters, pad, readJson, writeJson, jsonSchemaOf, STYLE, printTotals, pool, retrieve, officialFor, pageText, arg, FORCE } from "./common.mts";
import { LessonGen, QuestionGen, LessonSchema, QuestionSchema, dropNulls } from "./schemas.mts";
import { smallLesson, smallQuestions, SMALL, isQuotaError } from "./small.mts";
const LESSON_SYS = `${STYLE}\n\nTASK: write ONE lesson. Cover every listed topic. sections.examples: at least 2 per level (beginner, intermediate, advanced), each step with math + why, each with a SymPy "verify". formulaIds: stable ids like "ch12-quadratic-formula" for every formula the lesson uses. visuals: 0-3 graphs where a picture helps (functions as mathjs expressions in x). official: list which fields (e.g. "intro", "examples.0", "definitions") closely follow the supplied college excerpts, with resourceId and page; leave [] if none. prerequisites/minutes as planned.\nOutput schema:\n${jsonSchemaOf(LessonGen)}`;
const Q_SYS = `${STYLE}\n\nTASK: write the question bank for ONE lesson: at least 9 questions (3 beginner, 3 intermediate, 3 advanced), mixing types (numeric, expression, mcq with per-option explanations, set, interval, tuple, true_false, explain). 1-3 progressive hints each, a full step-by-step solution with "why", formulaIds, a "verify" SymPy expression for everything checkable (null only for explain/proof items). ids: "<lessonId>-q01", "<lessonId>-q02"... similarId points at another question id in the set. Include every supplied OFFICIAL question for these topics verbatim (source.kind "official" with resourceId/page/label) only when the excerpt text clearly contains it; never invent official sources or years. All other questions: source.kind "ai_generated".\nOutput schema:\n${jsonSchemaOf(QuestionGen)}`;
const plan = readJson<{ chapters: { chapter: number; lessons: any[] }[] }>("content/plan.json", { chapters: [] });
const only = arg("lesson"); const jobs: { chapter: number; lesson: any }[] = [];
for (const c of chapters()) for (const l of plan.chapters.find((p) => p.chapter === c.number)?.lessons ?? []) if (!only || only === l.id) jobs.push({ chapter: c.number, lesson: l });
if (!jobs.length) { console.error("No lessons in content/plan.json for this selection. Run gen:plan first."); process.exit(1); }
const levelsOk = (L: any) => ["beginner", "intermediate", "advanced"].every((lv) => L.sections.examples.filter((e: any) => e.level === lv).length >= 2);
/** Never trust "official": keep it only when (resourceId, page) is one of the supplied official question locations. */
const sanitizeSource = (q: any, off: { resourceId: string; page: number }[]) => { if (q.source?.kind === "official" && !off.some((o) => o.resourceId === q.source.resourceId && o.page === q.source.page)) q.source = { kind: "ai_generated" }; return q; };
const valid = (f: string, schema: any, arr = false) => { const j = readJson<any>(f, null); return j && (arr ? Array.isArray(j) && j.length >= 6 && j.every((x: any) => schema.safeParse(x).success) : schema.safeParse(j).success); };
await pool(jobs, async ({ chapter, lesson }) => {
  const lf = `content/lessons/${lesson.id}.json`, qf = `content/questions/${lesson.id}.json`;
  const chunks = retrieve(lesson.topics, chapter, 16_000);
  const excerpts = chunks.map((c) => `[${c.resourceId} p${c.pages[0]}-${c.pages[1]}]\n${c.text}`).join("\n---\n") || "(no college excerpt found: write supplementary content only)";
  if (!arg("questions-only") && (FORCE || !valid(lf, LessonSchema))) {
    const lp = `Chapter ${chapter}. Lesson id: ${lesson.id}\nTitle: ${lesson.title}\nTopics: ${lesson.topics.join("; ")}\nPrerequisites: ${(lesson.prerequisites ?? []).join("; ") || "none"}\nPlanned minutes: ${lesson.minutes}\n\nCOLLEGE SOURCE EXCERPTS:\n${excerpts}`;
    let r: any;
    if (SMALL()) r = await smallLesson({ lesson, chapter, excerpts, file: lf });
    else { try { r = await call(lf, LessonGen, LESSON_SYS, lp); } catch (e) { if (!isQuotaError(e) && !/All AI providers/.test(String((e as Error).message))) throw e; console.log(`  ${lesson.id}: Gemini unavailable, writing in small portions via Groq`); r = await smallLesson({ lesson, chapter, excerpts, file: lf }); } }
    if (!SMALL() && r.provider !== "groq" && !levelsOk(r.object)) { const r2 = await call(lf, LessonGen, LESSON_SYS, lp + "\n\nIMPORTANT: your previous attempt had fewer than 2 worked examples at some level. Provide AT LEAST 2 examples for EACH of beginner, intermediate and advanced (6+ total)."); if (r2.object.sections.examples.length > r.object.sections.examples.length) r = r2; }
    const sources = [...new Map(chunks.map((c) => [c.resourceId, { resourceId: c.resourceId, pages: [] as number[] }])).values()];
    for (const c of chunks) { const s = sources.find((x) => x.resourceId === c.resourceId)!; for (let p = c.pages[0]; p <= c.pages[1]; p++) if (!s.pages.includes(p)) s.pages.push(p); }
    const out = { ...dropNulls(r.object), id: lesson.id, chapter, title: lesson.title, topics: lesson.topics, prerequisites: lesson.prerequisites ?? [], minutes: lesson.minutes, sources, generatedBy: r.provider, model: r.model };
    const chk = LessonSchema.safeParse(out); if (!chk.success) { console.error(`INVALID lesson ${lesson.id}: ${JSON.stringify(chk.error.issues.slice(0, 2))}`); return; }
    writeJson(lf, out); console.log("lesson", lesson.id, "via", r.provider);
  }
  if (FORCE || !valid(qf, QuestionSchema, true)) {
    const off = officialFor(chapter).slice(0, 12); const offTxt = off.map((o) => `[${o.resourceId} p${o.page} ${o.label}]\n${pageText(o.resourceId, o.page)}`).join("\n---\n");
    const qp = `Chapter ${chapter}. Lesson id: ${lesson.id}\nTitle: ${lesson.title}\nTopics: ${lesson.topics.join("; ")}\n\nOFFICIAL QUESTION LOCATIONS (resourceId, page, label) with page text:\n${offTxt || "(none: every question must be source.kind ai_generated)"}\n\nCOLLEGE SOURCE EXCERPTS:\n${excerpts.slice(0, 9000)}`;
    // Force stable ids "<lessonId>-qNN" (models sometimes reuse "chNN-q01" across lessons) and remap similarId.
    const reid = (qs: any[]) => { const m = new Map(qs.map((q, i) => [q.id, `${lesson.id}-q${String(i + 1).padStart(2, "0")}`])); return qs.map((q) => ({ ...q, id: m.get(q.id), similarId: q.similarId ? m.get(q.similarId) : undefined })); };
    const build = (r: any) => reid(dropNulls(r.object).questions.map((q: any) => ({ ...q, prompt: String(q.prompt).replace(/^\s*Official exercise:\s*/i, "") }))).map((q: any) => sanitizeSource({ ...q, verify: q.verify ?? null, chapter, lesson: lesson.id, status: "unverified", generatedBy: r.provider }, off)).filter((q: any) => QuestionSchema.safeParse(q).success);
    let r: any; let good: any[];
    const viaSmall = async () => { const sq = await smallQuestions({ lesson, chapter, excerpts, officialText: offTxt, off, file: qf }); r = { provider: sq.provider }; good = sq.questions; };
    if (SMALL()) await viaSmall();
    else { try { r = await call(qf, QuestionGen, Q_SYS, qp); good = build(r); } catch (e) { if (!isQuotaError(e) && !/All AI providers/.test(String((e as Error).message))) throw e; console.log(`  ${lesson.id}: Gemini unavailable, writing questions in small portions via Groq`); await viaSmall(); } }
    if (r.provider !== "groq" && good!.length < 9) { const r2 = await call(qf, QuestionGen, Q_SYS, qp + `\n\nIMPORTANT: a previous attempt produced only ${good.length} valid questions. Produce 12 complete questions, every field present (verify must be a string, or null only for explain).`); const g2 = build(r2); if (g2.length > good!.length) { r = r2; good = g2; } }
    const qs = good!;
    const bad = qs.filter((q: any) => !QuestionSchema.safeParse(q).success);
    if (bad.length) console.warn(`  ${lesson.id}: ${bad.length} question(s) failed schema and were dropped: ${bad.slice(0, 3).map((q: any) => JSON.stringify(QuestionSchema.safeParse(q).error?.issues[0]?.path) + " " + (QuestionSchema.safeParse(q).error?.issues[0]?.message ?? "")).join(" | ")}`);
    if (good!.length < 6) { console.error(`  ${lesson.id}: only ${good!.length} valid questions; not saved`); return; }
    writeJson(qf, good); console.log("questions", lesson.id, good!.length, "via", r.provider);
  }
});
printTotals();
