import { getFormulas } from "@/lib/content/load";
import syllabus from "@/content/syllabus.json";
import { FormulasClient } from "@/components/practice/FormulasClient";
import { Empty } from "@/components/ui/Empty";
export const dynamic = "force-dynamic";
export default function Formulas() {
  const all = getFormulas();
  if (!all.length) return <Empty title="NO FORMULAS YET" note="Formulas appear here after `npm run gen:formulas` has run." />;
  return <FormulasClient formulas={all} chapters={syllabus.chapters.map((c) => ({ number: c.number, title: c.title }))} />;
}
