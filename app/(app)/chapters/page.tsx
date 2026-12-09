import Link from "next/link";
import syllabus from "@/content/syllabus.json";
import { OffsetCard, chapterFill } from "@/components/ui/OffsetCard";
import { DoodleIcon } from "@/components/ui/DoodleIcon";
import { HandTitle } from "@/components/ui/HandTitle";
import { getLessons } from "@/lib/content/load";
export default function Chapters() {
  return (
    <div className="space-y-8">
      <HandTitle className="text-5xl">Chapters</HandTitle>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {syllabus.chapters.map((c) => (
          <Link key={c.id} href={`/chapters/${c.slug}`}>
            <OffsetCard fill={chapterFill(c.number)} hover className="flex h-full items-center gap-4">
              <DoodleIcon chapter={c.number} fill={chapterFill(c.number)} />
              <div><div className="font-display text-3xl text-ink">{String(c.number).padStart(2, "0")}</div><div className="font-label text-lg text-ink">{c.title}</div><div className="text-sm text-ink">{c.topics.length} topics · {getLessons(c.number).length ? `${getLessons(c.number).length} lessons ready` : "lessons coming soon"}</div></div>
            </OffsetCard>
          </Link>
        ))}
      </div>
    </div>
  );
}
