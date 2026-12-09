import katex from "katex";
import type { Formula } from "@/lib/content/schema";
import { Md } from "./Md";
import { OffsetCard, chapterFill } from "@/components/ui/OffsetCard";
import { Badge } from "@/components/ui/Badge";

const verified = (s: string) => s === "auto_verified" || s === "official_key" || s === "blind_agreed";
export function FormulaCard({ f }: { f: Formula }) {
  return (
    <OffsetCard fill={chapterFill(f.chapter)} className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-label text-2xl">{f.name}</h3><Badge kind={verified(f.status) ? "verified" : "unverified"} /></div>
      <div className="overflow-x-auto rounded-xl bg-paper px-3 py-2 text-xl" dangerouslySetInnerHTML={{ __html: katex.renderToString(f.latex, { displayMode: true, throwOnError: false }) }} />
      <Md>{f.explanation}</Md>
      <table className="w-full text-left"><tbody>{f.variables.map((v) => <tr key={v.symbol} className="border-b border-indigo/30"><td className="w-24 py-1"><Md inline>{`$${v.symbol}$`}</Md></td><td><Md inline>{v.meaning}</Md></td></tr>)}</tbody></table>
      {f.conditions.length > 0 && <div><h4 className="font-label text-lg">Conditions</h4><ul className="ml-5 list-disc">{f.conditions.map((c, i) => <li key={i}><Md inline>{c}</Md></li>)}</ul></div>}
      <div><h4 className="font-label text-lg">When to use</h4><Md>{f.whenToUse}</Md></div>
      <details><summary className="cursor-pointer font-label text-lg text-indigo">Worked example</summary>
        <div className="mt-2 space-y-2"><Md>{f.example.problem}</Md>{f.example.steps.map((s, i) => <Md key={i}>{s}</Md>)}<p><strong>Answer:</strong> <Md inline>{f.example.answer}</Md></p></div></details>
      {f.mistakes.length > 0 && <div><h4 className="font-label text-lg">Common mistakes</h4><ul className="ml-5 list-disc">{f.mistakes.map((m, i) => <li key={i}><Md inline>{m}</Md></li>)}</ul></div>}
    </OffsetCard>
  );
}
