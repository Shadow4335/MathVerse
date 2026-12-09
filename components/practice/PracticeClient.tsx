"use client";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Bookmark, Shuffle } from "lucide-react";
import type { Question } from "@/lib/content/schema";
import { QuestionCard } from "@/components/content/QuestionCard";
import { OffsetButton } from "@/components/ui/OffsetButton";
import { HandTitle } from "@/components/ui/HandTitle";
import { Badge } from "@/components/ui/Badge";
import { useAttempts, useBookmarks, toggleBookmark, setTopicStatus } from "@/lib/store/hooks";
import { needsRevisionIds, currentlyIncorrect } from "@/lib/stats";

type Lesson = { id: string; title: string; chapter: number };
const Sel = ({ label, value, onChange, children }: { label: string; value: string; onChange: (v: string) => void; children: React.ReactNode }) => (
  <label className="flex min-w-0 flex-col font-label text-sm">{label}<select value={value} onChange={(e) => onChange(e.target.value)} className="w-full min-w-0 max-w-full truncate rounded-lg border-2 border-indigo bg-card px-2 py-1 font-sans text-base text-ink">{children}</select></label>);

export function PracticeClient({ questions, lessons, docs }: { questions: Question[]; lessons: Lesson[]; docs: Record<string, string> }) {
  const sp = useSearchParams();
  const [f, setF] = useState({ chapter: "all", lesson: "all", difficulty: "all", type: "all", source: "all", state: sp.get("f") ?? "all" });
  const [pick, setPick] = useState<string | null>(null); const [page, setPage] = useState(0);
  const attempts = useAttempts(); const bms = useBookmarks();
  const set = (k: keyof typeof f) => (v: string) => { setF({ ...f, [k]: v, ...(k === "chapter" ? { lesson: "all" } : {}) }); setPage(0); setPick(null); };
  const tried = useMemo(() => new Set(attempts.map((a) => a.questionId)), [attempts]);
  const wrong = useMemo(() => new Set(currentlyIncorrect(attempts)), [attempts]);
  const revise = useMemo(() => new Set(needsRevisionIds(attempts)), [attempts]);
  const marked = useMemo(() => new Set(bms.filter((b) => b.kind === "question").map((b) => b.refId)), [bms]);
  const list = useMemo(() => questions.filter((q) =>
    (f.chapter === "all" || q.chapter === Number(f.chapter)) && (f.lesson === "all" || q.lesson === f.lesson) && (f.difficulty === "all" || q.difficulty === f.difficulty) &&
    (f.type === "all" || q.type === f.type) && (f.source === "all" || (f.source === "official" ? q.source.kind === "official" : q.source.kind !== "official")) &&
    (f.state === "all" || (f.state === "unattempted" ? !tried.has(q.id) : f.state === "incorrect" ? wrong.has(q.id) : marked.has(q.id)))), [questions, f, tried, wrong, marked]);
  const chapters = [...new Set(questions.map((q) => q.chapter))].sort((a, b) => a - b);
  const types = [...new Set(questions.map((q) => q.type))];
  const shown = pick ? list.filter((q) => q.id === pick) : list.slice(page * 10, page * 10 + 10);
  const lessonOf = (id: string) => lessons.find((l) => l.id === id);

  if (!questions.length) return <p className="py-10 text-ink">No questions generated yet. They appear here after <code>npm run gen:lessons</code>.</p>;
  return (
    <div className="space-y-6">
      <HandTitle className="text-5xl">Practice</HandTitle>
      <div className="flex flex-wrap items-end gap-3">
        <Sel label="Chapter" value={f.chapter} onChange={set("chapter")}><option value="all">All</option>{chapters.map((c) => <option key={c} value={c}>{c}</option>)}</Sel>
        <Sel label="Lesson" value={f.lesson} onChange={set("lesson")}><option value="all">All</option>{lessons.filter((l) => f.chapter === "all" || l.chapter === Number(f.chapter)).map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}</Sel>
        <Sel label="Difficulty" value={f.difficulty} onChange={set("difficulty")}><option value="all">All</option><option>beginner</option><option>intermediate</option><option>advanced</option></Sel>
        <Sel label="Type" value={f.type} onChange={set("type")}><option value="all">All</option>{types.map((t) => <option key={t}>{t}</option>)}</Sel>
        <Sel label="Source" value={f.source} onChange={set("source")}><option value="all">All</option><option value="official">College material</option><option value="ai">MathVerse practice</option></Sel>
        <Sel label="Show" value={f.state} onChange={set("state")}><option value="all">All</option><option value="unattempted">Unattempted</option><option value="incorrect">Incorrect</option><option value="bookmarked">Bookmarked</option></Sel>
        <OffsetButton variant="secondary" onClick={() => list.length && setPick(list[Math.floor(Math.random() * list.length)].id)}><Shuffle size={18} /> Random</OffsetButton>
        {pick && <OffsetButton variant="ghost" onClick={() => setPick(null)}>Back to list</OffsetButton>}
      </div>
      <p className="text-ink">{list.length} question(s). Unverified questions are shown with an “Unverified” badge and never count towards tests.</p>
      <div className="space-y-8">{shown.map((q) => (
        <div key={q.id} id={q.id} className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-label text-ink">{lessonOf(q.lesson)?.title ?? q.lesson}</span>
            <button onClick={() => toggleBookmark("question", q.id)} aria-pressed={marked.has(q.id)} className="font-label flex items-center gap-1 text-indigo"><Bookmark size={18} fill={marked.has(q.id) ? "var(--butter)" : "none"} />{marked.has(q.id) ? "Bookmarked" : "Bookmark"}</button></div>
          {revise.has(q.id) && <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl bg-blush p-3 text-ink"><Badge kind="unverified">Missed twice</Badge>Mark this lesson as Needs revision?<OffsetButton variant="secondary" onClick={() => setTopicStatus(q.lesson, "needs_revision")}>Needs revision</OffsetButton></div>}
          <QuestionCard key={q.id} q={q} docName={q.source.resourceId ? docs[q.source.resourceId] : undefined} />
        </div>))}</div>
      {!pick && list.length > 10 && <div className="flex items-center gap-3"><OffsetButton variant="ghost" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</OffsetButton><span className="font-label">Page {page + 1} / {Math.ceil(list.length / 10)}</span><OffsetButton variant="ghost" disabled={(page + 1) * 10 >= list.length} onClick={() => setPage(page + 1)}>Next</OffsetButton></div>}
    </div>
  );
}
