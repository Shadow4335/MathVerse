import { cn } from "@/lib/utils";
import type { HTMLAttributes } from "react";
export function StickyNote({ rotate = -2, className, children, style, ...p }: HTMLAttributes<HTMLDivElement> & { rotate?: number }) {
  return (
    <div {...p} style={{ transform: `rotate(${rotate}deg)`, ...style }} className={cn("relative bg-butter px-5 pb-4 pt-6 font-label text-lg text-ink border-2 border-indigo/60", className)}>
      <span aria-hidden className="absolute -top-2 left-1/2 h-4 w-16 -translate-x-1/2 -rotate-3 bg-sage/70" />
      {children}
    </div>
  );
}
