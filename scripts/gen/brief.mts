// Prints the source context for one planned lesson (college excerpts + official question locations) so a Claude subagent can write it.
// Usage: npx tsx scripts/gen/brief.mts <lessonId>
import { readJson, retrieve, officialFor, pageText } from "./common.mts";
const id = process.argv[2];
const plan = readJson<{ chapters: { chapter: number; lessons: any[] }[] }>("content/plan.json", { chapters: [] });
const c = plan.chapters.find((p) => p.lessons.some((l) => l.id === id)); const lesson = c?.lessons.find((l) => l.id === id);
if (!c || !lesson) { console.error("unknown lesson id"); process.exit(1); }
const chunks = retrieve(lesson.topics, c.chapter, 5_000);
console.log(`Chapter ${c.chapter}. Lesson id: ${lesson.id}\nTitle: ${lesson.title}\nTopics: ${lesson.topics.join("; ")}\nPrerequisites: ${(lesson.prerequisites ?? []).join("; ") || "none"}\nPlanned minutes: ${lesson.minutes}`);
console.log("\nCOLLEGE SOURCE EXCERPTS:\n" + (chunks.map((k) => `[${k.resourceId} p${k.pages[0]}-${k.pages[1]}]\n${k.text}`).join("\n---\n") || "(none found: write supplementary content only)"));
const off = officialFor(c.chapter).slice(0, 4);
console.log("\nOFFICIAL QUESTION LOCATIONS (use source.kind official ONLY if the page text clearly contains the question):\n" + (off.map((o) => `[${o.resourceId} p${o.page} ${o.label}]\n${pageText(o.resourceId, o.page).slice(0, 600)}`).join("\n---\n") || "(none: every question is ai_generated)"));
