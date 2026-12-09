import { notFound } from "next/navigation";
import Link from "next/link";
import { getLesson, getQuestions, getFormulas, getPlan } from "@/lib/content/load";
import { RememberLesson } from "@/components/content/ContinueButton";
import { LessonView } from "@/components/content/LessonView";
export const dynamic = "force-dynamic";
export default async function LessonPage({ params }: { params: Promise<{ slug: string; lesson: string }> }) {
  const { lesson: id } = await params;
  const lesson = getLesson(id); if (!lesson) notFound();
  const ids = new Set(lesson.sections.formulaIds);
  const { slug } = await params;
  const order = (getPlan().chapters.find((c) => c.chapter === lesson.chapter)?.lessons ?? []).filter((l) => getLesson(l.id));
  const i = order.findIndex((l) => l.id === id); const prev = order[i - 1]; const next = order[i + 1];
  const link = "font-label rounded-2xl border-2 border-indigo bg-card px-4 py-2 text-ink hover:bg-peach/40";
  return (<>
    <RememberLesson href={`/chapters/${slug}/${id}`} title={lesson.title} />
    <LessonView lesson={lesson} questions={getQuestions(id)} formulas={getFormulas(lesson.chapter).filter((f) => ids.has(f.id))} />
    <nav aria-label="Lesson navigation" className="mt-10 flex flex-wrap items-center justify-between gap-3">
      {prev ? <Link className={link} href={`/chapters/${slug}/${prev.id}`}>← {prev.title}</Link> : <span />}
      <Link className={link} href={`/chapters/${slug}`}>All lessons</Link>
      {next ? <Link className={link} href={`/chapters/${slug}/${next.id}`}>{next.title} →</Link> : <span />}
    </nav>
  </>);
}
