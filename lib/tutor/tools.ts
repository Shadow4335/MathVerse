import { tool } from "ai";
import { z } from "zod";
import { evaluate } from "mathjs";
import { grade, type AnswerType } from "@/lib/grading";
import { getFormulas } from "@/lib/content/load";
import { searchCourse, type Chunk } from "./search";

/** Safe arithmetic through mathjs; the model must use this for every calculation. */
export function calc(expr: string): string {
  if (expr.length > 300) throw new Error("expression too long");
  const r = evaluate(expr);
  return typeof r === "object" && r !== null && "toString" in r ? String(r) : String(r);
}

export function tutorTools(uploads: Chunk[]) {
  return {
    calculate: tool({
      description: "Evaluate a maths expression exactly with mathjs (e.g. '2*(3+4)^2', 'sqrt(16)', 'factorial(5)', 'solve not supported'). Use it for ALL arithmetic.",
      inputSchema: z.object({ expression: z.string().describe("mathjs syntax, e.g. (-7)^2 - 4*2*3") }),
      execute: async ({ expression }) => { try { return { result: calc(expression) }; } catch (e) { return { error: String((e as Error).message).slice(0, 120) }; } },
    }),
    check_answer: tool({
      description: "Check a student's answer against the correct answer.",
      inputSchema: z.object({ type: z.enum(["numeric", "expression", "set", "tuple", "interval", "mcq", "true_false"]), correct: z.string(), student: z.string() }),
      execute: async ({ type, correct, student }) => ({ correct: grade({ type: type as AnswerType, canonical: correct }, student) }),
    }),
    get_formula: tool({
      description: "Look up a formula from the course formula sheet by name or keyword.",
      inputSchema: z.object({ query: z.string() }),
      execute: async ({ query }) => {
        const words = query.toLowerCase().split(/\W+/).filter(Boolean);
        const hits = getFormulas().map((f) => ({ f, s: words.filter((w) => f.name.toLowerCase().includes(w)).length })).filter((x) => x.s).sort((a, b) => b.s - a.s).slice(0, 3);
        return hits.length ? hits.map(({ f }) => ({ name: f.name, latex: f.latex, whenToUse: f.whenToUse, status: f.status })) : { note: "No matching formula in the sheet." };
      },
    }),
    search_course_material: tool({
      description: "Search the college material (and the student's uploads) for a topic. Returns excerpts with document titles and pages for citation.",
      inputSchema: z.object({ query: z.string() }),
      execute: async ({ query }) => { const h = searchCourse(query, uploads); return h.length ? h : { note: "Nothing found in the course material." }; },
    }),
  };
}
