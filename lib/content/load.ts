// Server-only content loaders (static JSON in content/).
import fs from "node:fs";
import path from "node:path";
import type { Lesson, Question, Formula } from "./schema";
const C = path.join(process.cwd(), "content");
const readJson = <T,>(p: string, fb: T): T => { try { return JSON.parse(fs.readFileSync(p, "utf8")) as T; } catch { return fb; } };
const dir = (d: string) => { try { return fs.readdirSync(path.join(C, d)).filter((f) => f.endsWith(".json")); } catch { return []; } };

export interface PlanLesson { id: string; title: string; topics: string[]; prerequisites: string[] }
export interface Plan { chapters: { chapter: number; lessons: PlanLesson[] }[] }
export const getPlan = (): Plan => readJson(path.join(C, "plan.json"), { chapters: [] });
export const getLessons = (chapter: number): Lesson[] => dir("lessons").map((f) => readJson<Lesson | null>(path.join(C, "lessons", f), null)).filter((l): l is Lesson => !!l && l.chapter === chapter);
export const getLesson = (id: string): Lesson | null => readJson<Lesson | null>(path.join(C, "lessons", `${id}.json`), null);
export const getQuestions = (lessonId: string): Question[] => readJson<Question[]>(path.join(C, "questions", `${lessonId}.json`), []);
export const getFormulas = (chapter?: number): Formula[] => dir("formulas").flatMap((f) => readJson<Formula[]>(path.join(C, "formulas", f), [])).filter((x) => !chapter || x.chapter === chapter);
export const getAllQuestions = (): Question[] => dir("questions").flatMap((f) => readJson<Question[]>(path.join(C, "questions", f), []));
export const getAllLessons = (): Lesson[] => dir("lessons").map((f) => readJson<Lesson | null>(path.join(C, "lessons", f), null)).filter((l): l is Lesson => !!l);
/** resourceId -> human title, from resources/extracted (ingest output). */
export function getResourceNames(): Record<string, string> {
  const d = path.join(process.cwd(), "resources", "extracted"); const out: Record<string, string> = {};
  try { for (const f of fs.readdirSync(d)) { const j = readJson<{ id?: string; title?: string; name?: string }>(path.join(d, f), {}); if (j.id) out[j.id] = j.title || j.name || j.id; } } catch { /* none yet */ }
  return out;
}
