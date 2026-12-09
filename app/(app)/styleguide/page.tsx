"use client";
import { useState } from "react";
import { OffsetCard } from "@/components/ui/OffsetCard";
import { OffsetButton } from "@/components/ui/OffsetButton";
import { Blob } from "@/components/ui/Blob";
import { HandTitle } from "@/components/ui/HandTitle";
import { StickyNote } from "@/components/ui/StickyNote";
import { Badge } from "@/components/ui/Badge";
import { DoodleIcon } from "@/components/ui/DoodleIcon";
import { HERO_DOODLES, Starburst } from "@/components/doodles";
import { celebrate, shake } from "@/lib/motion";
import { chapterFill } from "@/components/ui/OffsetCard";

const swatches = ["paper", "grid", "ink", "ink-indigo", "peach", "peach-soft", "butter", "gold", "sage", "sage-deep", "blush", "white"];
export default function Styleguide() {
  const [box, setBox] = useState<HTMLElement | null>(null);
  return (
    <div className="space-y-12 pb-12">
      <HandTitle className="text-5xl">Styleguide</HandTitle>
      <section className="space-y-3"><h2 className="font-label text-2xl">Colour tokens</h2>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">{swatches.map((s) => (
          <div key={s} className="text-center"><div className="h-12 border-2 border-indigo" style={{ background: `var(--${s})` }} /><span className="font-mono text-xs text-ink">{s}</span></div>))}</div></section>
      <section className="space-y-3"><h2 className="font-label text-2xl">Type</h2>
        <HandTitle as="h2" className="text-4xl">Gochi Hand display</HandTitle><p className="font-label text-xl">Patrick Hand label</p>
        <p className="max-w-[70ch] text-lg leading-[1.7]">Nunito reading text. The quadratic formula is <em>x</em> = (−<em>b</em> ± √(<em>b</em>² − 4<em>ac</em>)) / 2<em>a</em>. <span className="font-mono">JetBrains Mono 12.5</span></p></section>
      <section className="space-y-3"><h2 className="font-label text-2xl">Buttons and badges</h2>
        <div className="flex flex-wrap gap-4"><OffsetButton>Primary</OffsetButton><OffsetButton variant="secondary">Secondary</OffsetButton><OffsetButton variant="ghost">Ghost</OffsetButton></div>
        <div className="flex flex-wrap gap-3"><Badge kind="official" /><Badge kind="supplementary" /><Badge kind="verified" /><Badge kind="unverified" /></div></section>
      <section className="space-y-3"><h2 className="font-label text-2xl">Cards</h2>
        <div className="grid gap-6 sm:grid-cols-3">{(["peach", "sage", "butter"] as const).map((f) => <OffsetCard key={f} fill={f} hover>Offset card, {f} fill. Hover me.</OffsetCard>)}</div>
        <label className="block max-w-sm"><span className="font-label">Notebook input</span><input className="paper-lines w-full py-1 text-lg" defaultValue="x + 2 = 5" /></label></section>
      <section className="space-y-3"><h2 className="font-label text-2xl">Blobs, sticky note, motion</h2>
        <div className="flex flex-wrap items-center gap-8">
          <Blob shape="bubble" morph className="h-44 w-56"><span className="font-label text-xl">Tutor bubble</span></Blob>
          <Blob shape="lumpy" fill="var(--sage)" className="h-36 w-44"><span className="font-label text-xl">Sage blob</span></Blob>
          <StickyNote rotate={-3}>Sticky note: +20 XP</StickyNote>
          <div ref={setBox} className="border-2 border-indigo bg-card px-4 py-2">Shake target</div>
          <OffsetButton variant="secondary" onClick={() => shake(box)}>Shake</OffsetButton>
          <OffsetButton onClick={(e) => celebrate("stars", { x: e.clientX, y: e.clientY })}>Celebrate</OffsetButton></div></section>
      <section className="space-y-3"><h2 className="font-label text-2xl">Hero doodles (draw on view)</h2>
        <div className="flex flex-wrap items-end gap-6">{Object.entries(HERO_DOODLES).map(([n, D]) => <figure key={n} className="text-center"><D size={110} /><figcaption className="font-mono text-xs">{n}</figcaption></figure>)}<Starburst size={100} /></div></section>
      <section className="space-y-3"><h2 className="font-label text-2xl">Chapter icons</h2>
        <div className="flex flex-wrap gap-4">{Array.from({ length: 15 }, (_, i) => <div key={i} className="text-center"><DoodleIcon chapter={i + 1} fill={chapterFill(i + 1)} /><div className="font-display text-xl">{String(i + 1).padStart(2, "0")}</div></div>)}</div></section>
    </div>
  );
}
