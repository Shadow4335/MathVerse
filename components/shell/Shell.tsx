import type { ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { MobileNav } from "./MobileNav";
import { CommandPalette } from "./CommandPalette";
import { PageTransition } from "./PageTransition";
import { TopBar } from "./TopBar";
import { AchievementWatcher } from "./AchievementWatcher";
import { TutorPanel } from "@/components/tutor/TutorPanel";
export function Shell({ children, warn }: { children: ReactNode; warn?: boolean }) {
  return (
    <div className="flex">
      <Sidebar />
      <div className="min-w-0 flex-1 pb-32 md:pb-24">
        {warn && <div role="alert" className="mx-4 mt-4 border-2 border-indigo bg-gold px-4 py-2 font-label text-ink">APP_PASSWORD is not set: the app is unprotected. Set it in .env.local.</div>}
        <TopBar />
        <main className="mx-auto max-w-6xl px-4 md:px-8"><PageTransition>{children}</PageTransition></main>
      </div>
      <MobileNav /><CommandPalette /><AchievementWatcher /><TutorPanel />
    </div>
  );
}
