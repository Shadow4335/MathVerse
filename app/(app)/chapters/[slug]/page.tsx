import Link from "next/link";
import { notFound } from "next/navigation";
import syllabus from "@/content/syllabus.json";
import { getPlan, getLessons } from "@/lib/content/load";
import { HandTitle } from "@/components/ui/HandTitle";
import { Badge } from "@/components/ui/Badge";
import { OffsetCard, chapterFill } from "@/components/ui/OffsetCard";
export const dynamic = "force-dynamic";
export function generateStaticParams() { return syllabus.chapters.map((c) => ({ slug: c.slug })); }
export default async function Chapter({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = syllabus.chapters.find((x) => x.slug === slug); if (!c) notFound();
  const planned = getPlan().chapters.find((p) => p.chapter === c.number)?.lessons ?? [];
  const made = new Set(getLessons(c.number).map((l) => l.id));
  return (
    <div className="space-y-6">
      <HandTitle className="text-5xl">{`${String(c.number).padStart(2, "0")} ${c.title}`}</HandTitle>
      <h2 className="font-label text-2xl">Lessons</h2>
      {planned.length === 0 && <p className="text-ink">No lesson plan yet for this chapter. Run <code>npm run gen:plan</code>.</p>}
      <div className="grid gap-5 sm:grid-cols-2">{planned.map((l) => made.has(l.id)
        ? <Link key={l.id} href={`/chapters/${c.slug}/${l.id}`}><OffsetCard fill={chapterFill(c.number)} hover><div className="font-label text-xl">{l.title}</div><div className="text-sm text-ink">{l.topics.join(" · ")}</div></OffsetCard></Link>
        : <OffsetCard key={l.id} fill="blush"><div className="font-label text-xl">{l.title}</div><div className="text-sm text-ink">{l.topics.join(" · ")}</div><Badge kind="unverified" className="mt-2">Not generated yet</Badge></OffsetCard>)}</div>
      <h2 className="font-label text-2xl">Syllabus topics</h2>
      <ul className="grid gap-2 sm:grid-cols-2">{c.topics.map((t) => <li key={t.id} className="border-b-2 border-indigo/40 py-1 text-ink">{t.title}</li>)}</ul>
    </div>
  );
}
