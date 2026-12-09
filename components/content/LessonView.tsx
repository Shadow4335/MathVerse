"use client";
import { useState } from "react";
import { motion } from "motion/react";
import type { Lesson, Question, Formula } from "@/lib/content/schema";
import { Md } from "./Md";
import { GraphSpec } from "./GraphSpec";
import { FormulaCard } from "./FormulaCard";
import { QuestionCard } from "./QuestionCard";
import { Annotate } from "./Annotate";
import { Badge } from "@/components/ui/Badge";
import { OffsetButton } from "@/components/ui/OffsetButton";
import { StickyNote } from "@/components/ui/StickyNote";
import { HandTitle } from "@/components/ui/HandTitle";
import { useTopicStatuses, setTopicStatus } from "@/lib/store/hooks";
import type { TopicState } from "@/lib/store/db";
import { stepWrite, chipFlip, useIsFull } from "@/lib/motion";
import { cn } from "@/lib/utils";

const STATUSES: { v: TopicState; label: string }[] = [
  { v: "not_started", label: "Not started" }, { v: "learning", label: "Learning" }, { v: "practising", label: "Practising" },
  { v: "mastered", label: "Mastered" }, { v: "needs_revision", label: "Needs revision" }];
const SECTIONS = [["intro", "Introduction"], ["definitions", "Definitions"], ["properties", "Properties"], ["formulas", "Formulas"], ["examples", "Worked examples"], ["visuals", "Graphs"], ["applications", "Applications"], ["mistakes", "Common mistakes"], ["tips", "Exam tips"], ["summary", "Summary"], ["practice", "Practice"]] as const;

function Source({ lesson, section }: { lesson: Lesson; section: string }) {
  const hit = lesson.official.find((o) => o.field === section || o.field.startsWith(section + "."));
  return hit ? <Badge kind="official">{`Official · ${hit.resourceId} p.${hit.page}`}</Badge> : <Badge kind="supplementary" />;
}

function Example({ ex, i }: { ex: Lesson["sections"]["examples"][number]; i: number }) {
  const [n, setN] = useState(0); const full = useIsFull();
  return (
    <div className="space-y-3 rounded-2xl border-2 border-indigo/60 bg-card p-4">
      <div className="flex items-center gap-2"><span className="font-label capitalize">{ex.level} · Example {i + 1}</span>{ex.verified === true && <Badge kind="verified" />}{ex.verified === false && <Badge kind="unverified" />}</div>
      <Md>{ex.problem}</Md>
      <ol className="space-y-3">{ex.steps.slice(0, n).map((s, k) => (
        <motion.li key={k} variants={stepWrite} initial={full ? "initial" : false} animate="animate" className="grid gap-3 md:grid-cols-[1fr_220px]">
          <Md>{s.math}</Md><StickyNote rotate={k % 2 ? 1 : -1} className="text-base"><Md inline>{s.why}</Md></StickyNote></motion.li>))}</ol>
      {n < ex.steps.length ? <OffsetButton variant="secondary" onClick={() => setN(n + 1)}>{n === 0 ? "Show first step" : "Show next step"}</OffsetButton>
        : <p className="font-label text-lg">Answer: <Md inline>{ex.answer}</Md></p>}
    </div>
  );
}

