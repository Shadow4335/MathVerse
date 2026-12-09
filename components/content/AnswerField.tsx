"use client";
import type { Question } from "@/lib/content/schema";
import { Md } from "./Md";
import { OffsetButton } from "@/components/ui/OffsetButton";

const placeholder = (t: Question["type"]) => t === "explain" ? "Write your reasoning…" : t === "interval" ? "e.g. (-inf, 2) U [3, inf)" : t === "set" ? "e.g. {2, 3}" : t === "tuple" ? "e.g. (1, -2)" : "Your answer";
/** Answer input for every question type. `value` is: option id (mcq), "a,b" (multi_select), "true"/"false", or text. */
export function AnswerField({ q, value, onChange, disabled, onEnter, explain }: { q: Question; value: string; onChange: (v: string) => void; disabled?: boolean; onEnter?: () => void; explain?: boolean }) {
  const picked = value ? value.split(",") : [];
  if (q.type === "mcq" || q.type === "multi_select") {
    const toggle = (id: string) => onChange(q.type === "mcq" ? id : (picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]).join(","));
    return (
      <ul className="space-y-2">{(q.options ?? []).map((o) => (
        <li key={o.id}><label className={"flex cursor-pointer items-start gap-3 rounded-xl border-2 border-indigo/50 px-3 py-2 " + (picked.includes(o.id) ? "bg-butter/60" : "")}>
          <input type={q.type === "mcq" ? "radio" : "checkbox"} name={q.id} checked={picked.includes(o.id)} disabled={disabled} onChange={() => toggle(o.id)} /><Md inline>{o.text}</Md></label>
          {explain && picked.includes(o.id) && <div className="ml-8 mt-1 text-sm"><Md>{o.explanation}</Md></div>}</li>))}</ul>
    );
  }
  if (q.type === "true_false") return <div className="flex gap-3">{["true", "false"].map((v) => <OffsetButton key={v} variant={value === v ? "primary" : "ghost"} onClick={() => onChange(v)} disabled={disabled}>{v === "true" ? "True" : "False"}</OffsetButton>)}</div>;
  return <input value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => e.key === "Enter" && value && onEnter?.()} placeholder={placeholder(q.type)} aria-label="Your answer" className="paper-lines w-full py-1 text-lg text-ink" />;
}
