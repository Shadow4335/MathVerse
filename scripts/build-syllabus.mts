import fs from "node:fs";
const md = fs.readFileSync("docs/BUILD_PROMPTS.md", "utf8");
const sec = md.split("## Appendix A — Syllabus")[1].split("\n## ")[0];
const slug = (s: string) => s.toLowerCase().replace(/[–—]/g, "-").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const chapters = sec.split("\n").filter((l) => /^\d\d /.test(l)).map((l) => {
  const m = l.match(/^(\d\d) (.+?): (.+)\.$/)!;
  const topics = m[3].split(";").map((t) => t.trim()).filter(Boolean);
  return { id: `ch${m[1]}`, number: Number(m[1]), title: m[2], slug: slug(m[2]), topics: topics.map((t) => ({ id: `ch${m[1]}-${slug(t)}`, title: t, extra: false })) };
});
fs.writeFileSync("content/syllabus.json", JSON.stringify({ chapters }, null, 2));
console.log(chapters.length, "chapters,", chapters.reduce((a, c) => a + c.topics.length, 0), "topics");
