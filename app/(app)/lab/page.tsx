"use client";
import Link from "next/link";
import { TOOLS } from "@/components/lab/tools";
import { HandTitle } from "@/components/ui/HandTitle";
import { OffsetCard, chapterFill } from "@/components/ui/OffsetCard";
import { DoodleIcon } from "@/components/ui/DoodleIcon";
export default function Lab() {
  return (
    <div className="space-y-8">
      <HandTitle className="text-5xl">Maths Lab</HandTitle>
      <p className="text-ink">Twelve calculators that show their working. Every tool keeps its inputs in the page link, so you can share a result.</p>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{TOOLS.map((t, i) => (
        <Link key={t.id} href={`/lab/${t.id}`}><OffsetCard fill={chapterFill(i + 1)} hover className="flex h-full gap-4"><DoodleIcon icon={t.icon} fill={chapterFill(i + 1)} /><div><div className="font-label text-xl text-ink">{t.title}</div><div className="text-sm text-ink">{t.blurb}</div></div></OffsetCard></Link>))}</div>
    </div>
  );
}
