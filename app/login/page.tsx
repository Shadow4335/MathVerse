"use client";
import { useState } from "react";
import { HandTitle } from "@/components/ui/HandTitle";
import { OffsetCard } from "@/components/ui/OffsetCard";
import { OffsetButton } from "@/components/ui/OffsetButton";
export default function Login() {
  const [pw, setPw] = useState(""); const [err, setErr] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const r = await fetch("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password: pw }) });
    if (r.ok) location.href = "/"; else setErr("Wrong password.");
  }
  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center px-4">
      <OffsetCard fill="peach" className="w-full space-y-5">
        <HandTitle>Open your notebook</HandTitle>
        <form onSubmit={submit} className="space-y-4">
          <label className="block"><span className="font-label text-lg">Password</span>
            <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus className="paper-lines w-full py-1 text-lg text-ink" /></label>
          {err && <p role="alert" className="text-ink">{err}</p>}
          <OffsetButton type="submit">Enter</OffsetButton>
        </form>
      </OffsetCard>
    </main>
  );
}
