// "Small portions" generation for Groq's free tier (~8k tokens/min, per-model daily token cap).
// One lesson becomes ~7 small calls (≈4-6k tokens each) paced ~40 s apart, using Groq JSON mode.
// Used automatically when Gemini is out of quota, or with --small.
import { z } from "zod";
import { call, jsonSchemaOf, STYLE, arg } from "./common.mts";
import { LessonSchema, QuestionGen, QuestionSchema, dropNulls } from "./schemas.mts";

const GAP = Number(process.env.GEN_SMALL_GAP_MS ?? 40_000);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export const SMALL = () => arg("small") === "true";
export const isQuotaError = (e: unknown) => /out of quota|unavailable|per.?day|\bTPD\b|free_tier|exceeded your current quota/i.test(String((e as Error)?.message ?? ""));

/** One small Groq call, paced and retried (schema/validation slips), but never retried on a daily-quota error. */
export async function smallCall<T>(file: string, schema: z.ZodType<T>, system: string, prompt: string) {
  let last: unknown;
  for (let i = 0; i < 3; i++) {
    await sleep(GAP);
    try { return await call(file, schema, system, prompt, { provider: "groq" }); }
    catch (e) { last = e; if (isQuotaError(e)) throw e; console.warn(`  small retry ${i + 1} (${file}): ${String((e as Error).message).slice(0, 110)}`); }
  }
  throw last;
}

const S = LessonSchema.shape.sections.shape;
const PartA = z.object({ intro: S.intro, definitions: S.definitions, properties: S.properties, formulaIds: S.formulaIds, applications: S.applications, mistakes: S.mistakes, examTips: S.examTips, summary: S.summary, official: LessonSchema.shape.official });
const PartEx = z.object({ examples: S.examples });
const LEVELS = ["beginner", "intermediate", "advanced"] as const;

export async function smallLesson(a: { lesson: any; chapter: number; excerpts: string; file: string }) {
  const { lesson, chapter, file } = a; const ex = a.excerpts.slice(0, 3000);
  const head = `Chapter ${chapter}. Lesson id: ${lesson.id}\nTitle: ${lesson.title}\nTopics: ${lesson.topics.join("; ")}\n\nCOLLEGE SOURCE EXCERPTS:\n${ex}`;
  const sysA = `${STYLE}\n\nTASK: write PART 1 of ONE lesson (no worked examples, no graphs yet). Cover every listed topic: intro, definitions, properties, formulaIds (stable ids like "ch12-quadratic-formula" for every formula the lesson uses), applications, common mistakes (with fixes), exam tips, summary. official: which fields closely follow the college excerpts (resourceId, page), [] if none.\nOutput schema:\n${jsonSchemaOf(PartA)}`;
  const A = dropNulls((await smallCall(file, PartA, sysA, head)).object);
  const examples: any[] = []; let r: any;
  for (const lv of LEVELS) {
    const sysE = `${STYLE}\n\nTASK: write EXACTLY 2 worked examples for ONE lesson, both with level "${lv}". Each step has math + why, and each example has a SymPy "verify" (an expression that evaluates to True or 0).\nOutput schema:\n${jsonSchemaOf(PartEx)}`;
    r = await smallCall(file, PartEx, sysE, `${head.slice(0, 2200)}\n\nDefinitions already written: ${A.definitions.map((d: any) => d.term).join(", ")}`);
    examples.push(...dropNulls(r.object).examples.slice(0, 3).map((e: any) => ({ ...e, level: lv })));
  }
  return { object: { ...A, examples, visuals: [] as any[] }, provider: r.provider as string, model: r.model as string };
}

export async function smallQuestions(a: { lesson: any; chapter: number; excerpts: string; officialText: string; off: { resourceId: string; page: number }[]; file: string }) {
  const { lesson, chapter, file, off } = a; const out: any[] = []; let r: any;
  const TYPES: Record<string, string> = { beginner: "numeric, mcq, true_false", intermediate: "expression, mcq, set, interval or tuple (whichever fits the topic)", advanced: "numeric or expression, mcq, explain" };
  const sanitize = (q: any) => { if (q.source?.kind === "official" && !off.some((o) => o.resourceId === q.source.resourceId && o.page === q.source.page)) q.source = { kind: "ai_generated" }; return q; };
  for (let b = 0; b < LEVELS.length; b++) {
    const lv = LEVELS[b];
    const sys = `${STYLE}\n\nTASK: write EXACTLY 3 questions for ONE lesson, all difficulty "${lv}", with different types chosen from: ${TYPES[lv]}. 1-3 progressive hints each, a full step-by-step solution with "why", formulaIds, and a "verify" SymPy expression for everything checkable (null only for explain). ids: "${lesson.id}-q${String(b * 3 + 1).padStart(2, "0")}" to "${lesson.id}-q${String(b * 3 + 3).padStart(2, "0")}". source.kind is "ai_generated" unless a question reproduces a supplied OFFICIAL question verbatim.${b === 0 && a.officialText ? "" : " No official questions are supplied: all must be ai_generated."}\nOutput schema:\n${jsonSchemaOf(QuestionGen)}`;
    const prompt = `Chapter ${chapter}. Lesson id: ${lesson.id}\nTitle: ${lesson.title}\nTopics: ${lesson.topics.join("; ")}\n\n${b === 0 && a.officialText ? `OFFICIAL QUESTIONS (resourceId, page, label) with page text:\n${a.officialText.slice(0, 2500)}\n\n` : ""}COLLEGE SOURCE EXCERPTS:\n${a.excerpts.slice(0, 2500)}\n${out.length ? `\nQuestions already written (do not repeat): ${out.map((q) => q.prompt.slice(0, 60)).join(" | ")}` : ""}`;
    r = await smallCall(file, QuestionGen, sys, prompt);
    for (const q of dropNulls(r.object).questions.slice(0, 3)) out.push({ ...q, difficulty: lv });
  }
  const qs = out.map((q, i) => sanitize({ ...q, id: `${lesson.id}-q${String(i + 1).padStart(2, "0")}`, similarId: undefined, verify: q.verify ?? null, chapter, lesson: lesson.id, status: "unverified", generatedBy: r.provider }));
  return { questions: qs.filter((q) => QuestionSchema.safeParse(q).success), provider: r.provider as string };
}
