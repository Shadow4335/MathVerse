import { describe, it, expect } from "vitest";
import { istDay, streak, xpFor, levelOf, topicStats, strongTopics, weakTopics, needsRevisionIds, currentlyIncorrect, earned } from "./index";
import { scoreExam, buildExam, eligible, remainingMs, type ExamConfig } from "../exam";
import type { Question } from "../content/schema";

const IST = (iso: string) => Date.parse(iso + "+05:30");
describe("IST days and streaks", () => {
  it("rolls over at IST midnight, not UTC", () => {
    expect(istDay(IST("2026-03-01T23:59:00"))).toBe("2026-03-01");
    expect(istDay(IST("2026-03-02T00:01:00"))).toBe("2026-03-02");
    expect(istDay(Date.parse("2026-03-01T19:00:00Z"))).toBe("2026-03-02"); // 00:30 IST
  });
  it("counts consecutive days; alive through yesterday; resets after a gap", () => {
    const t = [IST("2026-03-01T10:00:00"), IST("2026-03-02T23:30:00"), IST("2026-03-03T01:00:00")];
    expect(streak(t, IST("2026-03-03T12:00:00")).current).toBe(3);
    expect(streak(t, IST("2026-03-04T12:00:00")).current).toBe(3); // yesterday still counts
    expect(streak(t, IST("2026-03-05T12:00:00")).current).toBe(0);
    expect(streak([...t, IST("2026-03-10T09:00:00")], IST("2026-03-10T10:00:00"))).toEqual({ current: 1, best: 3 });
  });
});
describe("XP", () => {
  it("rules", () => { expect(xpFor("advanced", 0)).toBe(20); expect(xpFor("intermediate", 2)).toBe(6); expect(xpFor("beginner", 5)).toBe(1); expect(levelOf(0)).toBe(1); expect(levelOf(250)).toBe(3); });
});
describe("strong / weak / revision", () => {
  const topicsOf = new Map([["q1", ["A"]], ["q2", ["A"]], ["q3", ["B"]]]);
  const at = (questionId: string, correct: boolean, t = 0) => ({ questionId, correct, at: t });
  it("strong needs >=5 attempts and >=80%", () => {
    const a = [...Array(4).fill(0).map((_, i) => at("q1", true, i)), at("q2", true, 9)]; // 5/5
    expect(strongTopics(topicStats(a, topicsOf)).map((t) => t.topic)).toEqual(["A"]);
    expect(strongTopics(topicStats(a.slice(0, 4), topicsOf))).toEqual([]);
    const mixed = [...a.slice(0, 3), at("q1", false), at("q2", false)]; // 3/5 = 60%
    expect(strongTopics(topicStats(mixed, topicsOf))).toEqual([]);
  });
  it("weak needs >=3 attempts and <60%", () => {
    expect(weakTopics(topicStats([at("q3", false), at("q3", false), at("q3", true)], topicsOf)).map((t) => t.topic)).toEqual(["B"]);
    expect(weakTopics(topicStats([at("q3", false), at("q3", false)], topicsOf))).toEqual([]);
  });
  it("2 wrong in a row suggests revision; a later correct clears it", () => {
    expect(needsRevisionIds([at("q1", false, 1), at("q1", false, 2)])).toEqual(["q1"]);
    expect(needsRevisionIds([at("q1", false, 1), at("q1", false, 2), at("q1", true, 3)])).toEqual([]);
    expect(currentlyIncorrect([at("q1", true, 1), at("q1", false, 2), at("q2", false, 1), at("q2", true, 2)])).toEqual(["q1"]);
  });
  it("achievements", () => { expect(earned({ attempts: 12, correct: 10, xp: 450, streakBest: 3, masteredTopics: 0, examsTaken: 0, perfectExam: false })).toEqual(["first", "ten", "streak3", "level5"]); });
});
const Q = (id: string, over: Partial<Question> = {}): Question => ({ id, chapter: 12, lesson: "l", topics: ["T"], type: "numeric", difficulty: "beginner", source: { kind: "ai_generated" }, prompt: "p", answer: { display: "1", canonical: "1" }, hints: ["h"], formulaIds: [], solution: { steps: [], concept: "" }, verify: "1", status: "auto_verified", ...over });
describe("exams", () => {
  it("only verified, auto-gradable questions are eligible", () => {
    expect(eligible(Q("a"))).toBe(true); expect(eligible(Q("b", { status: "unverified" }))).toBe(false); expect(eligible(Q("c", { type: "explain" }))).toBe(false); expect(eligible(Q("d", { status: "blind_agreed" }))).toBe(true);
  });
  it("scores correct / incorrect / unattempted with per-topic breakdown", () => {
    const qs = [Q("a"), Q("b", { answer: { display: "2", canonical: "2" }, topics: ["U"] }), Q("c", { type: "expression", answer: { display: "2x+2", canonical: "2*x+2" } })];
    const r = scoreExam(qs, { a: "1", b: "3" });
    expect(r).toMatchObject({ total: 3, obtained: 1, correct: 1, incorrect: 1, unattempted: 1 });
    expect(r.perTopic.find((t) => t.topic === "T")).toEqual({ topic: "T", correct: 1, total: 2 });
    expect(scoreExam(qs, { c: "2(x+1)" }).correct).toBe(1);
  });
  it("builds only from eligible questions, honours count and mode", () => {
    const pool = [...Array(6).keys()].map((i) => Q("e" + i, { difficulty: (["beginner", "intermediate", "advanced"] as const)[i % 3] })).concat([Q("bad", { status: "unverified" }), Q("off", { source: { kind: "official", resourceId: "R1", page: 1 } })]);
    const cfg: ExamConfig = { mode: "mixed", chapters: [], topics: [], count: 4, mix: { beginner: 50, intermediate: 25, advanced: 25 }, minutes: 10 };
    const ex = buildExam(pool, cfg, 7); expect(ex).toHaveLength(4); expect(ex.find((q) => q.id === "bad")).toBeUndefined();
    expect(buildExam(pool, { ...cfg, mode: "official" }, 7).map((q) => q.id)).toEqual(["off"]);
    expect(buildExam(pool, { ...cfg, count: 99 }, 7)).toHaveLength(7);
  });
  it("timer", () => { expect(remainingMs(0, 1, 30_000)).toBe(30_000); expect(remainingMs(0, 1, 90_000)).toBe(0); });
});
