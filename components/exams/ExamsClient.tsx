"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Question } from "@/lib/content/schema";
import { AnswerField } from "@/components/content/AnswerField";
import { QuestionCard } from "@/components/content/QuestionCard";
import { Md } from "@/components/content/Md";
import { OffsetButton } from "@/components/ui/OffsetButton";
import { OffsetCard } from "@/components/ui/OffsetCard";
import { HandTitle } from "@/components/ui/HandTitle";
import { PencilProgress } from "@/components/ui/PencilProgress";
import { CountUp } from "@/components/ui/CountUp";
import { Badge } from "@/components/ui/Badge";
import { Medal } from "@/components/doodles";
import { db, type TestRec } from "@/lib/store/db";
import { useAttempts, useTests, addXp } from "@/lib/store/hooks";
import { buildExam, poolFor, scoreExam, remainingMs, type ExamConfig, type ExamMode } from "@/lib/exam";
import { currentlyIncorrect, topicStats, weakTopics, xpFor } from "@/lib/stats";
import { celebrate } from "@/lib/motion";

const MODES: { v: ExamMode; label: string; note: string }[] = [
  { v: "chapter", label: "Chapter test", note: "Questions from chosen chapters" }, { v: "topic", label: "Topic test", note: "Questions on chosen topics" },
  { v: "mixed", label: "Mixed test", note: "Random across chapters" }, { v: "full", label: "Full mock", note: "All chapters, longer timer" },
  { v: "weak", label: "Revision from weak areas", note: "Your weak topics and missed questions" }, { v: "official", label: "Assignment practice", note: "College-material questions only" }];
const fmt = (ms: number) => `${String(Math.floor(ms / 60000)).padStart(2, "0")}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}`;
type Cfg = ExamConfig & { marked?: string[] };

