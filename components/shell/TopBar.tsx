"use client";
import { Search } from "lucide-react";
import { openPalette } from "./CommandPalette";
export function TopBar() {
  return (
    <div className="flex justify-end px-4 py-4 md:px-8">
      <button onClick={openPalette} className="font-label flex items-center gap-2 rounded-full border-[2.5px] border-indigo bg-card px-4 py-1.5 text-ink">
        <Search size={18} className="text-indigo" /> Search <kbd className="rounded bg-sage px-1.5 text-sm">⌘K</kbd>
      </button>
    </div>
  );
}
