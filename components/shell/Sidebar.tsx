"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { ChevronsLeft, ChevronsRight, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { NAV } from "./nav";
import { BLOBS } from "@/components/ui/blobs";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export function useTheme() {
  const [t, setT] = useState<"light" | "dark">("light");
  useEffect(() => setT(document.documentElement.dataset.theme === "dark" ? "dark" : "light"), []);
  const toggle = () => { const n = t === "dark" ? "light" : "dark"; document.documentElement.dataset.theme = n; localStorage.setItem("mv-theme", n); setT(n); };
  return { theme: t, toggle };
}

export function Sidebar() {
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const { theme, toggle } = useTheme();
  useEffect(() => { setCollapsed(localStorage.getItem("mv-side") === "1"); }, []);
  const flip = () => { localStorage.setItem("mv-side", collapsed ? "0" : "1"); setCollapsed(!collapsed); };
  return (
    <aside style={{ ["--fill" as string]: "var(--sage)" }} className={cn("offset sticky top-4 m-4 hidden h-[calc(100vh-2rem)] shrink-0 flex-col rounded-[8px_26px_26px_8px] py-4 transition-[width] md:flex", collapsed ? "w-[76px]" : "w-60")}>
      <div className="mb-3 flex items-center justify-between px-3">
        {!collapsed && <span className="font-display text-2xl">Math<span className="text-indigo">Verse</span></span>}
        <button onClick={flip} aria-label="Toggle sidebar" className="rounded-lg p-1.5 text-indigo hover:bg-sage/40">{collapsed ? <ChevronsRight size={20} /> : <ChevronsLeft size={20} />}</button>
      </div>
      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-2" aria-label="Main">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <Link key={href} href={href} title={label} className={cn("font-label relative flex items-center gap-3 rounded-xl px-3 py-2 text-lg text-ink", active && "on-pastel", collapsed && "justify-center px-0")}>
              {active && (
                <motion.svg layoutId="nav-blob" transition={spring} viewBox="0 0 200 200" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
                  <path d={BLOBS.soft} fill="var(--peach)" />
                </motion.svg>
              )}
              <Icon size={22} strokeWidth={2.25} className="relative text-indigo" />
              {!collapsed && <span className="relative">{label}</span>}
              {active && !collapsed && <span aria-hidden style={{ color: "var(--ink-indigo)" }} className="relative ml-auto">→</span>}
            </Link>
          );
        })}
      </nav>
      <button onClick={toggle} className="font-label mx-2 mt-2 flex items-center gap-2 rounded-xl px-3 py-2 text-ink hover:bg-sage/40" aria-label="Toggle theme">
        {theme === "dark" ? <Sun size={20} className="text-indigo" /> : <Moon size={20} className="text-indigo" />}{!collapsed && (theme === "dark" ? "Paper" : "Chalkboard")}
      </button>
    </aside>
  );
}
