// Build-time MiniSearch index over chapters + topics (+ lessons/formulas when they exist) -> public/search-index.json
import fs from "node:fs";
import MiniSearch from "minisearch";
const syl = JSON.parse(fs.readFileSync("content/syllabus.json", "utf8"));
const docs: { id: string; title: string; kind: string; href: string; text: string }[] = [];
for (const c of syl.chapters) {
  docs.push({ id: `chapter:${c.id}`, title: `${String(c.number).padStart(2, "0")} ${c.title}`, kind: "Chapter", href: `/chapters/${c.slug}`, text: c.topics.map((t: any) => t.title).join(" ") });
  for (const t of c.topics) docs.push({ id: `topic:${t.id}`, title: t.title, kind: "Topic", href: `/chapters/${c.slug}`, text: c.title });
}
for (const [dir, kind, href] of [["content/formulas", "Formula", "/formulas"]] as const) {
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir)) for (const r of JSON.parse(fs.readFileSync(`${dir}/${f}`, "utf8"))) docs.push({ id: `formula:${r.id}`, title: r.name, kind, href, text: r.explanation ?? "" });
}
if (fs.existsSync("content/lessons")) for (const f of fs.readdirSync("content/lessons")) { const l = JSON.parse(fs.readFileSync(`content/lessons/${f}`, "utf8")); const ch = syl.chapters.find((c: any) => c.number === l.chapter); if (ch) docs.push({ id: `lesson:${l.id}`, title: l.title, kind: "Lesson", href: `/chapters/${ch.slug}/${l.id}`, text: l.topics.join(" ") + " " + l.sections.intro.slice(0, 300) }); }
const ms = new MiniSearch({ fields: ["title", "text"], storeFields: ["title", "kind", "href"] });
ms.addAll(docs);
fs.writeFileSync("public/search-index.json", JSON.stringify(ms));
console.log("search index:", docs.length, "docs");