export function ExamsClient({ questions, chapters, docs }: { questions: Question[]; chapters: { number: number; title: string }[]; docs: Record<string, string> }) {
  const byId = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);
  const tests = useTests(); const attempts = useAttempts();
  const [view, setView] = useState<{ kind: "builder" } | { kind: "run" | "result"; id: string }>({ kind: "builder" });
  const [cfg, setCfg] = useState<ExamConfig>({ mode: "mixed", chapters: [], topics: [], count: 10, mix: { beginner: 40, intermediate: 40, advanced: 20 }, minutes: 20 });
  const [msg, setMsg] = useState("");
  const open = tests.find((t) => !t.finishedAt);
  const topicsOf = useMemo(() => new Map(questions.map((q) => [q.id, q.topics])), [questions]);
  const weakIds = useMemo(() => { const wt = new Set(weakTopics(topicStats(attempts, topicsOf)).map((t) => t.topic)); return [...new Set([...questions.filter((q) => q.topics.some((t) => wt.has(t))).map((q) => q.id), ...currentlyIncorrect(attempts)])]; }, [questions, attempts, topicsOf]);
  const full = { ...cfg, weakIds };
  const pool = poolFor(questions, full);
  const allTopics = [...new Set(questions.flatMap((q) => q.topics))].sort();

  const set = (p: Partial<ExamConfig>) => setCfg((c) => ({ ...c, ...p }));
  const pickMode = (mode: ExamMode) => set({ mode, count: mode === "full" ? 30 : 10, minutes: mode === "full" ? 60 : 20, chapters: mode === "full" ? [] : cfg.chapters });
  async function start() {
    const qs = buildExam(questions, full); if (!qs.length) { setMsg("No eligible (verified) questions match. Try other filters."); return; }
    const id = crypto.randomUUID(); const rec: TestRec = { id, kind: cfg.mode, config: { ...full, count: qs.length, marked: [] }, questionIds: qs.map((q) => q.id), answers: {}, startedAt: Date.now() };
    await db.tests.add(rec); setMsg(""); setView({ kind: "run", id });
  }
  const t = view.kind !== "builder" ? tests.find((x) => x.id === view.id) : undefined;
  if (view.kind === "run" && t) return <Runner t={t} byId={byId} onDone={() => setView({ kind: "result", id: t.id })} />;
  if (view.kind === "result" && t) return <Results t={t} byId={byId} docs={docs} onBack={() => setView({ kind: "builder" })} />;

  return (
    <div className="space-y-8">
      <HandTitle className="text-5xl">Exams</HandTitle>
      {open && <OffsetCard fill="butter" className="flex flex-wrap items-center gap-4"><span className="font-label text-xl">You have an unfinished test.</span><OffsetButton onClick={() => setView({ kind: "run", id: open.id })}>Resume</OffsetButton></OffsetCard>}
      <section className="space-y-4"><h2 className="font-label text-2xl">Build a test</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{MODES.map((m) => (
          <button key={m.v} onClick={() => pickMode(m.v)} aria-pressed={cfg.mode === m.v} className={"rounded-2xl border-[2.5px] border-indigo p-3 text-left " + (cfg.mode === m.v ? "bg-butter" : "bg-card")}><div className="font-label text-lg">{m.label}</div><div className="text-sm text-ink">{m.note}</div></button>))}</div>
        {(cfg.mode === "chapter" || cfg.mode === "mixed") && <fieldset className="flex flex-wrap gap-2"><legend className="font-label">Chapters {cfg.mode === "mixed" && "(none selected = all)"}</legend>{chapters.map((c) => (
          <label key={c.number} className={"cursor-pointer rounded-full border-2 border-indigo px-3 py-2 min-h-11 inline-flex items-center " + (cfg.chapters.includes(c.number) ? "bg-butter" : "")}><input type="checkbox" hidden checked={cfg.chapters.includes(c.number)} onChange={() => set({ chapters: cfg.chapters.includes(c.number) ? cfg.chapters.filter((x) => x !== c.number) : [...cfg.chapters, c.number] })} />{c.number}</label>))}</fieldset>}
        {cfg.mode === "topic" && <select multiple value={cfg.topics} onChange={(e) => set({ topics: [...e.target.selectedOptions].map((o) => o.value) })} aria-label="Topics" className="h-40 w-full max-w-xl rounded-lg border-2 border-indigo bg-card p-1">{allTopics.map((x) => <option key={x}>{x}</option>)}</select>}
        <div className="flex flex-wrap items-end gap-5">
          <label className="font-label">Questions<input type="number" min={1} max={100} value={cfg.count} onChange={(e) => set({ count: Number(e.target.value) })} className="paper-lines ml-2 w-20 text-center" /></label>
          <label className="font-label">Minutes<input type="number" min={1} max={240} value={cfg.minutes} onChange={(e) => set({ minutes: Number(e.target.value) })} className="paper-lines ml-2 w-20 text-center" /></label>
          {(["beginner", "intermediate", "advanced"] as const).map((lv) => <label key={lv} className="font-label capitalize">{lv} %<input type="number" min={0} max={100} value={cfg.mix[lv]} onChange={(e) => set({ mix: { ...cfg.mix, [lv]: Number(e.target.value) } })} className="paper-lines ml-2 w-16 text-center" /></label>)}</div>
        <p className="text-ink">{pool.length} eligible question(s) match. Only verified, auto-gradable questions can appear in tests.</p>
        {msg && <p role="alert" className="text-ink">{msg}</p>}
        <OffsetButton onClick={start} disabled={pool.length === 0}>Start test</OffsetButton></section>
      <section className="space-y-3"><h2 className="font-label text-2xl">Past tests</h2>
        {tests.filter((x) => x.finishedAt).length === 0 ? <p className="text-ink">None yet.</p> : <ul className="space-y-2">{tests.filter((x) => x.finishedAt).map((x) => (
          <li key={x.id}><button onClick={() => setView({ kind: "result", id: x.id })} className="flex w-full items-center justify-between rounded-xl border-2 border-indigo/50 bg-card px-4 py-2 text-left"><span className="font-label capitalize">{x.kind} · {new Date(x.startedAt).toLocaleString()}</span><span>{x.score}% · {x.questionIds.length} Q</span></button></li>))}</ul>}</section>
    </div>
  );
}

