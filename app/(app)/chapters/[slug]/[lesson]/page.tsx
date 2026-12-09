import { notFound } from "next/navigation";
import { getLesson, getQuestions, getFormulas } from "@/lib/content/load";
import { LessonView } from "@/components/content/LessonView";
export const dynamic = "force-dynamic";
export default async function LessonPage({ params }: { params: Promise<{ slug: string; lesson: string }> }) {
  const { lesson: id } = await params;
  const lesson = getLesson(id); if (!lesson) notFound();
  const ids = new Set(lesson.sections.formulaIds);
  return <LessonView lesson={lesson} questions={getQuestions(id)} formulas={getFormulas(lesson.chapter).filter((f) => ids.has(f.id))} />;
}
