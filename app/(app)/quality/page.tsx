import fs from "node:fs";
import path from "node:path";
import { HandTitle } from "@/components/ui/HandTitle";
import { OffsetCard } from "@/components/ui/OffsetCard";
import { Badge } from "@/components/ui/Badge";
import { contentStats } from "@/lib/content/stats";

/* eslint-disable @typescript-eslint/no-explicit-any */
export const dynamic = "force-dynamic";
const load = (): any => { try { return JSON.parse(fs.readFileSync(path.join(process.cwd(), "content", "quality.json"), "utf8")); } catch { return null; } };

export default function Quality() {
  const q = load();
  if (q) Object.assign(q, contentStats()); // content counts are always live; tests/config/manual come from the last `npm run quality`
  if (!q) return (<div><HandTitle className="text-5xl">Quality</HandTitle><p className="mt-4">No report yet. Run <code>npm run quality</code>.</p></div>);
  const th = "border-b-2 border-indigo px-2 py-1 text-left font-label";
  const td = "border-b border-indigo/30 px-2 py-1";
  return (
    <div className="space-y-8">
      <HandTitle className="text-5xl">Quality</HandTitle>
      <p className="text-sm opacity-70">Generated {q.generatedAt.slice(0, 10)} by <code>npm run quality</code> from real data. Nothing is listed as working unless a check ran.</p>

      <section className="space-y-2"><h2 className="font-display text-3xl">Content: {q.totals.chaptersWithContent} of {q.totals.chapters} chapters</h2>
        <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-sm"><thead><tr>{["Chapter", "Lessons", "Questions", "Verified a/o/b", "Unverified", "Formulas ✓", "Examples ✓"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
          <tbody>{q.chapters.map((c: any) => (<tr key={c.number} className={c.lessons ? "" : "opacity-70"}><td className={td}>{String(c.number).padStart(2, "0")} {c.title}</td><td className={td}>{c.lessons}</td><td className={td}>{c.questions}</td><td className={td}>{c.auto_verified}/{c.official_key}/{c.blind_agreed}</td><td className={td}>{c.unverified}</td><td className={td}>{c.formulasVerified}/{c.formulas}</td><td className={td}>{c.examplesVerified}/{c.examples}</td></tr>))}</tbody></table></div>
        <details><summary className="font-label cursor-pointer">Unverified questions ({q.unverified.length}): badged and excluded from exams</summary>
          <ul className="ml-5 mt-2 list-disc text-sm">{q.unverified.map((u: any) => <li key={u.id}><code>{u.id}</code> ({u.type}): {u.reason}</li>)}</ul></details>
      </section>

      <section className="space-y-2"><h2 className="font-display text-3xl">Tools and tests (live run)</h2>
        <OffsetCard fill="sage" className="space-y-1 p-3">{q.tests.map((t: any) => (<div key={t.feature} className="flex items-center gap-2"><Badge kind={t.failed ? "unverified" : "verified"}>{t.failed ? `${t.failed} failing` : `${t.passed} passed`}</Badge><span>{t.feature}</span></div>))}</OffsetCard>
        <p className="text-sm">Browser smoke (Playwright, {q.manual.e2e?.ranAt}), {q.manual.e2e?.projects?.join(" and ")}: full flow <strong>{q.manual.e2e?.flow}</strong>, route crawl <strong>{q.manual.e2e?.crawl}</strong>. {q.manual.e2e?.note}</p>
      </section>

      <section className="space-y-2"><h2 className="font-display text-3xl">Voice</h2>
        <OffsetCard fill="butter" className="p-3">Status: <strong>{q.manual.voice?.status}</strong>. Checklist: <code>{q.manual.voice?.checklist}</code>. This changes only after the manual Chrome run is reported.</OffsetCard></section>

      <section className="space-y-2"><h2 className="font-display text-3xl">Needs configuration</h2>
        <table className="w-full text-sm"><thead><tr><th className={th}>Feature</th><th className={th}>Needs</th><th className={th}>Here</th></tr></thead><tbody>{q.config.map((c: any) => (<tr key={c.feature}><td className={td}>{c.feature}</td><td className={td}><code>{c.needs}</code></td><td className={td}>{c.ok ? "configured" : "Not configured"}</td></tr>))}</tbody></table>
        <p className="text-xs opacity-60">Shows set or not set only; values are never displayed. The state shown is from when the report was generated.</p></section>

      <section className="space-y-2"><h2 className="font-display text-3xl">Built but not verified</h2><ul className="ml-5 list-disc">{(q.manual.manual ?? []).map((m: any) => <li key={m.feature}>{m.feature}: {m.status}</li>)}</ul></section>
      <section className="space-y-2"><h2 className="font-display text-3xl">Known gaps</h2><ul className="ml-5 list-disc">{(q.manual.gaps ?? []).map((g: string) => <li key={g}>{g}</li>)}</ul></section>
    </div>
  );
}
