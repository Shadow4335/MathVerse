"use client";
import { useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import Link from "next/link";
import type { Question } from "@/lib/content/schema";
import { grade } from "@/lib/grading";
import { Md } from "./Md";
import { OffsetCard, chapterFill } from "@/components/ui/OffsetCard";
import { OffsetButton } from "@/components/ui/OffsetButton";
import { Badge } from "@/components/ui/Badge";
import { Lightbulb, Medal } from "@/components/doodles";
import { db } from "@/lib/store/db";
import { addXp } from "@/lib/store/hooks";
import { celebrate, foldOpen, shake, stepWrite, useIsFull } from "@/lib/motion";

const isVerified = (s: Question["status"]) => s !== "unverified";
const XP = { beginner: 5, intermediate: 10, advanced: 20 } as const;

export function QuestionCard({ q, mode = "practice", testId }: { q: Question; mode?: "practice" | "learning"; testId?: string }) {
  const full = useIsFull();
  const box = useRef<HTMLDivElement>(null);
  const [answer, setAnswer] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [hints, setHints] = useState(0);
  const [result, setResult] = useState<null | boolean | "ungraded">(null);
  const [show, setShow] = useState(mode === "learning");
  const t0 = useRef(Date.now());
  const opts = q.options ?? [];
  const current = q.type === "mcq" ? picked[0] ?? "" : q.type === "multi_select" ? picked.join(",") : answer;

  async function submit() {
    const ok = grade({ type: q.type, canonical: q.answer.canonical, tolerance: q.answer.tolerance }, current);
    const res = ok === null ? "ungraded" : ok; setResult(res);
    if (ok === null) return;
    await db.attempts.add({ questionId: q.id, chapter: q.chapter, correct: ok, answer: current, hintsUsed: hints, ms: Date.now() - t0.current, at: Date.now(), testId });
    if (ok) { if (isVerified(q.status)) await addXp(Math.max(1, XP[q.difficulty] - hints * 2), `correct:${q.id}`); celebrate("stars"); } else shake(box.current, full);
  }
  const retry = () => { setResult(null); setAnswer(""); setPicked([]); };
  const toggle = (id: string) => setPicked((p) => q.type === "mcq" ? [id] : p.includes(id) ? p.filter((x) => x !== id) : [...p, id]);

  return (
    <OffsetCard fill={chapterFill(q.chapter)} className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-label capitalize">{q.difficulty}</span>
        <Badge kind={q.source.kind === "official" ? "official" : "supplementary"}>{q.source.kind === "official" ? `Official${q.source.label ? ` · ${q.source.label}` : ""}` : q.source.kind === "ai_adapted" ? "AI-adapted" : "AI-generated"}</Badge>
        <Badge kind={isVerified(q.status) ? "verified" : "unverified"} />
      </div>
      <Md>{q.prompt}</Md>

      {mode === "practice" && (
        <div ref={box} className="space-y-3">
          {(q.type === "mcq" || q.type === "multi_select") && <ul className="space-y-2">{opts.map((o) => (
            <li key={o.id}><label className={"flex cursor-pointer items-start gap-3 rounded-xl border-2 border-indigo/50 px-3 py-2 " + (picked.includes(o.id) ? "bg-butter/60" : "")}>
              <input type={q.type === "mcq" ? "radio" : "checkbox"} name={q.id} checked={picked.includes(o.id)} disabled={result !== null} onChange={() => toggle(o.id)} /><Md inline>{o.text}</Md></label>
              {result !== null && result !== "ungraded" && picked.includes(o.id) && <div className="ml-8 mt-1 text-sm"><Md>{o.explanation}</Md></div>}</li>))}</ul>}
          {q.type === "true_false" && <div className="flex gap-3">{["true", "false"].map((v) => <OffsetButton key={v} variant={picked[0] === v ? "primary" : "ghost"} onClick={() => setPicked([v])} disabled={result !== null}>{v === "true" ? "True" : "False"}</OffsetButton>)}</div>}
          {!["mcq", "multi_select", "true_false"].includes(q.type) && <input value={answer} disabled={result !== null} onChange={(e) => setAnswer(e.target.value)} onKeyDown={(e) => e.key === "Enter" && answer && result === null && submit()}
            placeholder={q.type === "explain" ? "Write your reasoning…" : q.type === "interval" ? "e.g. (-inf, 2) U [3, inf)" : q.type === "set" ? "e.g. {2, 3}" : q.type === "tuple" ? "e.g. (1, -2)" : "Your answer"} aria-label="Your answer" className="paper-lines w-full py-1 text-lg text-ink" />}

          <div className="flex flex-wrap items-center gap-3">
            {result === null && <OffsetButton onClick={submit} disabled={!current}>Submit</OffsetButton>}
            {result === false && <OffsetButton variant="secondary" onClick={retry}>Try again</OffsetButton>}
            {hints < q.hints.length && result !== true && <OffsetButton variant="ghost" onClick={() => setHints(hints + 1)}>Hint {hints + 1}/{q.hints.length}</OffsetButton>}
            <OffsetButton variant="ghost" onClick={() => setShow(true)}>Show Answer &amp; Full Solution</OffsetButton>
          </div>

          {result === true && <p role="status" className="font-label text-xl"><Medal size={28} className="mr-2 inline" />{isVerified(q.status) ? "Correct!" : "Matches the stored answer, but that answer is unverified."}</p>}
          {result === false && <p role="status" className="font-label text-xl">Not quite{isVerified(q.status) ? "." : " (and this answer key is unverified, so double-check the working)."}</p>}
          {result === "ungraded" && <p role="status" className="font-label text-lg">This question can’t be auto-graded. Compare with the solution below.</p>}
          <AnimatePresence>{q.hints.slice(0, hints).map((h, i) => (
            <motion.div key={i} variants={foldOpen} initial="initial" animate="animate" className="flex items-start gap-2 rounded-xl bg-butter/50 p-3"><Lightbulb size={28} animate="none" /><Md>{h}</Md></motion.div>))}</AnimatePresence>
        </div>
      )}

      {show && (
        <motion.div variants={foldOpen} initial={full ? "initial" : false} animate="animate" style={{ originY: 0 }} className="space-y-3 border-t-2 border-dashed border-indigo pt-3">
          <p className="font-label text-lg">Answer: <Md inline>{q.answer.display}</Md></p>
          <ol className="space-y-3">{q.solution.steps.map((s, i) => (
            <motion.li key={i} variants={stepWrite} initial={full ? "initial" : false} animate="animate" transition={{ delay: i * 0.25 }}><Md>{s.math}</Md><div className="mt-1 border-l-4 border-sage-deep pl-3 text-sm"><Md>{s.why}</Md></div></motion.li>))}</ol>
          <div><h4 className="font-label text-lg">Key idea</h4><Md>{q.solution.concept}</Md></div>
          {mode === "learning" && q.similarId && <Link href={`#${q.similarId}`} className="font-label text-lg">Try a similar question →</Link>}
        </motion.div>
      )}
    </OffsetCard>
  );
}