export function LessonView({ lesson, questions, formulas }: { lesson: Lesson; questions: Question[]; formulas: Formula[] }) {
  const s = lesson.sections; const full = useIsFull();
  const statuses = useTopicStatuses(); const cur = statuses?.find((t) => t.topicId === lesson.id)?.status ?? "not_started";
  const [mode, setMode] = useState<"practice" | "learning">("practice");
  const present = (k: string) => k === "intro" || k === "practice" ? true : k === "formulas" ? formulas.length > 0 : k === "tips" ? s.examTips.length > 0 : k === "examples" ? s.examples.length > 0 : k === "mistakes" ? s.mistakes.length > 0 : k === "visuals" ? s.visuals.length > 0 : (s as unknown as Record<string, unknown[]>)[k]?.length > 0;
  const H = ({ id, label, children }: { id: string; label: string; children: React.ReactNode }) => (
    <section id={id} className="scroll-mt-6 space-y-4"><div className="flex flex-wrap items-center gap-3"><h2 className="font-display text-3xl"><Annotate type="underline" color="var(--ink-indigo)">{label}</Annotate></h2>{id !== "practice" && <Source lesson={lesson} section={id === "tips" ? "examTips" : id} />}</div>{children}</section>);
  return (
    <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
      <aside className="lg:sticky lg:top-4 lg:h-fit"><details className="rounded-2xl border-2 border-indigo/50 bg-card p-3 lg:hidden"><summary className="font-label cursor-pointer text-lg">On this page</summary><nav aria-label="Lesson contents (phone)" className="mt-2 space-y-1">{SECTIONS.filter(([k]) => present(k)).map(([k, l]) => <a key={k} href={`#${k}`} className="block rounded-lg px-2 py-1 font-label text-ink hover:bg-peach/60">{l}</a>)}</nav></details><nav aria-label="Lesson contents" className="hidden space-y-1 rounded-2xl border-2 border-indigo/50 bg-card p-3 lg:block">
        {SECTIONS.filter(([k]) => present(k)).map(([k, l]) => <a key={k} href={`#${k}`} className="block rounded-lg px-2 py-1 font-label text-ink hover:bg-peach/60">{l}</a>)}</nav></aside>
      <article className="min-w-0 space-y-10">
        <header className="space-y-3">
          <HandTitle className="text-5xl">{lesson.title}</HandTitle>
          <p className="text-ink">{lesson.minutes} min · topics: {lesson.topics.join(", ")}</p>
          <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Lesson status"><span className="font-label">Status:</span>
            {STATUSES.map((st) => <motion.button key={st.v + (cur === st.v)} variants={chipFlip} initial={full && cur === st.v ? "initial" : false} animate="animate" role="radio" aria-checked={cur === st.v} onClick={() => setTopicStatus(lesson.id, st.v)}
              className={cn("font-label rounded-full border-2 border-indigo px-3 py-0.5 text-ink", cur === st.v ? "bg-butter" : "bg-transparent hover:bg-sage/40")}>{st.label}</motion.button>)}</div>
        </header>
        <div className="mx-auto max-w-[70ch] space-y-10 text-[18px]">
          <H id="intro" label="Introduction"><Md>{s.intro}</Md></H>
          {present("definitions") && <H id="definitions" label="Definitions">{s.definitions.map((d) => <div key={d.term} className="py-1"><Annotate type="box"><strong className="px-1">{d.term}</strong></Annotate><Md className="mt-2">{d.meaning}</Md></div>)}</H>}
          {present("properties") && <H id="properties" label="Properties"><ul className="space-y-2">{s.properties.map((p, i) => <li key={i}><Md>{p}</Md></li>)}</ul></H>}
          {present("formulas") && <H id="formulas" label="Formulas"><div className="space-y-6">{formulas.map((f) => <FormulaCard key={f.id} f={f} />)}</div></H>}
          {present("examples") && <H id="examples" label="Worked examples"><div className="space-y-6">{s.examples.map((ex, i) => <Example key={i} ex={ex} i={i} />)}</div></H>}
          {present("visuals") && <H id="visuals" label="Graphs">{s.visuals.map((g, i) => <GraphSpec key={i} graph={g} />)}</H>}
          {present("applications") && <H id="applications" label="Applications"><ul className="space-y-2">{s.applications.map((p, i) => <li key={i}><Md>{p}</Md></li>)}</ul></H>}
          {present("mistakes") && <H id="mistakes" label="Common mistakes"><ul className="space-y-3">{s.mistakes.map((m, i) => <li key={i} className="rounded-xl bg-blush/60 p-3"><Md>{m.mistake}</Md><div className="mt-1 font-semibold">Fix:</div><Md>{m.fix}</Md></li>)}</ul></H>}
          {present("tips") && <H id="tips" label="Exam tips"><ul className="space-y-2">{s.examTips.map((p, i) => <li key={i}><Md>{p}</Md></li>)}</ul></H>}
          {present("summary") && <H id="summary" label="Summary"><ul className="ml-5 list-disc space-y-1">{s.summary.map((p, i) => <li key={i}><Md inline>{p}</Md></li>)}</ul></H>}
        </div>
        <H id="practice" label="Practice">
          <div className="flex gap-2"><OffsetButton variant={mode === "practice" ? "primary" : "ghost"} onClick={() => setMode("practice")}>Practice mode</OffsetButton><OffsetButton variant={mode === "learning" ? "primary" : "ghost"} onClick={() => setMode("learning")}>Learning mode</OffsetButton></div>
          {questions.length === 0 ? <p className="text-ink">No questions generated for this lesson yet.</p> : <div className="space-y-8">{questions.map((q) => <div key={q.id + mode} id={q.id}><QuestionCard q={q} mode={mode} /></div>)}</div>}
        </H>
      </article>
    </div>
  );
}
