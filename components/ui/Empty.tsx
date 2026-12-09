import { AppleBooks } from "@/components/doodles";
import { HandTitle } from "./HandTitle";
export function Empty({ title = "Nothing here yet", note }: { title?: string; note: string }) {
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <AppleBooks size={150} /><HandTitle as="h2" className="text-4xl">{title}</HandTitle>
      <p className="max-w-md text-ink">{note}</p>
    </div>
  );
}
