"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useAttempts, useXp, useTests, useTopicStatuses, putSetting } from "@/lib/store/hooks";
import { db } from "@/lib/store/db";
import { ACHIEVEMENTS, earned, levelOf, streak } from "@/lib/stats";
import { stickySlap } from "@/lib/motion";

/** Sticky-note toast for new achievements and level-ups; auto-dismisses after 3 s. */
export function AchievementWatcher() {
  const attempts = useAttempts(); const xp = useXp(); const tests = useTests(); const st = useTopicStatuses();
  const [note, setNote] = useState<string | null>(null); const ready = useRef(false); const lastLevel = useRef<number | null>(null);
  useEffect(() => {
    if (!attempts || xp === undefined || !tests || !st) return;
    (async () => {
      const done = tests.filter((t) => t.finishedAt);
      const got = earned({ attempts: attempts.length, correct: attempts.filter((a) => a.correct).length, xp, streakBest: streak(attempts.map((a) => a.at), Date.now()).best, masteredTopics: st.filter((s) => s.status === "mastered").length, examsTaken: done.length, perfectExam: done.some((t) => t.score === 100) });
      const known = ((await db.settings.get("achievements"))?.value as string[] | undefined) ?? [];
      const fresh = got.filter((g) => !known.includes(g)); const lvl = levelOf(xp);
      if (got.length !== known.length || fresh.length) await putSetting("achievements", got);
      const levelUp = lastLevel.current !== null && lvl > lastLevel.current; lastLevel.current = lvl;
      if (ready.current && (fresh.length || levelUp)) { setNote(levelUp ? `Level ${lvl}!` : `Achievement: ${ACHIEVEMENTS.find((a) => a.id === fresh[0])?.title}`); setTimeout(() => setNote(null), 3000); }
      ready.current = true;
    })();
  }, [attempts, xp, tests, st]);
  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-20 right-4 z-50 md:bottom-6">
      <AnimatePresence>{note && <motion.div variants={stickySlap} initial="initial" animate="animate" exit="exit" className="relative bg-butter px-5 pb-3 pt-5 font-label text-xl text-ink border-2 border-indigo"><span aria-hidden className="absolute -top-2 left-1/2 h-4 w-14 -translate-x-1/2 bg-sage/70" />{note}</motion.div>}</AnimatePresence>
    </div>
  );
}
