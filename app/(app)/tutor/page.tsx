import { TutorChat } from "@/components/tutor/TutorChat";
import { HandTitle } from "@/components/ui/HandTitle";

export default async function Page({ searchParams }: { searchParams: Promise<{ lesson?: string; q?: string; f?: string }> }) {
  const s = await searchParams;
  const ctx = s.lesson || s.q || s.f ? { lesson: s.lesson, questionId: s.q, formulaId: s.f, label: s.lesson ?? s.q ?? s.f } : undefined;
  return (<div><HandTitle className="text-5xl">Tutor</HandTitle><TutorChat chatId="main" context={ctx} /></div>);
}
