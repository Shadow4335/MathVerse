/* eslint-disable @next/next/no-img-element */
"use client";
import { useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Upload as UploadIcon, ExternalLink, Trash2, Replace, Download, Eye, Search } from "lucide-react";
import { db, type Upload } from "@/lib/store/db";
import { chunkPages, fileToDataUrl, overlap, parseBullets, pdfPages, sha256, shingles } from "@/lib/resources/extract";
import { askTutor } from "@/lib/tutor/client";
import { OffsetCard } from "@/components/ui/OffsetCard";
import { OffsetButton } from "@/components/ui/OffsetButton";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";

interface Doc { id: string; name: string; title: string; docType: string; chapters: number[]; topics: string[]; extraTopics: string[]; hasAnswers: boolean; pages: number; driveUrl?: string }
const TYPES = ["all", "notes", "worksheet", "assignment", "exam", "other"];

export function ResourcesClient() {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [q, setQ] = useState(""); const [type, setType] = useState("all"); const [chapter, setChapter] = useState("all");
  const [busy, setBusy] = useState(""); const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [drive, setDrive] = useState(""); const [preview, setPreview] = useState<{ title: string; url: string; mime: string } | null>(null);
  const [replaceId, setReplaceId] = useState<number | null>(null);
  const uploads = useLiveQuery(() => db.uploads.orderBy("at").reverse().toArray(), [], [] as Upload[]);

  useEffect(() => { fetch("/api/resources").then((r) => r.json()).then((j) => setDocs(j.docs ?? [])).catch(() => setMsg({ ok: false, text: "Could not load the ingested list." })); }, []);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview.url); }, [preview]);

  const shown = useMemo(() => docs.filter((d) => (type === "all" || d.docType === type) && (chapter === "all" || d.chapters.includes(Number(chapter))) && (!q || (d.title + " " + d.topics.join(" ")).toLowerCase().includes(q.toLowerCase()))), [docs, q, type, chapter]);
  const myShown = uploads?.filter((u) => !q || u.name.toLowerCase().includes(q.toLowerCase()));

  async function ingest(file: Blob, name: string, driveUrl?: string, replace?: number | null) {
    setMsg(null); setBusy(`Reading ${name}…`);
    try {
      const buf = await file.arrayBuffer(); const hash = await sha256(buf);
      const dupe = (await db.uploads.where("hash").equals(hash).first());
      if (dupe && dupe.id !== replace) { setMsg({ ok: false, text: `Skipped: identical to your upload "${dupe.name}".` }); return; }
      let pages: string[]; const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(name);
      let note: string | undefined;
      if (isPdf) pages = await pdfPages(new Blob([buf]));
      else if (file.type.startsWith("image/")) {
        setBusy("Reading the image with the tutor (vision)…");
        const r = await askTutor({ messages: [{ role: "user", content: "Transcribe every piece of text and maths in this image exactly. Use LaTeX for maths. Output only the transcription.", images: [await fileToDataUrl(file)] }], mode: "simple", voice: false, onText: () => {} });
        if (!r.text) { setMsg({ ok: false, text: r.error ?? "Image reading failed. Image questions need Gemini (or GROQ_VISION_MODEL)." }); return; }
        pages = [r.text]; note = "Text read by AI vision; may contain mistakes.";
      } else { setMsg({ ok: false, text: "Only PDF or image files are supported." }); return; }
      const all = pages.join(" ");
      if (all.trim().length < 40) { setMsg({ ok: false, text: "No text found (scanned PDF?). Upload page images instead." }); return; }
      // text-overlap dedupe: against my uploads and against the ingested college documents
      const mine = shingles(all);
      for (const c of await db.uploadChunks.toArray()) { if (c.uploadId === replace) continue; if (overlap(mine, shingles(c.text)) > 0.8) { setMsg({ ok: false, text: `Skipped: more than 80% of the text already exists in "${c.title}".` }); return; } }
      const o = await fetch("/api/resources", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sample: all }) }).then((r) => r.json()).catch(() => ({ overlap: 0 }));
      if (o.overlap > 0.8) { setMsg({ ok: false, text: `Skipped: more than 80% of the text matches ingested document ${o.resourceId}.` }); return; }
      if (replace) { await db.uploadChunks.where("uploadId").equals(replace).delete(); await db.uploads.delete(replace); }
      const id = (await db.uploads.add({ name, mime: file.type || "application/pdf", blob: new Blob([buf], { type: file.type }), at: Date.now(), hash, size: buf.byteLength, pages: pages.length, driveUrl, note })) as number;
      const chunks = chunkPages(pages);
      await db.uploadChunks.bulkAdd(chunks.map((c, i) => ({ id: `U${id}-${i}`, uploadId: id, resourceId: `U${id}`, title: name, pages: c.pages, text: c.text })));
      setMsg({ ok: true, text: `Added "${name}": ${pages.length} page(s), ${chunks.length} chunks. The tutor can use it now.${o.overlap > 0.3 ? ` Note: ${(o.overlap * 100) | 0}% overlaps ${o.resourceId}.` : ""}` });
      // suggestions: new topics/questions the document seems to contain
      setBusy("Looking for new topics and questions…");
      const s = await askTutor({ messages: [{ role: "user", content: `Below is text from a student's document. List up to 8 maths topics or practice questions in it that a first-year maths course may not already cover. Reply ONLY as a bullet list, one per line.\n\n${all.slice(0, 6000)}` }], mode: "simple", voice: false, onText: () => {} });
      if (s.text) await db.uploads.update(id, { suggestions: parseBullets(s.text) });
    } catch (e) { setMsg({ ok: false, text: `Failed: ${(e as Error).message}` }); }
    finally { setBusy(""); setReplaceId(null); }
  }

  async function fromDrive() {
    setMsg(null); setBusy("Downloading from Drive…");
    const r = await fetch(`/api/drive?url=${encodeURIComponent(drive)}`);
    if (!r.ok) { setBusy(""); setMsg({ ok: false, text: (await r.json().catch(() => ({}))).error ?? "Download failed." }); return; }
    const blob = await r.blob(); await ingest(new Blob([blob], { type: r.headers.get("content-type") ?? "application/pdf" }), `Drive file ${r.headers.get("x-file-id")?.slice(0, 6)}.pdf`, drive); setDrive("");
  }

  const exportTask = (u: Upload) => {
    const md = `# Task: review uploaded document "${u.name}"\n\nSource: student upload (not official college material).\n\n## Suggested new topics / questions\n${(u.suggestions ?? []).map((x) => `- ${x}`).join("\n") || "- (none found)"}\n\n## What to do\n1. Check the suggestions against content/syllabus.json; keep only real gaps.\n2. Generate lessons or questions for them with \`scripts/gen\` and label them as supplementary.\n3. Run \`npm run verify\` and \`npm run content:check\`.\n`;
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([md], { type: "text/markdown" })); a.download = `task-${u.name.replace(/\W+/g, "_")}.md`; a.click();
  };
  const remove = async (u: Upload) => { if (!confirm(`Remove "${u.name}" and its text from the tutor's search?`)) return; await db.uploadChunks.where("uploadId").equals(u.id!).delete(); await db.uploads.delete(u.id!); };
  const open = (u: Upload) => setPreview({ title: u.name, url: URL.createObjectURL(u.blob), mime: u.mime });

  return (
    <div className="space-y-6">
      <OffsetCard className="space-y-3 p-4">
        <h2 className="font-display text-2xl">Add your own material</h2>
        <p className="text-sm opacity-80">PDF or image, or a public Google Drive link. Everything stays in your browser (IndexedDB); the tutor searches it straight away. It is labelled “Your upload”, never official.</p>
        <div className="flex flex-wrap items-center gap-2">
          <label className="offset offset-hover offset-press font-label inline-flex cursor-pointer items-center gap-2 rounded-[14px_18px_14px_20px] px-4 py-2 text-ink" style={{ ["--fill" as string]: "var(--butter)" }}>
            <UploadIcon size={18} />{replaceId ? "Choose replacement" : "Upload PDF / image"}
            <input type="file" hidden accept="application/pdf,image/*" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) ingest(f, f.name, undefined, replaceId); }} />
          </label>
          <input value={drive} onChange={(e) => setDrive(e.target.value)} placeholder="https://drive.google.com/file/d/…" aria-label="Public Drive link" className="min-w-64 flex-1 rounded-xl border-2 border-indigo bg-card text-ink placeholder:text-ink/50 px-3 py-2" />
          <OffsetButton variant="secondary" disabled={!drive || !!busy} onClick={fromDrive}>Add from Drive</OffsetButton>
        </div>
        {busy && <p role="status" className="font-label">{busy}</p>}
        {msg && <p role={msg.ok ? "status" : "alert"} className={cn("rounded-xl border-2 border-indigo p-2", msg.ok ? "bg-sage/50" : "bg-blush")}>{msg.text}</p>}
      </OffsetCard>

      <div className="flex flex-wrap items-center gap-2">
        <label className="relative flex-1"><Search size={16} className="absolute left-3 top-3" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search documents and topics" aria-label="Search resources" className="w-full rounded-xl border-2 border-indigo bg-card text-ink placeholder:text-ink/50 py-2 pl-9 pr-3" /></label>
        <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Type" className="rounded-xl border-2 border-indigo bg-transparent px-2 py-2">{TYPES.map((t) => <option key={t}>{t}</option>)}</select>
        <select value={chapter} onChange={(e) => setChapter(e.target.value)} aria-label="Chapter" className="rounded-xl border-2 border-indigo bg-transparent px-2 py-2"><option value="all">all chapters</option>{Array.from({ length: 15 }, (_, i) => <option key={i} value={i + 1}>Chapter {i + 1}</option>)}</select>
      </div>

      {!!myShown?.length && (
        <section><h2 className="font-display mb-2 text-2xl">Your uploads</h2>
          <ul className="space-y-3">{myShown.map((u) => (
            <li key={u.id}><OffsetCard className="space-y-2 p-3">
              <div className="flex flex-wrap items-center gap-2"><strong>{u.name}</strong><Badge kind="supplementary">Your upload</Badge><span className="text-sm opacity-70">{u.pages} page(s) · {((u.size ?? 0) / 1024) | 0} KB</span>
                <span className="ml-auto flex gap-1">
                  <button aria-label="Preview" className="rounded-full border-2 border-indigo p-1.5" onClick={() => open(u)}><Eye size={16} /></button>
                  <button aria-label="Export as task" title="Export as task (markdown)" className="rounded-full border-2 border-indigo p-1.5" onClick={() => exportTask(u)}><Download size={16} /></button>
                  <button aria-label="Replace" className="rounded-full border-2 border-indigo p-1.5" onClick={() => { setReplaceId(u.id!); setMsg({ ok: true, text: `Replacing "${u.name}": choose the new file above.` }); }}><Replace size={16} /></button>
                  <button aria-label="Remove" className="rounded-full border-2 border-indigo p-1.5" onClick={() => remove(u)}><Trash2 size={16} /></button>
                </span></div>
              {u.note && <p className="text-xs opacity-70">{u.note}</p>}
              {u.driveUrl && <a href={u.driveUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm underline"><ExternalLink size={14} />Drive link</a>}
              {!!u.suggestions?.length && <div><p className="font-label text-sm">AI suggestions (check before trusting):</p><ul className="ml-5 list-disc text-sm">{u.suggestions.map((s, i) => <li key={i}>{s}</li>)}</ul></div>}
            </OffsetCard></li>))}</ul></section>
      )}

      <section><h2 className="font-display mb-2 text-2xl">College material ({shown.length})</h2>
        {!docs.length && <p className="opacity-70">No ingested documents found. Run <code>npm run ingest</code>.</p>}
        <ul className="grid grid-cols-1 gap-3 break-words md:grid-cols-2 [&>li]:min-w-0">{shown.map((d) => (
          <li key={d.id}><OffsetCard className="h-full space-y-1 p-3">
            <div className="flex items-start gap-2"><strong className="flex-1">{d.title}</strong><Badge kind="official">{`College ${d.docType}`}</Badge></div>
            <p className="text-sm opacity-70">{d.id} · {d.pages} pages · {d.chapters.length ? `Ch ${d.chapters.join(", ")}` : "no chapter"} · {d.hasAnswers ? "has answer key" : "no answer key"}</p>
            {!!d.topics.length && <p className="text-sm">{d.topics.slice(0, 5).join(" · ")}</p>}
            {d.driveUrl && <a href={d.driveUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm underline"><ExternalLink size={14} />Open in Drive</a>}
          </OffsetCard></li>))}</ul></section>

      {preview && (
        <div role="dialog" aria-label={`Preview ${preview.title}`} className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={() => setPreview(null)}>
          <div className="h-[85vh] w-full max-w-4xl overflow-auto rounded-2xl border-[3px] border-indigo bg-paper p-2" onClick={(e) => e.stopPropagation()}>
            <button className="font-label mb-2 rounded-full border-2 border-indigo px-3" onClick={() => setPreview(null)}>Close</button>
            {preview.mime.startsWith("image/") ? <img src={preview.url} alt={preview.title} className="mx-auto max-h-full" /> : <iframe src={preview.url} title={preview.title} className="h-[78vh] w-full" />}
          </div>
        </div>
      )}
    </div>
  );
}
