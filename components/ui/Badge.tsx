import { cn } from "@/lib/utils";
import { BookOpen, Pencil, Check, HelpCircle } from "lucide-react";
const kinds = {
  official: { bg: "var(--sage)", label: "Official", Icon: BookOpen },
  supplementary: { bg: "var(--blush)", label: "Supplementary", Icon: Pencil },
  verified: { bg: "var(--butter)", label: "Verified", Icon: Check },
  unverified: { bg: "var(--gold)", label: "Unverified", Icon: HelpCircle },
} as const;
export type BadgeKind = keyof typeof kinds;
export function Badge({ kind, children, className }: { kind: BadgeKind; children?: string; className?: string }) {
  const { bg, label, Icon } = kinds[kind];
  return (
    <span style={{ background: bg }} className={cn("on-pastel font-label inline-flex items-center gap-1 rounded-[12px_16px_12px_18px] border-2 border-indigo px-2.5 py-0.5 text-sm text-ink", className)}>
      <Icon size={14} strokeWidth={2.25} />{children ?? label}
    </span>
  );
}
