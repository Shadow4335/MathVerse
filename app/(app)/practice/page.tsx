import { Suspense } from "react";
import { getAllQuestions, getAllLessons, getResourceNames } from "@/lib/content/load";
import { PracticeClient } from "@/components/practice/PracticeClient";
export const dynamic = "force-dynamic";
export default function Practice() {
  const lessons = getAllLessons().map((l) => ({ id: l.id, title: l.title, chapter: l.chapter }));
  return <Suspense><PracticeClient questions={getAllQuestions()} lessons={lessons} docs={getResourceNames()} /></Suspense>;
}
