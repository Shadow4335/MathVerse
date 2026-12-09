"use client";
import { useLiveQuery } from "dexie-react-hooks";
import { db, type TopicState } from "./db";

export const useAttempts = (chapter?: number) => useLiveQuery(() => (chapter ? db.attempts.where("chapter").equals(chapter).toArray() : db.attempts.toArray()), [chapter], []);
export const useTopicStatuses = () => useLiveQuery(() => db.topicStatus.toArray(), [], []);
export const setTopicStatus = (topicId: string, status: TopicState) => db.topicStatus.put({ topicId, status, updatedAt: Date.now() });
export const useBookmarks = () => useLiveQuery(() => db.bookmarks.toArray(), [], []);
export const toggleBookmark = async (kind: "lesson" | "question" | "formula", refId: string) => {
  const id = `${kind}:${refId}`; if (await db.bookmarks.get(id)) await db.bookmarks.delete(id);
  else await db.bookmarks.put({ id, kind, refId, at: Date.now() });
};
export const useTests = () => useLiveQuery(() => db.tests.orderBy("startedAt").reverse().toArray(), [], []);
export const useXp = () => useLiveQuery(async () => (await db.xpEvents.toArray()).reduce((a, e) => a + e.amount, 0), [], 0);
export const addXp = (amount: number, reason: string) => db.xpEvents.add({ amount, reason, at: Date.now() });
export const useChat = (chatId: string) => useLiveQuery(() => db.chats.where("chatId").equals(chatId).sortBy("at"), [chatId], []);
export const useSetting = <T,>(key: string, fallback: T) => useLiveQuery(async () => ((await db.settings.get(key))?.value as T) ?? fallback, [key], fallback);
export const putSetting = (key: string, value: unknown) => db.settings.put({ key, value });