function Runner({ t, byId, onDone }: { t: TestRec; byId: Map<string, Question>; onDone: () => void }) {
  const cfg = t.config as Cfg; const qs = t.questionIds.map((id) => byId.get(id)!).filter(Boolean);
  const [i, setI] = useState(0); const [now, setNow] = useState(Date.now()); const done = useRef(false);
  const left = remainingMs(t.startedAt, cfg.minutes, now); const total = cfg.minutes * 60_000;
  const q = qs[i]; const marked = cfg.marked ?? [];
  const setAnswer = (v: string) => db.tests.update(t.id, { answers: { ...t.answers, [q.id]: v } });
  const toggleMark = () => db.tests.update(t.id, { config: { ...cfg, marked: marked.includes(q.id) ? marked.filter((x) => x !== q.id) : [...marked, q.id] } });
  async function finish() {
    if (done.current) return; done.current = true;
    const r = scoreExam(qs, t.answers); const pct = r.total ? Math.round((100 * r.correct) / r.total) : 0;
    await db.tests.update(t.id, { finishedAt: Date.now(), score: pct });
    for (const x of qs) { const a = (t.answers[x.id] ?? "").trim(); if (!a) continue; const ok = r.perQuestion[x.id] === true;
      await db.attempts.add({ questionId: x.id, chapter: x.chapter, correct: ok, answer: a, hintsUsed: 0, ms: 0, at: Date.now(), testId: t.id }); if (ok) await addXp(xpFor(x.difficulty, 0), `exam:${x.id}`); }
    onDone();
  }
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  useEffect(() => { if (left === 0) finish(); /* auto-submit */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left === 0]);
  if (!q) return null;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4"><span className="font-label text-2xl">{fmt(left)}</span><div className="min-w-48 flex-1"><PencilProgress value={left / total} tone={left <= 300_000 ? "gold" : "butter"} label="Time left" /></div>
        <OffsetButton variant="secondary" onClick={() => confirm(`Submit now? ${qs.length - Object.values(t.answers).filter(Boolean).length} unanswered.`) && finish()}>Submit</OffsetButton></div>
      <div className="grid gap-6 lg:grid-cols-[1fr_200px]">
        <OffsetCard fill="sage" className="space-y-4"><div className="font-label">Question {i + 1} of {qs.length} · <span className="capitalize">{q.difficulty}</span></div><Md>{q.prompt}</Md>
          <AnswerField key={q.id} q={q} value={t.answers[q.id] ?? ""} onChange={setAnswer} />
          <div className="flex flex-wrap gap-3"><OffsetButton variant="ghost" disabled={i === 0} onClick={() => setI(i - 1)}>Previous</OffsetButton><OffsetButton variant="ghost" disabled={i === qs.length - 1} onClick={() => setI(i + 1)}>Next</OffsetButton>
            <OffsetButton variant={marked.includes(q.id) ? "primary" : "ghost"} onClick={toggleMark} aria-pressed={marked.includes(q.id)}>Mark for review</OffsetButton></div></OffsetCard>
        <nav aria-label="Question palette" className="grid h-fit grid-cols-5 gap-2 lg:grid-cols-4">{qs.map((x, k) => (
          <button key={x.id} onClick={() => setI(k)} aria-label={`Question ${k + 1}${marked.includes(x.id) ? ", marked" : ""}${t.answers[x.id] ? ", answered" : ""}`} aria-current={k === i}
            className={"min-h-11 rounded-lg border-2 border-indigo py-1 font-label " + (marked.includes(x.id) ? "bg-gold " : t.answers[x.id] ? "bg-butter " : "bg-card ") + (k === i ? "ring-2 ring-ink" : "")}>{k + 1}</button>))}</nav>
      </div>
    </div>
  );
}

function Results({ t, byId, docs, onBack }: { t: TestRec; byId: Map<string, Question>; docs: Record<string, string>; onBack: () => void }) {
  const qs = t.questionIds.map((id) => byId.get(id)!).filter(Boolean); const r = scoreExam(qs, t.answers); const pct = r.total ? (100 * r.correct) / r.total : 0;
  const mins = t.finishedAt ? Math.max(1, Math.round((t.finishedAt - t.startedAt) / 60000)) : 0; const once = useRef(false);
  useEffect(() => { if (once.current) return; once.current = true; if (pct >= 80) celebrate("chapter"); else if (pct >= 50) celebrate("stars"); }, [pct]);
  const tile = (label: string, v: number, suffix = "") => <OffsetCard fill="peach" className="text-center"><div className="font-display text-4xl"><CountUp value={v} suffix={suffix} /></div><div className="font-label">{label}</div></OffsetCard>;
  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4"><Medal size={64} /><HandTitle className="text-5xl">Results</HandTitle><OffsetButton variant="ghost" onClick={onBack}>Back to exams</OffsetButton></div>
      <div className="grid grid-cols-2 gap-5 md:grid-cols-4">{tile("Total", r.total)}{tile("Obtained", r.obtained)}{tile("Correct", r.correct)}{tile("Incorrect", r.incorrect)}{tile("Unattempted", r.unattempted)}{tile("Time (min)", mins)}{tile("Score", Math.round(pct), "%")}{tile("Accuracy (attempted)", Math.round(r.accuracy * 100), "%")}</div>
      <section className="space-y-2"><h2 className="font-label text-2xl">By topic</h2><table className="w-full text-left"><tbody>{r.perTopic.map((p) => <tr key={p.topic} className="border-b-2 border-indigo/30"><td className="py-1">{p.topic}</td><td className="w-32">{p.correct} / {p.total}</td><td className="w-24">{Math.round((100 * p.correct) / p.total)}%</td></tr>)}</tbody></table></section>
      <section className="space-y-8"><h2 className="font-label text-2xl">Review</h2>{qs.map((q, k) => { const ok = r.perQuestion[q.id]; return (
        <div key={q.id} className="space-y-2"><div className="flex flex-wrap items-center gap-3"><span className="font-label text-xl">Q{k + 1}</span><Badge kind={ok ? "verified" : "unverified"}>{ok === null ? "Unattempted" : ok ? "Correct" : "Incorrect"}</Badge><span className="text-ink">Your answer: <code>{t.answers[q.id] || "—"}</code></span></div>
          <QuestionCard q={q} mode="learning" docName={q.source.resourceId ? docs[q.source.resourceId] : undefined} /></div>); })}</section>
    </div>
  );
}
