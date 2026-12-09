"use client";
import { useRef, useState } from "react";
import { OffsetButton } from "@/components/ui/OffsetButton";
import { useMotionSetting, type MotionSetting } from "@/lib/motion";
import { exportAll, importAll } from "@/lib/store/db";

export function SettingsClient() {
  const { setting, set } = useMotionSetting();
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");
  async function doExport() {
    const blob = new Blob([JSON.stringify(await exportAll(), null, 1)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `mathverse-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  }
  async function doImport(f?: File) {
    if (!f) return;
    try { await importAll(JSON.parse(await f.text())); setMsg("Imported. Existing progress was replaced."); } catch (e) { setMsg("Import failed: " + (e as Error).message); }
  }
  return (
    <div className="space-y-8">
      <section className="space-y-2"><h2 className="font-label text-2xl">Animations</h2>
        <div className="flex gap-2">{(["full", "reduced", "off"] as MotionSetting[]).map((m) => (
          <OffsetButton key={m} variant={setting === m ? "primary" : "ghost"} onClick={() => set(m)} aria-pressed={setting === m}>{m[0].toUpperCase() + m.slice(1)}</OffsetButton>))}</div>
      </section>
      <section className="space-y-2"><h2 className="font-label text-2xl">Your data</h2>
        <p className="text-ink">Progress lives only in this browser (IndexedDB). Export it to back it up.</p>
        <div className="flex gap-3"><OffsetButton onClick={doExport}>Export JSON</OffsetButton>
          <OffsetButton variant="secondary" onClick={() => file.current?.click()}>Import JSON</OffsetButton>
          <input ref={file} type="file" accept="application/json" hidden onChange={(e) => doImport(e.target.files?.[0])} /></div>
        {msg && <p role="status" className="text-ink">{msg}</p>}
      </section>
    </div>
  );
}
