// Generation-time schemas: same shapes as lib/content/schema.ts but with simple array types (Gemini/Groq JSON-schema friendly).
import { z } from "zod";
import { LessonSchema, QuestionSchema, FormulaSchema } from "../../lib/content/schema.ts";
const Graph = z.object({ title: z.string(), view: z.array(z.number()).length(4),
  functions: z.array(z.object({ expr: z.string(), label: z.string() })).nullable(), points: z.array(z.object({ x: z.number(), y: z.number(), label: z.string() })).nullable(),
  lines: z.array(z.object({ a: z.number(), b: z.number(), c: z.number() })).nullable(), circles: z.array(z.object({ h: z.number(), k: z.number(), r: z.number() })).nullable(),
  segments: z.array(z.array(z.array(z.number()))).nullable() });
export const LessonGen = LessonSchema.omit({ id: true, chapter: true, sources: true }).extend({ sections: LessonSchema.shape.sections.extend({ visuals: z.array(Graph) }) });
export const QuestionGen = z.object({ questions: z.array(QuestionSchema.omit({ chapter: true, lesson: true }).extend({ options: QuestionSchema.shape.options.nullable(), similarId: z.string().nullable(), answer: z.object({ display: z.string(), canonical: z.string(), tolerance: z.number().nullable() }), source: z.object({ kind: z.enum(["official", "ai_generated", "ai_adapted"]), resourceId: z.string().nullable(), page: z.number().nullable(), label: z.string().nullable() }) })) });
export const FormulaGen = z.object({ formulas: z.array(FormulaSchema.omit({ chapter: true, status: true })) });
export const PlanGen = z.object({ lessons: z.array(z.object({ title: z.string(), topics: z.array(z.string()), prerequisites: z.array(z.string()), minutes: z.number() })) });
export const QuestionFix = QuestionGen.shape.questions.element;
export const FormulaFix = FormulaSchema.omit({ chapter: true, status: true });
export const BlindAnswer = z.object({ answer: z.string(), reasoning: z.string() });
export { LessonSchema, QuestionSchema, FormulaSchema };
// strip nulls -> undefined so the strict schemas accept the output
export const dropNulls = <T,>(v: T): T => JSON.parse(JSON.stringify(v, (_k, x) => (x === null ? undefined : x)));
