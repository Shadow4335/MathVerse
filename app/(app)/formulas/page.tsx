import { getFormulas } from "@/lib/content/load";
import syllabus from "@/content/syllabus.json";
import { FormulaCard } from "@/components/content/FormulaCard";
import { HandTitle } from "@/components/ui/HandTitle";
import { Empty } from "@/components/ui/Empty";
export const dynamic = "force-dynamic";
export default function Formulas() {
  const all = getFormulas();
  if (!all.length) return <Empty title="NO FORMULAS YET" note="Formulas appear here after `npm run gen:formulas` has run." />;
  return (
    <div className="space-y-10">
      <HandTitle className="text-5xl">Formulas</HandTitle>
      {syllabus.chapters.map((c) => { const fs = all.filter((f) => f.chapter === c.number); return fs.length ? (
        <section key={c.id} className="space-y-4"><h2 className="font-display text-3xl">{`${String(c.number).padStart(2, "0")} ${c.title}`}</h2><div className="grid gap-6 lg:grid-cols-2">{fs.map((f) => <FormulaCard key={f.id} f={f} />)}</div></section>) : null; })}
    </div>
  );
}
