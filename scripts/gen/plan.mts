import fs from "node:fs";
import { call, chapters, pad, slug, readJson, writeJson, jsonSchemaOf, STYLE, printTotals, pool, FORCE } from "./common.mts";
import { PlanGen } from "./schemas.mts";
const SYSTEM = `${STYLE}\n\nTASK: plan lessons for one chapter. Group ALL the chapter's syllabus topics into 3-7 lessons in a sensible teaching order. Each topic must appear in exactly one lesson, spelled exactly as given. prerequisites = titles of earlier lessons in this chapter (or []). minutes = realistic reading+practice time.\nOutput schema:\n${jsonSchemaOf(PlanGen)}`;
const plan = readJson<{ chapters: any[] }>("content/plan.json", { chapters: [] });
const ext = fs.existsSync("resources/extracted") ? fs.readdirSync("resources/extracted").map((f) => readJson<any>("resources/extracted/" + f, {})) : [];
await pool(chapters().filter((c) => FORCE || !plan.chapters.some((p) => p.chapter === c.number)), async (c) => {
  const res = ext.filter((e) => (e.chapters ?? []).includes(c.number)).map((e) => `- ${e.title ?? e.name} (${e.docType}): ${(e.topics ?? []).slice(0, 12).join("; ")}`).join("\n") || "(none)";
  const r = await call(`plan:ch${pad(c.number)}`, PlanGen, SYSTEM, `Chapter ${c.number}: ${c.title}\nSyllabus topics:\n${c.topics.map((t) => "- " + t.title).join("\n")}\n\nCollege resources for this chapter:\n${res}`);
  const placed = new Set(r.object.lessons.flatMap((l) => l.topics)); const missing = c.topics.map((t) => t.title).filter((t) => !placed.has(t));
  const lessons = r.object.lessons.map((l) => ({ id: `ch${pad(c.number)}-${slug(l.title)}`, ...l }));
  if (missing.length) { lessons[lessons.length - 1].topics.push(...missing); console.log(`  ch${c.number}: ${missing.length} unplaced topic(s) appended to last lesson`); }
  plan.chapters = plan.chapters.filter((p) => p.chapter !== c.number).concat({ chapter: c.number, generatedBy: r.provider, lessons });
  plan.chapters.sort((a, b) => a.chapter - b.chapter); writeJson("content/plan.json", plan);
  console.log(`plan ch${c.number}: ${lessons.length} lessons via ${r.provider}`);
});
printTotals();
