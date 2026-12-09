import { getAllQuestions, getResourceNames } from "@/lib/content/load";
import syllabus from "@/content/syllabus.json";
import { ExamsClient } from "@/components/exams/ExamsClient";
export const dynamic = "force-dynamic";
export default function Exams() {
  return <ExamsClient questions={getAllQuestions()} chapters={syllabus.chapters.filter((c) => getAllQuestions().some((q) => q.chapter === c.number)).map((c) => ({ number: c.number, title: c.title }))} docs={getResourceNames()} />;
}
