// gen:all = lessons -> formulas -> verify -> fix -> blind -> content:check -> report, per chapter. Resumable.
import { spawnSync } from "node:child_process";
import { syllabus } from "./common.mts";
const run = (cmd: string, args: string[]) => spawnSync(cmd, args, { stdio: "inherit" }).status === 0;
for (const c of syllabus.chapters) {
  console.log(`\n=== chapter ${c.number}: ${c.title} ===`);
  const a = ["--chapter", String(c.number), ...process.argv.slice(2)];
  if (!run("npx", ["tsx", "scripts/gen/lessons.mts", ...a])) { console.error("lessons step failed (quota?). Rerun later: the run is resumable."); process.exit(1); }
  run("npx", ["tsx", "scripts/gen/formulas.mts", ...a]); run("python3", ["scripts/verify_answers.py"]);
  run("npx", ["tsx", "scripts/gen/fix.mts", ...a]); run("npx", ["tsx", "scripts/gen/blind.mts", ...a]);
}
run("npx", ["tsx", "scripts/content-check.mts"]); run("npx", ["tsx", "scripts/gen/report.mts"]);
