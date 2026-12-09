import { cn } from "@/lib/utils";
import type { HTMLAttributes } from "react";
export type Fill = "peach" | "sage" | "butter" | "blush" | "gold";
export const fillVar = (f: Fill) => `var(--${f})`;
/** Chapter colour cycles peach / sage / butter. */
export const chapterFill = (n: number): Fill => (["peach", "sage", "butter"] as const)[(n - 1) % 3];

export function OffsetCard({ fill = "peach", hover = false, className, style, ...p }: HTMLAttributes<HTMLDivElement> & { fill?: Fill; hover?: boolean }) {
  return <div {...p} style={{ ["--fill" as string]: fillVar(fill), ...style }} className={cn("offset rounded-[22px_26px_20px_28px] p-5", hover && "offset-hover", className)} />;
}
