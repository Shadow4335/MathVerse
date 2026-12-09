"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "./nav";
import { cn } from "@/lib/utils";
export function MobileNav() {
  const path = usePathname();
  return (
    <nav aria-label="Mobile" className="fixed inset-x-0 bottom-0 z-40 flex overflow-x-auto border-t-[2.5px] border-indigo bg-card px-1 py-1 md:hidden">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = href === "/" ? path === "/" : path.startsWith(href);
        return <Link key={href} href={href} className={cn("font-label flex min-w-16 flex-col items-center rounded-xl px-2 py-1 text-xs text-ink", active && "bg-peach")}><Icon size={20} className="text-indigo" />{label}</Link>;
      })}
    </nav>
  );
}
