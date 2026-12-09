"use client";
import { useMemo } from "react";
import Link from "next/link";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { OffsetCard } from "@/components/ui/OffsetCard";
import { HandTitle } from "@/components/ui/HandTitle";
import { PencilProgress } from "@/components/ui/PencilProgress";
import { CountUp } from "@/components/ui/CountUp";
import { OffsetButton } from "@/components/ui/OffsetButton";
import { Calendar, Medal } from "@/components/doodles";
import { useAttempts, useTopicStatuses, useBookmarks, useTests, useXp, useSetting, putSetting } from "@/lib/store/hooks";
import { ACHIEVEMENTS, XP_RULES, currentlyIncorrect, earned, istDay, levelOf, needsRevisionIds, streak, strongTopics, suggestions, topicStats, weakTopics, xpIntoLevel, type Snapshot } from "@/lib/stats";

export interface QIndex { id: string; chapter: number; lesson: string; topics: string[]; prompt: string }
const STATES = [["not_started", "Not started"], ["learning", "Learning"], ["practising", "Practising"], ["mastered", "Mastered"], ["needs_revision", "Needs revision"]] as const;
const axis = { stroke: "var(--ink-indigo)", fontSize: 12, fontFamily: "var(--font-patrick)" };

export function DashboardClient({ index, chapters, lessons }: { index: QIndex[]; chapters: { number: number; title: string }[]; lessons: { id: string; title: string }[] }) {
  const attempts = useAttempts(); const statuses = useTopicStatuses(); const bms = useBookmarks(); const tests = useTests(); const xp = useXp();
  const goal = useSetting<number>("dailyGoal", XP_RULES.dailyGoalDefault) ?? XP_RULES.dailyGoalDefault;
  const now = Date.now(); const topicsOf = useMemo(() => new Map(index.map((q) => [q.id, q.topics])), [index]);
  const stats = useMemo(() => topicStats(attempts, topicsOf), [attempts, topicsOf]);
  const strong = strongTopics(stats), weak = weakTopics(stats);
  const strk = streak(attempts.map((a) => a.at), now);
  const today = istDay(now); const todayCount = attempts.filter((a) => istDay(a.at) === today).length;
  const correctIds = new Set(attempts.filter((a) => a.correct).map((a) => a.questionId));
  const accuracy = attempts.length ? (100 * attempts.filter((a) => a.correct).length) / attempts.length : 0;
  const wrong = currentlyIncorrect(attempts).filter((id) => index.some((q) => q.id === id)); const revise = needsRevisionIds(attempts);
  const finished = tests.filter((t) => t.finishedAt).sort((a, b) => a.startedAt - b.startedAt);
  const snap: Snapshot = { attempts: attempts.length, correct: attempts.filter((a) => a.correct).length, xp, streakBest: strk.best, masteredTopics: statuses.filter((s) => s.status === "mastered").length, examsTaken: finished.length, perfectExam: finished.some((t) => t.score === 100) };
  const got = new Set(earned(snap));
  const week = Array.from({ length: 7 }, (_, k) => { const d = istDay(now - (6 - k) * 86400_000); return { day: d.slice(5), attempts: attempts.filter((a) => istDay(a.at) === d).length }; });
  const byState = STATES.map(([k, label]) => ({ label, n: lessons.filter((l) => (statuses.find((s) => s.topicId === l.id)?.status ?? "not_started") === k).length }));
  const q = (id: string) => index.find((x) => x.id === id);

  return (
    <div className="space-y-10">
      <HandTitle className="text-5xl">Dashboard</HandTitle>
      <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
        {[["Solved", correctIds.size, ""], ["Attempts", attempts.length, ""], ["Accuracy", Math.round(accuracy), "%"], ["XP", xp, ""]].map(([l, v, s]) => <OffsetCard key={l as string} fill="peach" className="text-center"><div className="font-display text-4xl"><CountUp value={v as number} suffix={s as string} /></div><div className="font-label">{l}</div></OffsetCard>)}</div>

      <div className="grid gap-6 md:grid-cols-3">
        <OffsetCard fill="butter" className="space-y-3"><div className="flex items-center gap-3"><Calendar size={64} /><div><div className="font-display text-4xl">{strk.current} day{strk.current === 1 ? "" : "s"}</div><div className="font-label">Streak (IST) · best {strk.best}</div></div></div></OffsetCard>
        <OffsetCard fill="sage" className="space-y-2"><div className="font-label text-xl">Level {levelOf(xp)}</div><PencilProgress value={xpIntoLevel(xp) / XP_RULES.perLevel} label="XP to next level" /><div className="text-sm">{xpIntoLevel(xp)} / {XP_RULES.perLevel} XP</div></OffsetCard>
        <OffsetCard fill="blush" className="space-y-2"><div className="font-label text-xl">Daily goal: {todayCount} / {goal}</div><PencilProgress value={Math.min(1, todayCount / goal)} label="Daily goal" />
          <label className="text-sm">Goal <input type="number" min={1} max={100} value={goal} onChange={(e) => putSetting("dailyGoal", Math.max(1, Number(e.target.value) || 1))} className="paper-lines w-14 text-center" /> questions/day</label></OffsetCard></div>

      <section className="space-y-3"><h2 className="font-label text-2xl">Revision suggestions</h2>
        <ul className="ml-5 list-disc space-y-1">{suggestions(weak, strk, todayCount, goal).map((s, i) => <li key={i}>{s}</li>)}{!suggestions(weak, strk, todayCount, goal).length && <li>Nothing urgent. Keep going.</li>}</ul>
        {revise.length > 0 && <p className="text-ink">{revise.length} question(s) missed twice in a row: <Link href="/practice?f=incorrect">review them</Link>.</p>}</section>

      <section className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-2"><h2 className="font-label text-2xl">Lesson status</h2><div className="h-56 rounded-2xl border-2 border-indigo/50 bg-card p-2"><ResponsiveContainer><BarChart data={byState}><CartesianGrid stroke="var(--grid)" /><XAxis dataKey="label" {...axis} tick={{ fontSize: 12, fill: "var(--ink)" }} /><YAxis allowDecimals={false} {...axis} tick={{ fontSize: 12, fill: "var(--ink)" }} /><Tooltip /><Bar dataKey="n" fill="var(--peach)" stroke="var(--ink-indigo)" strokeWidth={2} /></BarChart></ResponsiveContainer></div></div>
        <div className="space-y-2"><h2 className="font-label text-2xl">This week (questions per day)</h2><div className="h-56 rounded-2xl border-2 border-indigo/50 bg-card p-2"><ResponsiveContainer><BarChart data={week}><CartesianGrid stroke="var(--grid)" /><XAxis dataKey="day" {...axis} tick={{ fontSize: 12, fill: "var(--ink)" }} /><YAxis allowDecimals={false} {...axis} tick={{ fontSize: 12, fill: "var(--ink)" }} /><Tooltip /><Bar dataKey="attempts" fill="var(--butter)" stroke="var(--ink-indigo)" strokeWidth={2} /></BarChart></ResponsiveContainer></div></div></section>

      <section className="space-y-3"><h2 className="font-label text-2xl">Chapters</h2><div className="grid gap-x-8 gap-y-3 md:grid-cols-2">{chapters.map((c) => { const total = index.filter((x) => x.chapter === c.number); if (!total.length) return null; const done = total.filter((x) => correctIds.has(x.id)).length;
        return <div key={c.number}><div className="flex justify-between font-label"><span>{c.number}. {c.title}</span><span>{done}/{total.length}</span></div><PencilProgress value={done / total.length} label={c.title} /></div>; })}</div></section>

      <section className="space-y-3"><h2 className="font-label text-2xl">Score history</h2>{finished.length ? <div className="h-56 rounded-2xl border-2 border-indigo/50 bg-card p-2"><ResponsiveContainer><LineChart data={finished.map((t, k) => ({ n: k + 1, score: t.score }))}><CartesianGrid stroke="var(--grid)" /><XAxis dataKey="n" {...axis} tick={{ fontSize: 12, fill: "var(--ink)" }} /><YAxis domain={[0, 100]} {...axis} tick={{ fontSize: 12, fill: "var(--ink)" }} /><Tooltip /><Line dataKey="score" stroke="var(--ink-indigo)" strokeWidth={3} dot /></LineChart></ResponsiveContainer></div> : <p>No finished tests yet.</p>}</section>

      <section className="grid gap-8 md:grid-cols-2">
        <div><h2 className="font-label text-2xl">Strong topics</h2><p className="text-sm">≥ {80}% over ≥ 5 attempts</p><ul className="mt-1 space-y-1">{strong.map((t) => <li key={t.topic}>{t.topic} · {Math.round(t.accuracy * 100)}% ({t.attempts})</li>)}{!strong.length && <li className="text-ink">None yet.</li>}</ul></div>
        <div><h2 className="font-label text-2xl">Weak topics</h2><p className="text-sm">&lt; 60% over ≥ 3 attempts</p><ul className="mt-1 space-y-1">{weak.map((t) => <li key={t.topic}>{t.topic} · {Math.round(t.accuracy * 100)}% ({t.attempts})</li>)}{!weak.length && <li className="text-ink">None yet.</li>}</ul></div></section>

      <section className="space-y-3"><div className="flex flex-wrap items-center gap-4"><h2 className="font-label text-2xl">Incorrect questions ({wrong.length})</h2>{wrong.length > 0 && <OffsetButton href="/practice?f=incorrect" variant="secondary">Retry all</OffsetButton>}</div>
        <ul className="space-y-1">{wrong.slice(0, 8).map((id) => <li key={id}><Link href="/practice?f=incorrect" className="text-ink">{q(id)?.prompt.slice(0, 90)}…</Link></li>)}</ul></section>
      <section className="space-y-2"><h2 className="font-label text-2xl">Bookmarks ({bms.length})</h2><ul className="space-y-1">{bms.slice(0, 10).map((b) => <li key={b.id}><span className="font-label capitalize">{b.kind}</span>: {b.kind === "question" ? q(b.refId)?.prompt.slice(0, 80) ?? b.refId : b.refId}</li>)}{!bms.length && <li>None yet.</li>}</ul></section>

      <section className="space-y-3"><h2 className="font-label text-2xl">Achievements</h2><div className="grid grid-cols-2 gap-4 md:grid-cols-3">{ACHIEVEMENTS.map((a) => <OffsetCard key={a.id} fill={got.has(a.id) ? "butter" : "blush"} className={"flex items-center gap-3 " + (got.has(a.id) ? "" : "opacity-60")}><Medal size={48} animate="none" /><div><div className="font-label text-lg">{a.title}</div><div className="text-sm">{a.detail}</div></div></OffsetCard>)}</div></section>

      <section className="space-y-2"><h2 className="font-label text-2xl">How XP works</h2><ul className="ml-5 list-disc"><li>Correct answer: {XP_RULES.beginner} XP (beginner), {XP_RULES.intermediate} (intermediate), {XP_RULES.advanced} (advanced).</li><li>Each hint used costs {XP_RULES.hintPenalty} XP (minimum {XP_RULES.minimum}).</li><li>Only verified questions award XP. Unverified ones never do.</li><li>{XP_RULES.perLevel} XP per level. Streaks count IST calendar days.</li></ul></section>
    </div>
  );
}
