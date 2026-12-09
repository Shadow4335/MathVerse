// Pure rules for XP, streaks (IST), strong/weak topics, revision suggestions, achievements.
import type { Attempt } from "@/lib/store/db";

export const XP_RULES = { beginner: 5, intermediate: 10, advanced: 20, hintPenalty: 2, minimum: 1, perLevel: 100, dailyGoalDefault: 5 } as const;
export const xpFor = (difficulty: "beginner" | "intermediate" | "advanced", hintsUsed: number) =>
  Math.max(XP_RULES.minimum, XP_RULES[difficulty] - hintsUsed * XP_RULES.hintPenalty);
export const levelOf = (xp: number) => Math.floor(Math.max(0, xp) / XP_RULES.perLevel) + 1;
export const xpIntoLevel = (xp: number) => Math.max(0, xp) % XP_RULES.perLevel;

const IST_MS = 5.5 * 3600_000;
/** Calendar day (YYYY-MM-DD) in Asia/Kolkata. IST has no DST, so a fixed +5:30 offset is exact. */
export const istDay = (ts: number) => new Date(ts + IST_MS).toISOString().slice(0, 10);
const dayNum = (d: string) => Math.floor(Date.parse(d + "T00:00:00Z") / 86400_000);

/** Current streak: consecutive IST days with activity, ending today (or yesterday, so the streak survives until today's midnight). */
export function streak(timestamps: number[], now: number): { current: number; best: number } {
  const days = [...new Set(timestamps.map(istDay))].map(dayNum).sort((a, b) => a - b);
  let best = 0, run = 0;
  days.forEach((d, i) => { run = i > 0 && d === days[i - 1] + 1 ? run + 1 : 1; best = Math.max(best, run); });
  const today = dayNum(istDay(now)); const set = new Set(days);
  let cur = 0, d = set.has(today) ? today : set.has(today - 1) ? today - 1 : -1;
  while (d >= 0 && set.has(d)) { cur++; d--; }
  return { current: cur, best };
}

export interface TopicStat { topic: string; attempts: number; correct: number; accuracy: number }
/** Per-topic accuracy. `topicsOf` maps questionId -> topic titles. */
export function topicStats(attempts: Pick<Attempt, "questionId" | "correct">[], topicsOf: Map<string, string[]>): TopicStat[] {
  const m = new Map<string, { a: number; c: number }>();
  for (const at of attempts) for (const t of topicsOf.get(at.questionId) ?? []) { const x = m.get(t) ?? { a: 0, c: 0 }; x.a++; if (at.correct) x.c++; m.set(t, x); }
  return [...m].map(([topic, x]) => ({ topic, attempts: x.a, correct: x.c, accuracy: x.c / x.a }));
}
export const STRONG = { minAttempts: 5, minAccuracy: 0.8 } as const;
export const WEAK = { minAttempts: 3, maxAccuracy: 0.6 } as const;
export const strongTopics = (s: TopicStat[]) => s.filter((t) => t.attempts >= STRONG.minAttempts && t.accuracy >= STRONG.minAccuracy);
export const weakTopics = (s: TopicStat[]) => s.filter((t) => t.attempts >= WEAK.minAttempts && t.accuracy < WEAK.maxAccuracy).sort((a, b) => a.accuracy - b.accuracy);

/** Question ids whose latest attempts are 2+ wrong in a row (no correct since): suggest "Needs revision". */
export function needsRevisionIds(attempts: Pick<Attempt, "questionId" | "correct" | "at">[], threshold = 2): string[] {
  const by = new Map<string, boolean[]>();
  for (const a of [...attempts].sort((x, y) => x.at - y.at)) (by.get(a.questionId) ?? by.set(a.questionId, []).get(a.questionId)!).push(a.correct);
  return [...by].filter(([, r]) => { let w = 0; for (let i = r.length - 1; i >= 0 && !r[i]; i--) w++; return w >= threshold; }).map(([id]) => id);
}
/** Latest attempt per question was wrong. */
export function currentlyIncorrect(attempts: Pick<Attempt, "questionId" | "correct" | "at">[]): string[] {
  const last = new Map<string, { c: boolean; at: number }>();
  for (const a of attempts) { const l = last.get(a.questionId); if (!l || a.at >= l.at) last.set(a.questionId, { c: a.correct, at: a.at }); }
  return [...last].filter(([, v]) => !v.c).map(([id]) => id);
}

export function suggestions(weak: TopicStat[], strk: { current: number }, todayCount: number, goal: number): string[] {
  const out: string[] = [];
  for (const w of weak.slice(0, 3)) out.push(`Revise "${w.topic}": ${Math.round(w.accuracy * 100)}% over ${w.attempts} attempts.`);
  if (todayCount < goal) out.push(`${goal - todayCount} more question(s) to reach today's goal of ${goal}.`);
  if (strk.current === 0) out.push("Answer one question today to start a streak.");
  return out;
}

export interface Snapshot { attempts: number; correct: number; xp: number; streakBest: number; masteredTopics: number; examsTaken: number; perfectExam: boolean }
export const ACHIEVEMENTS: { id: string; title: string; detail: string; test: (s: Snapshot) => boolean }[] = [
  { id: "first", title: "First step", detail: "Answer your first question", test: (s) => s.attempts >= 1 },
  { id: "ten", title: "Ten correct", detail: "10 correct answers", test: (s) => s.correct >= 10 },
  { id: "fifty", title: "Fifty correct", detail: "50 correct answers", test: (s) => s.correct >= 50 },
  { id: "streak3", title: "Three-day streak", detail: "Study 3 days in a row", test: (s) => s.streakBest >= 3 },
  { id: "streak7", title: "Week streak", detail: "Study 7 days in a row", test: (s) => s.streakBest >= 7 },
  { id: "master1", title: "Topic mastered", detail: "Mark a lesson Mastered", test: (s) => s.masteredTopics >= 1 },
  { id: "exam1", title: "Exam taken", detail: "Finish a test", test: (s) => s.examsTaken >= 1 },
  { id: "perfect", title: "Full marks", detail: "Score 100% in a test", test: (s) => s.perfectExam },
  { id: "level5", title: "Level 5", detail: "Reach level 5", test: (s) => levelOf(s.xp) >= 5 },
];
export const earned = (s: Snapshot) => ACHIEVEMENTS.filter((a) => a.test(s)).map((a) => a.id);
