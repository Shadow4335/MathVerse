"use client";
import { useEffect, useState } from "react";
import { OffsetButton } from "@/components/ui/OffsetButton";

export const LAST_KEY = "mv-last-lesson";
/** Remembers the lesson being read (call from the lesson page). */
export function RememberLesson({ href, title }: { href: string; title: string }) {
  useEffect(() => { try { localStorage.setItem(LAST_KEY, JSON.stringify({ href, title })); } catch {} }, [href, title]);
  return null;
}
/** Home-page "Continue" button, shown only when a lesson was opened before. */
export function ContinueButton() {
  const [last, setLast] = useState<{ href: string; title: string } | null>(null);
  useEffect(() => { try { const v = localStorage.getItem(LAST_KEY); if (v) setLast(JSON.parse(v)); } catch {} }, []);
  if (!last) return null;
  return <OffsetButton href={last.href} className="max-w-full truncate">Continue: {last.title}</OffsetButton>;
}
