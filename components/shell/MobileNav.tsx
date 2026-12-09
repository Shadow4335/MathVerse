"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { MoreHorizontal, Moon, Sun, X } from "lucide-react";
import { NAV } from "./nav";
import { useTheme } from "./Sidebar";
import { cn } from "@/lib/utils";

const PRIMARY = ["/", "/chapters", "/practice", "/lab", "/tutor"];
/** Phone nav: 5 main tabs plus a "More" sheet (every other page and the theme switch), so nothing is hidden in a scroller. */
export function MobileNav() {
  const path = usePathname();
  const [more, setMore] = useState(false);
  const { theme, toggle } = useTheme();
  useEffect(() => setMore(false), [path]);
  const main = NAV.filter((n) => PRIMARY.includes(n.href)); const rest = NAV.filter((n) => !PRIMARY.includes(n.href));
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  const restActive = rest.some((n) => isActive(n.href));
  const tab = "font-label flex min-h-12 flex-1 flex-col items-center justify-center rounded-xl px-1 py-1 text-xs text-ink";
  return (
    <>
      {more && (
        <div role="dialog" aria-label="More pages" className="fixed inset-0 z-50 bg-black/40 md:hidden" onClick={() => setMore(false)}>
          <div className="absolute inset-x-0 bottom-0 rounded-t-3xl border-t-[3px] border-indigo bg-paper p-4 pb-6" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between"><span className="font-display text-2xl">More</span><button aria-label="Close" className="grid h-11 w-11 place-items-center" onClick={() => setMore(false)}><X /></button></div>
            <div className="grid grid-cols-3 gap-2">
              {rest.map(({ href, label, icon: Icon }) => (
                <Link key={href} href={href} className={cn("font-label flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-indigo text-ink", isActive(href) ? "bg-peach on-pastel" : "bg-card")}><Icon size={22} className="text-indigo" />{label}</Link>
              ))}
              <button onClick={toggle} className="font-label flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-indigo bg-card text-ink">{theme === "dark" ? <Sun size={22} className="text-indigo" /> : <Moon size={22} className="text-indigo" />}{theme === "dark" ? "Paper" : "Chalkboard"}</button>
            </div>
          </div>
        </div>
      )}
      <nav aria-label="Mobile" className="fixed inset-x-0 bottom-0 z-40 flex border-t-[2.5px] border-indigo bg-card px-1 py-1 md:hidden">
        {main.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={isActive(href) ? "page" : undefined} className={cn(tab, isActive(href) && "bg-peach on-pastel")}><Icon size={22} className="text-indigo" />{label}</Link>
        ))}
        <button onClick={() => setMore(true)} aria-label="More pages" className={cn(tab, restActive && "bg-peach on-pastel")}><MoreHorizontal size={22} className="text-indigo" />More</button>
      </nav>
    </>
  );
}
