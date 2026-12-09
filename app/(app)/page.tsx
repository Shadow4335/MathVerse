"use client";
import { ContinueButton } from "@/components/content/ContinueButton";
import { motion } from "motion/react";
import { Blob } from "@/components/ui/Blob";
import { HandTitle } from "@/components/ui/HandTitle";
import { OffsetButton } from "@/components/ui/OffsetButton";
import { Lightbulb, Medal, Calendar, Pencil, Compass, AppleBooks, ScribbleLoop, Star, Starburst } from "@/components/doodles";
import { useAmbient } from "@/lib/motion";

export default function Home() {
  const { ref, active } = useAmbient<HTMLDivElement>();
  const A = (d: number) => (active ? { animate: { rotate: [0, 3, -3, 0] }, transition: { duration: 5, repeat: Infinity, delay: d } } : {});
  return (
    <div ref={ref} className="relative mx-auto min-h-[700px] w-full max-w-5xl">
      <div className="absolute -left-2 top-6 hidden sm:block"><Lightbulb size={150} /></div>
      <motion.div {...A(0.5)} className="absolute left-[12%] top-0 hidden sm:block"><Medal size={110} /></motion.div>
      <div className="absolute right-[16%] -top-2 hidden sm:block"><ScribbleLoop size={170} /></div>
      <div className="absolute -left-2 top-[50%] hidden sm:block"><Calendar size={150} /></div>
      <div className="absolute bottom-0 left-[6%] hidden sm:block"><Starburst size={150} /></div>
      <div className="absolute -right-2 top-[6%] hidden sm:block"><Compass size={130} /></div>
      <div className="absolute bottom-0 -right-2 hidden sm:block"><AppleBooks size={150} /></div>
      <div className="absolute right-[2%] top-[42%] hidden sm:block"><Pencil size={140} /></div>
      <Star className="absolute left-[22%] top-[66%]" /><Star className="absolute right-[20%] top-[56%]" size={56} />
      <Blob shape="bubble" className="relative mx-auto mt-24 h-[520px] w-[min(580px,100%)]">
        <div className="flex max-w-[340px] flex-col items-center gap-6 px-4 pb-6 text-center">
          <HandTitle className="text-4xl sm:text-5xl">Understand mathematics. One concept at a time.</HandTitle>
          <div className="flex flex-wrap justify-center gap-3"><ContinueButton /><OffsetButton href="/chapters">Start learning</OffsetButton><OffsetButton variant="secondary" href="/practice">Practice</OffsetButton></div>
        </div>
      </Blob>
    </div>
  );
}
