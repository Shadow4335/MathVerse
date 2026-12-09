"use client";
import { AnimatePresence, motion } from "motion/react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { pageTransition, pageTransitionReduced, useMotionSetting } from "@/lib/motion";
export function PageTransition({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { effective } = useMotionSetting();
  if (effective === "off") return <>{children}</>;
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={path} variants={effective === "full" ? pageTransition : pageTransitionReduced} initial="initial" animate="animate" exit="exit">{children}</motion.div>
    </AnimatePresence>
  );
}
