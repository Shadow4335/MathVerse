"use client";
import { useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import Link from "next/link";
import type { Question } from "@/lib/content/schema";
import { grade } from "@/lib/grading";
import { Md } from "./Md";
import { AnswerField } from "./AnswerField";
import { OffsetCard, chapterFill } from "@/components/ui/OffsetCard";
import { OffsetButton } from "@/components/ui/OffsetButton";
import { Badge } from "@/components/ui/Badge";
import { Lightbulb, Medal } from "@/components/doodles";
import { db } from "@/lib/store/db";
import { addXp } from "@/lib/store/hooks";
import { xpFor } from "@/lib/stats";
import { celebrate, foldOpen, shake, stepWrite, useIsFull } from "@/lib/motion";

const isVerified = (s: Question["status"]) => s !== "unverified";

export function QuestionCard({ q, mode = "practice", testId, docName, extra }: { q: Question; mode?: "practice" | "learning"; testId?: string; docName?: string; extra?: React.ReactNode }) {
  const full = useIsFull();
  const box = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState("");
  const [hints, setHints] = useState(0);
  const [result, setResult] = useState<null | boolean | "ungraded">(null);
  const [show, setShow] = useState(mode === "learning");
  const t0 = useRef(Date.now());
  const current = value;

  async function submit() {
    const ok = grade({ type: q.type, canonical: q.answer.canonical, tolerance: q.answer.tolerance }, current);
    const res = ok === null ? "ungraded" : ok; setResult(res);
    if (ok === null) return;
    await db.attempts.add({ questionId: q.id, chapter: q.chapter, correct: ok, answer: current, hintsUsed: hints, ms: Date.now() - t0.current, at: Date.now(), testId });
    if (ok) { if (isVerified(q.status)) await addXp(xpFor(q.difficulty, hints), `correct:${q.id}`); celebrate("stars"); } else shake(box.current, full);
  }
  const retry = () => { setResult(null); setValue(""); };

  return (
    <OffsetCard fill={chapterFill(q.chapter)} className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-label capitalize">{q.difficulty}</span>
        <Badge kind={q.source.kind === "official" ? "official" : "supplementary"}>{q.source.kind === "official" ? `From college material: ${docName ?? q.source.resourceId ?? "unknown"}${q.source.label ? ` · ${q.source.label}` : ""}` : "MathVerse practice question"}</Badge>
        <Badge kind={isVerified(q.status) ? "verified" : "unverified"} />
        {extra}
      </div>
      <Md>{q.prompt}</Md>

      {mode === "practice" && (
        <div ref={box} className="space-y-3">
          <AnswerField q={q} value={value} onChange={setValue} disabled={result !== null} onEnter={submit} explain={result !== null && result !== "ungraded"} />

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
