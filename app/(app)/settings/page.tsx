import { HandTitle } from "@/components/ui/HandTitle";
import { OffsetCard } from "@/components/ui/OffsetCard";
import { Badge } from "@/components/ui/Badge";
import { SettingsClient } from "@/components/settings/SettingsClient";
export const dynamic = "force-dynamic";
const has = (k: string) => Boolean(process.env[k]);
export default function Settings() {
  const rows: { name: string; ok: boolean; detail: string }[] = [
    { name: "GEMINI_API_KEY", ok: has("GEMINI_API_KEY"), detail: `model: ${process.env.GEMINI_MODEL ?? "default"}` },
    { name: "GROQ_API_KEY", ok: has("GROQ_API_KEY"), detail: `model: ${process.env.GROQ_MODEL ?? "default"}` },
    { name: "GROQ_VISION_MODEL", ok: has("GROQ_VISION_MODEL"), detail: "optional: image questions via Groq" },
    { name: "GROQ_WHISPER_MODEL", ok: has("GROQ_WHISPER_MODEL"), detail: "voice fallback transcription" },
    { name: "APP_PASSWORD", ok: has("APP_PASSWORD"), detail: "password gate" },
  ];
  return (
    <div className="space-y-8">
      <HandTitle className="text-5xl">Settings</HandTitle>
      <OffsetCard fill="sage" className="space-y-3"><h2 className="font-label text-2xl">Configuration status</h2>
        <ul className="space-y-1">{rows.map((r) => (
          <li key={r.name} className="flex flex-wrap items-center gap-3"><code className="font-mono text-ink">{r.name}</code>
            <Badge kind={r.ok ? "verified" : "unverified"}>{r.ok ? "Set" : `Not configured: set ${r.name}`}</Badge><span className="text-sm text-ink">{r.detail}</span></li>))}</ul>
        <p className="text-sm text-ink">Checked on the server. Key values are never sent to the browser.</p>
      </OffsetCard>
      <SettingsClient />
    </div>
  );
}
