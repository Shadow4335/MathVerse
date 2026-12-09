import katex from "katex";
import { cn } from "@/lib/utils";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function tex(src: string, display: boolean) {
  try { return katex.renderToString(src, { displayMode: display, throwOnError: false, output: "html", strict: "ignore" }); }
  catch { return `<code>${esc(src)}</code>`; }
}
/** Minimal Markdown: paragraphs, lists, **bold**, *italic*, `code`, $inline$ and $$display$$ maths (KaTeX). */
export function mdToHtml(md: string): string {
  const slots: string[] = [];
  let s = md.replace(/\$\$([\s\S]+?)\$\$/g, (_m, t) => `\u0000${slots.push(`<div class="my-3 overflow-x-auto">${tex(t.trim(), true)}</div>`) - 1}\u0000`)
            .replace(/\$(?!\s)([^$\n]+?)(?<!\s)\$(?!\d)/g, (_m, t) => `\u0000${slots.push(tex(t.trim(), false)) - 1}\u0000`);
  const slot = (h: string) => `\u0000${slots.push(h) - 1}\u0000`;
  // Plain-text maths the generator left unmarked: x^2, a != 0, >=, <=
  s = s.replace(/\b([A-Za-z])\^(\d+|\{[^}]+\})/g, (_m, b, e) => slot(tex(`${b}^${e}`, false))).replace(/!=/g, () => slot(tex("\\ne", false))).replace(/>=/g, () => slot(tex("\\ge", false))).replace(/<=/g, () => slot(tex("\\le", false)));
  s = esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
  const blocks = s.split(/\n{2,}/).map((b) => {
    const lines = b.split("\n");
    if (lines.every((l) => /^\s*[-*]\s+/.test(l))) return `<ul class="ml-6 list-disc space-y-1">${lines.map((l) => `<li>${l.replace(/^\s*[-*]\s+/, "")}</li>`).join("")}</ul>`;
    if (lines.every((l) => /^\s*\d+[.)]\s+/.test(l))) return `<ol class="ml-6 list-decimal space-y-1">${lines.map((l) => `<li>${l.replace(/^\s*\d+[.)]\s+/, "")}</li>`).join("")}</ol>`;
    return b.startsWith("\u0000") && b.endsWith("\u0000") && !b.slice(1, -1).includes("\u0000") ? b : `<p>${b.replace(/\n/g, "<br/>")}</p>`;
  });
  return blocks.join("\n").replace(/\u0000(\d+)\u0000/g, (_m, i) => slots[Number(i)]);
}
export function Md({ children, className, inline }: { children: string; className?: string; inline?: boolean }) {
  const html = mdToHtml(children ?? "");
  return inline
    ? <span className={className} dangerouslySetInnerHTML={{ __html: html.replace(/^<p>|<\/p>$/g, "") }} />
    : <div className={cn("space-y-3 leading-[1.7] [&_code]:font-mono", className)} dangerouslySetInnerHTML={{ __html: html }} />;
}
