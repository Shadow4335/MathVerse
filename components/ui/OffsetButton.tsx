"use client";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { ButtonHTMLAttributes, ReactNode } from "react";
type V = "primary" | "secondary" | "ghost";
const fills: Record<V, string> = { primary: "var(--butter)", secondary: "var(--sage)", ghost: "transparent" };
export function OffsetButton({ variant = "primary", href, className, children, ...p }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: V; href?: string; children?: ReactNode }) {
  const cls = cn("font-label inline-flex items-center gap-2 rounded-[14px_18px_14px_20px] px-5 py-2 text-lg text-ink",
    variant === "ghost" ? "border-[2.5px] border-indigo bg-transparent hover:bg-sage/30" : "offset offset-hover offset-press", className);
  const style = { ["--fill" as string]: fills[variant] };
  return href ? <Link href={href} className={cls} style={style}>{children}</Link> : <button {...p} className={cls} style={style}>{children}</button>;
}
