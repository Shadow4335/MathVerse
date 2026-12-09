import { z } from "zod";
// Schemas from docs/CONTENT_SPEC.md §2.
const Md = z.string();
export const Level = z.enum(["beginner", "intermediate", "advanced"]);
export const Status = z.enum(["auto_verified", "official_key", "blind_agreed", "unverified"]);
const Step = z.object({ math: Md, why: Md });

export const GraphSchema = z.object({
  title: z.string(), view: z.tuple([z.number(), z.number(), z.number(), z.number()]),
  functions: z.array(z.object({ expr: z.string(), label: z.string() })).optional(),
  points: z.array(z.object({ x: z.number(), y: z.number(), label: z.string() })).optional(),
  lines: z.array(z.object({ a: z.number(), b: z.number(), c: z.number() })).optional(),
  circles: z.array(z.object({ h: z.number(), k: z.number(), r: z.number() })).optional(),
  segments: z.array(z.tuple([z.tuple([z.number(), z.number()]), z.tuple([z.number(), z.number()])])).optional(),
});

export const LessonSchema = z.object({
  id: z.string(), chapter: z.number().int(), title: z.string(), topics: z.array(z.string()), prerequisites: z.array(z.string()), minutes: z.number(),
  sources: z.array(z.object({ resourceId: z.string(), pages: z.array(z.number()) })),
  sections: z.object({
    intro: Md,
    definitions: z.array(z.object({ term: z.string(), meaning: Md })),
    properties: z.array(Md),
    formulaIds: z.array(z.string()),
    examples: z.array(z.object({ level: Level, problem: Md, steps: z.array(Step), answer: Md, verify: z.string().optional(), verified: z.boolean().optional() })),
    visuals: z.array(GraphSchema),
    applications: z.array(Md),
    mistakes: z.array(z.object({ mistake: Md, fix: Md })),
    examTips: z.array(Md),
    summary: z.array(Md),
  }),
  official: z.array(z.object({ field: z.string(), resourceId: z.string(), page: z.number() })),
});

export const QuestionType = z.enum(["numeric", "expression", "mcq", "multi_select", "interval", "set", "tuple", "true_false", "explain"]);
export const QuestionSchema = z.object({
  id: z.string(), chapter: z.number().int(), lesson: z.string(), topics: z.array(z.string()), type: QuestionType, difficulty: Level,
  source: z.object({ kind: z.enum(["official", "ai_generated", "ai_adapted"]), resourceId: z.string().optional(), page: z.number().optional(), label: z.string().optional() }),
  prompt: Md,
  options: z.array(z.object({ id: z.string(), text: Md, correct: z.boolean(), explanation: Md })).optional(),
  answer: z.object({ display: Md, canonical: z.string(), tolerance: z.number().optional() }),
  hints: z.array(Md).min(1).max(3), formulaIds: z.array(z.string()),
  solution: z.object({ steps: z.array(Step), concept: Md }),
  similarId: z.string().optional(), verify: z.string().nullable(), status: Status,
});

export const FormulaSchema = z.object({
  id: z.string(), chapter: z.number().int(), name: z.string(), latex: z.string(), explanation: Md,
  variables: z.array(z.object({ symbol: z.string(), meaning: z.string() })), conditions: z.array(Md), whenToUse: Md,
  example: z.object({ problem: z.string(), steps: z.array(Md), answer: z.string(), verify: z.string() }),
  mistakes: z.array(Md), status: Status,
});

export const SyllabusSchema = z.object({
  chapters: z.array(z.object({ id: z.string(), number: z.number(), title: z.string(), slug: z.string(), topics: z.array(z.object({ id: z.string(), title: z.string(), extra: z.boolean() })) })),
});
export type Lesson = z.infer<typeof LessonSchema>;
export type Question = z.infer<typeof QuestionSchema>;
export type Formula = z.infer<typeof FormulaSchema>;
export type Syllabus = z.infer<typeof SyllabusSchema>;
