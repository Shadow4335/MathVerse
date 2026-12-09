"use client";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Lightbulb as Bulb, X } from "lucide-react";
import { TutorChat } from "./TutorChat";
import type { PageContext } from "@/lib/tutor/prompt-shared";

/** Derive the page context from the URL: lesson, formula, question or lab tool pages. */
export function contextFromPath(path: string, search = ""): PageContext | undefined {
  const lesson = path.match(/^\/chapters\/[^/]+\/([^/]+)$/);
  if (lesson) return { lesson: lesson[1], label: `Lesson: ${decodeURIComponent(lesson[1]).replace(/^ch\d+-/, "").replace(/-/g, " ")}` };
  const lab = path.match(/^\/lab\/([^/]+)$/);
  if (lab) return { label: `Lab: ${lab[1]}` };
  const p = new URLSearchParams(search);
  if (p.get("q")) return { questionId: p.get("q")!, label: `Question ${p.get("q")}` };
  if (p.get("f")) return { formulaId: p.get("f")!, label: `Formula ${p.get("f")}` };
  return undefined;
}

/** Floating "Ask tutor" button + side panel that carries the current page's context. Hidden on /tutor itself. */
export function TutorPanel() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  if (path === "/tutor" || path === "/login") return null;
  const ctx = contextFromPath(path, typeof window === "undefined" ? "" : window.location.search);
  return (
    <>
      {!open && (
        <button onClick={() => setOpen(true)} aria-label="Ask tutor" className="offset offset-hover offset-press font-label fixed bottom-20 right-4 z-40 flex items-center gap-2 rounded-[18px_22px_18px_24px] px-3 py-2 text-lg text-ink sm:px-4 md:bottom-6" style={{ ["--fill" as string]: "var(--peach)" }}>
          <Bulb size={22} /><span className="max-sm:hidden">Ask tutor</span>
        </button>
      )}
      {open && (
        <aside role="dialog" aria-label="Tutor" className="fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l-[3px] border-indigo bg-paper p-3 shadow-2xl sm:w-[28rem]">
          <div className="mb-2 flex items-center justify-between"><h2 className="font-display text-2xl">Tutor</h2><button aria-label="Close tutor" onClick={() => setOpen(false)}><X /></button></div>
          <div className="min-h-0 flex-1"><TutorChat chatId="panel" context={ctx} compact /></div>
        </aside>
      )}
    </>
  );
}
