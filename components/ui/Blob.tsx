"use client";
import { motion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import { BLOBS, BLOB_ORDER, type BlobName } from "./blobs";
import { useIsFull } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Pastel blob with indigo outline offset behind, children centred on top. morph cycles the 3 shapes. */
export function Blob({ shape = "bubble", fill = "var(--peach)", outline = true, morph = false, className, children }:
  { shape?: BlobName; fill?: string; outline?: boolean; morph?: boolean; className?: string; children?: ReactNode }) {
  const full = useIsFull();
  const [i, setI] = useState(BLOB_ORDER.indexOf(shape));
  useEffect(() => { if (!morph || !full) return; const t = setInterval(() => setI((x) => (x + 1) % 3), 2400); return () => clearInterval(t); }, [morph, full]);
  const d = BLOBS[morph ? BLOB_ORDER[i] : shape];
  return (
    <div className={cn("relative", className)}>
      <svg viewBox="0 0 200 200" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
        <motion.path animate={{ d }} transition={{ duration: 1.6, ease: "easeInOut" }} d={d} fill={fill} />
        {outline && <motion.path animate={{ d }} transition={{ duration: 1.6, ease: "easeInOut" }} d={d} fill="none" stroke="var(--ink-indigo)" strokeWidth={2.5} strokeLinecap="round" vectorEffect="non-scaling-stroke" transform="translate(5 5)" style={{ filter: "url(#wobble)" }} />}
      </svg>
      <div className="relative flex h-full w-full items-center justify-center">{children}</div>
    </div>
  );
}
