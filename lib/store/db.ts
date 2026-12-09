import Dexie, { type EntityTable } from "dexie";

export type TopicState = "not_started" | "learning" | "practising" | "mastered" | "needs_revision";
export interface Attempt { id?: number; questionId: string; chapter: number; correct: boolean; answer: string; hintsUsed: number; ms: number; at: number; testId?: string }
export interface TopicStatus { topicId: string; status: TopicState; updatedAt: number }
export interface Bookmark { id: string; kind: "lesson" | "question" | "formula"; refId: string; note?: string; at: number }
export interface TestRec { id: string; kind: string; config: unknown; questionIds: string[]; answers: Record<string, string>; startedAt: number; finishedAt?: number; score?: number }
export interface XpEvent { id?: number; amount: number; reason: string; at: number }
export interface Setting { key: string; value: unknown }
export interface ChatMsg { id?: number; chatId: string; role: "user" | "assistant"; content: string; provider?: string; fallback?: boolean; images?: string[]; at: number }
export interface Upload { id?: number; name: string; mime: string; blob: Blob; at: number; hash?: string; size?: number; pages?: number; driveUrl?: string; suggestions?: string[]; note?: string }
export interface UploadChunk { id: string; uploadId: number; resourceId: string; title: string; pages: number[]; text: string }

export class MathVerseDB extends Dexie {
  attempts!: EntityTable<Attempt, "id">;
  topicStatus!: EntityTable<TopicStatus, "topicId">;
  bookmarks!: EntityTable<Bookmark, "id">;
  tests!: EntityTable<TestRec, "id">;
  xpEvents!: EntityTable<XpEvent, "id">;
  settings!: EntityTable<Setting, "key">;
  chats!: EntityTable<ChatMsg, "id">;
  uploads!: EntityTable<Upload, "id">;
  uploadChunks!: EntityTable<UploadChunk, "id">;
  constructor() {
    super("mathverse");
    this.version(1).stores({
      attempts: "++id, questionId, chapter, at, testId",
      topicStatus: "topicId, status",
      bookmarks: "id, kind, refId",
      tests: "id, startedAt",
      xpEvents: "++id, at",
      settings: "key",
      chats: "++id, chatId, at",
      uploads: "++id, at",
    });
    this.version(2).stores({ uploads: "++id, at, hash", uploadChunks: "id, uploadId" });
  }
}
export const db = new MathVerseDB();

export const TABLES = ["attempts", "topicStatus", "bookmarks", "tests", "xpEvents", "settings", "chats"] as const;
/** Uploads (blobs) are excluded from JSON export. */
export async function exportAll() {
  const data: Record<string, unknown[]> = {};
  for (const t of TABLES) data[t] = await db.table(t).toArray();
  return { app: "mathverse", version: 1, exportedAt: new Date().toISOString(), data };
}
export async function importAll(json: { app?: string; data?: Record<string, unknown[]> }) {
  if (json.app !== "mathverse" || !json.data) throw new Error("Not a MathVerse export file");
  await db.transaction("rw", TABLES.map((t) => db.table(t)), async () => {
    for (const t of TABLES) { await db.table(t).clear(); const rows = json.data![t]; if (rows?.length) await db.table(t).bulkAdd(rows); }
  });
}
