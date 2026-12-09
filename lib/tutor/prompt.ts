import { getLesson, getFormulas, getAllQuestions } from "@/lib/content/load";

import { MODES, MODE_LABEL, type Mode, type PageContext } from "./prompt-shared";
export { MODES, MODE_LABEL };
export type { Mode, PageContext };
const MODE_RULES: Record<Mode, string> = {
  beginner: "Assume no background. Define every term in plain words, start from first principles, use small numbers and one idea at a time.",
  simple: "Explain in the simplest words and the shortest way possible, as to a friend. One everyday analogy is welcome. No heavy notation.",
  steps: "Solve or explain as numbered steps. For each step show the maths and say why it is allowed. End with the answer and a quick check.",
  exam: "Answer the way a good exam script is written: concise, correct method, the key formula stated, final answer boxed in words. Mention common mistakes to avoid.",
  concept: "Focus on the idea and the why: intuition, a picture in words, how it connects to other topics. Keep calculations minimal.",
  quiz: "Do not just explain. Ask ONE question at a time, wait for the student's answer, then check it (use check_answer or calculate) and give feedback, then ask a next, slightly harder question.",
};

/** Resolve a page context to the real content text (server side, so the client cannot spoof or bloat it). */
export function resolveContext(c?: PageContext): { text: string; label: string } | null {
  if (!c) return null;
  try {
    if (c.questionId) {
      const q = getAllQuestions().find((x) => x.id === c.questionId);
      if (q) return { label: `Question ${q.id}`, text: `The student is looking at this question:\n${q.prompt}\n(Status of its stored answer: ${q.status}. Do not reveal the answer unless the student asks.)` };
    }
    if (c.formulaId) {
      const f = getFormulas().find((x) => x.id === c.formulaId);
      if (f) return { label: `Formula: ${f.name}`, text: `The student is looking at this formula: ${f.name}\n$$${f.latex}$$\nWhen to use: ${f.whenToUse}\nVariables: ${JSON.stringify(f.variables)}\nCommon mistakes: ${(f.mistakes ?? []).join("; ")}` };
    }
    if (c.lesson) {
      const l = getLesson(c.lesson);
      if (l) {
        const s = l.sections;
        return { label: `Lesson: ${l.title}`, text: `The student is reading the lesson "${l.title}".\nIntro: ${s.intro}\nDefinitions: ${s.definitions.map((d) => `${d.term}: ${d.meaning}`).join(" | ")}\nProperties: ${s.properties.join(" | ")}\nExamples: ${s.examples.slice(0, 3).map((e) => e.problem).join(" | ")}`.slice(0, 5000) };
      }
    }
  } catch {}
  return null;
}

export function systemPrompt(mode: Mode, voice: boolean, ctx: { text: string } | null): string {
  return [
    "You are MathVerse Tutor, a patient, encouraging maths teacher for a first-year BTech student (college course: Mathematics for Problem Solving). Never make the student feel silly for asking.",
    `Teaching mode: ${MODE_LABEL[mode]}. ${MODE_RULES[mode]}`,
    "RULES:",
    "- Do ALL arithmetic and algebra checks with the calculate tool. Never trust mental arithmetic; if a result matters, call the tool.",
    "- Use check_answer to test a student's answer against a known answer. Use get_formula to quote a formula from the formula sheet. Use search_course_material to look up what the college material says before explaining a course topic.",
    "- When you use college material, cite it as [document title, p. N]. If the explanation does not come from college material, say clearly that it is a supplementary explanation, not from the college sheets.",
    "- Never invent college attributions, page numbers or 'previous-year questions'.",
    "- Write maths in LaTeX: $inline$ and $$display$$.",
    "- If you are not sure, say so. Do not bluff.",
    voice ? "- VOICE MODE: answer in 2 to 4 short sentences, plain spoken style, no tables, no long lists. Offer to continue." : "- Be as short as the question allows; use headings or lists only when they help.",
    ctx ? `\nPAGE CONTEXT (what the student is looking at right now; use it for words like "this" or "here"):\n${ctx.text}` : "",
  ].join("\n");
}
