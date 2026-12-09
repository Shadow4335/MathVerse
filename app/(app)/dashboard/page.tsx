import { getAllQuestions, getAllLessons } from "@/lib/content/load";
import syllabus from "@/content/syllabus.json";
import { DashboardClient } from "@/components/dashboard/DashboardClient";
export const dynamic = "force-dynamic";
export default function Dashboard() {
  const index = getAllQuestions().map((q) => ({ id: q.id, chapter: q.chapter, lesson: q.lesson, topics: q.topics, prompt: q.prompt }));
  return <DashboardClient index={index} chapters={syllabus.chapters.map((c) => ({ number: c.number, title: c.title }))} lessons={getAllLessons().map((l) => ({ id: l.id, title: l.title }))} />;
}
