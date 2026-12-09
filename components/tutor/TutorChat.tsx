/* eslint-disable @next/next/no-img-element */
"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Image as ImageIcon, FileText, Mic, MicOff, Send, Square, Trash2, Plus, X, Volume2, VolumeX, Pause, Play, Repeat, RotateCw } from "lucide-react";
import { db, type ChatMsg } from "@/lib/store/db";
import { mdToHtml } from "@/components/content/Md";
import { askTutor, CHIPS, normalizeMd } from "@/lib/tutor/client";
import { MODES, MODE_LABEL, type Mode, type PageContext } from "@/lib/tutor/prompt-shared";
import { fileToDataUrl, pdfPages } from "@/lib/resources/extract";
import { useVoice } from "@/lib/speech/useVoice";
import { errorMessage } from "@/lib/speech/voiceMachine";
import { Blob } from "@/components/ui/Blob";
import { Lightbulb } from "@/components/doodles";
import { cn } from "@/lib/utils";

interface Cfg { gemini: boolean; groq: boolean; groqVision: boolean }
const tag = (m: ChatMsg) => (m.provider ? (m.fallback ? `via ${m.provider === "groq" ? "Groq" : "Gemini"} (fallback)` : `via ${m.provider === "groq" ? "Groq" : "Gemini"}`) : "");

export function TutorChat({ chatId = "main", context, compact = false }: { chatId?: string; context?: PageContext; compact?: boolean }) {
  const msgs = useLiveQuery(() => db.chats.where("chatId").equals(chatId).sortBy("at"), [chatId], [] as ChatMsg[]);
  const [mode, setMode] = useState<Mode>("simple");
  const [input, setInput] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [ctx, setCtx] = useState<PageContext | undefined>(context);
  const [streaming, setStreaming] = useState<string | null>(null);
  const [err, setErr] = useState<{ text: string; retry?: boolean } | null>(null);
  const [cfg, setCfg] = useState<Cfg | null>(null);
  const [voiceOn, setVoiceOn] = useState(false);
  const [lastRetry, setLastRetry] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const lastSpoken = useRef("");
  const inputRef = useRef(input); inputRef.current = input;

  useEffect(() => { setCtx(context); }, [context?.lesson, context?.formulaId, context?.questionId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { fetch("/api/config").then((r) => r.json()).then(setCfg).catch(() => setCfg(null)); }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [msgs.length, streaming]);

  const voice = useVoice({ groqConfigured: !!cfg?.groq, onTranscript: (t, final) => { setInput(t); if (final && t.trim()) { /* keep editable: user presses Send */ } } });
  const listening = voice.state.status === "listening";

  const send = useCallback(async (textIn?: string) => {
    const text = (textIn ?? inputRef.current).trim();
    if (!text && !images.length) return;
    if (streaming !== null) return;
    voice.stopSpeaking(); setErr(null); setLastRetry(null);
    const userMsg: ChatMsg = { chatId, role: "user", content: text, images: images.length ? images : undefined, at: Date.now() };
    await db.chats.add(userMsg);
    setInput(""); setImages([]); setStreaming("");
    const history = [...(msgs ?? []), userMsg].slice(-12).map((m) => ({ role: m.role, content: m.content, images: m.images }));
    abort.current = new AbortController();
    const r = await askTutor({ messages: history, mode, voice: voiceOn, context: ctx, signal: abort.current.signal, onText: (t) => setStreaming(t) });
    setStreaming(null);
    if (r.text) await db.chats.add({ chatId, role: "assistant", content: r.text, provider: r.provider, fallback: r.fallback, at: Date.now() + 1 });
    if (!r.ok) {
      if (r.lost) setErr({ text: "Connection lost — retry", retry: true });
      else if (r.missing) setErr({ text: "Not configured: set GEMINI_API_KEY and/or GROQ_API_KEY in .env.local." });
      else setErr({ text: r.error ?? "Something went wrong.", retry: true });
      setLastRetry(text);
    } else if (voiceOn && r.text) { lastSpoken.current = r.text; voice.speak(normalizeMd(r.text)); }
  }, [images, streaming, msgs, mode, voiceOn, ctx, chatId, voice]);

  const onImage = async (f?: File | null) => {
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) { setErr({ text: "Image is over 5 MB." }); return; }
    setImages((x) => [...x, ...[]]); setImages([await fileToDataUrl(f)]);
  };
  const onPdf = async (f?: File | null) => {
    if (!f) return;
    try { const pages = await pdfPages(f); setInput((x) => `${x}${x ? "\n\n" : ""}Worksheet "${f.name}":\n${pages.join("\n").slice(0, 7000)}`); }
    catch { setErr({ text: "Could not read that PDF." }); }
  };
  const newChat = async () => { abort.current?.abort(); voice.stopSpeaking(); await db.chats.where("chatId").equals(chatId).delete(); setErr(null); setInput(""); };

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.code === "Space" && e.target instanceof HTMLElement && e.target.dataset.micfocus === "1") { e.preventDefault(); if (listening) voice.stopListening(); else voice.startListening(); }
    };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [listening, voice]);

  const noKeys = cfg && !cfg.gemini && !cfg.groq;
  const status = voice.state.status;
  const micDisabled = voice.cap.cap === "none";

  return (
    <div className={cn("flex min-h-0 flex-col", compact ? "h-full" : "h-[calc(100vh-9rem)]")}>
      {noKeys && <div role="alert" className="mb-2 rounded-xl border-2 border-indigo bg-gold p-3 font-label text-ink">Not configured: set GEMINI_API_KEY or GROQ_API_KEY in .env.local to use the tutor.</div>}
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <div role="tablist" aria-label="Teaching mode" className="flex flex-wrap gap-1">
          {MODES.map((m) => (
            <button key={m} role="tab" aria-selected={mode === m} onClick={() => setMode(m)} className={cn("font-label rounded-full border-2 border-indigo px-3 py-0.5 text-sm text-ink", mode === m ? "bg-butter" : "bg-transparent hover:bg-sage/30")}>{MODE_LABEL[m]}</button>
          ))}
        </div>
        <button onClick={newChat} className="font-label ml-auto flex items-center gap-1 rounded-full border-2 border-indigo px-3 py-0.5 text-sm hover:bg-blush/40" aria-label="New chat"><Plus size={14} />New chat</button>
        <button onClick={newChat} className="font-label flex items-center gap-1 rounded-full border-2 border-indigo px-3 py-0.5 text-sm hover:bg-blush/40" aria-label="Clear chat"><Trash2 size={14} />Clear</button>
      </div>
      {ctx && (ctx.lesson || ctx.formulaId || ctx.questionId) && (
        <div className="mb-2"><span className="font-label inline-flex items-center gap-1 rounded-full border-2 border-indigo bg-sage/60 px-3 py-0.5 text-sm">Context: {ctx.label ?? ctx.lesson ?? ctx.formulaId ?? ctx.questionId}<button aria-label="Remove context" onClick={() => setCtx(undefined)}><X size={14} /></button></span></div>
      )}

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1" aria-live="polite">
        {!msgs?.length && streaming === null && (
          <div className="mx-auto mt-8 flex max-w-md flex-col items-center gap-3 text-center"><Lightbulb size={72} /><p className="font-hand text-2xl text-indigo">Ask me anything about the course.</p><p className="text-sm opacity-70">Try: “I don’t understand quadratic equations”, or attach a photo of a problem.</p></div>
        )}
        {msgs?.map((m) => <Bubble key={m.id} m={m} spokenIdx={voice.spoken && m.role === "assistant" && m.content === lastSpoken.current ? voice.spoken : null} />)}
        {streaming !== null && (streaming ? <Bubble m={{ chatId, role: "assistant", content: streaming, at: 0 }} /> : <Thinking />)}
        {err && (
          <div role="alert" className="rounded-xl border-2 border-indigo bg-blush p-3 text-ink">
            {err.text} {err.retry && lastRetry !== null && <button className="font-label ml-2 inline-flex items-center gap-1 underline" onClick={() => send(lastRetry)}><RotateCw size={14} />Retry</button>}
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="mt-2 flex gap-1 overflow-x-auto pb-1 md:flex-wrap">
        {CHIPS.map((c) => <button key={c.label} disabled={streaming !== null} onClick={() => send(c.prompt)} className="font-label rounded-full border-2 border-indigo/60 px-3 py-0.5 text-sm text-ink hover:bg-peach/50 disabled:opacity-40">{c.label}</button>)}
      </div>

      {voiceOn && (
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl border-2 border-indigo/50 p-2 text-sm">
          <button className="rounded-full border-2 border-indigo p-1" aria-label={voice.muted ? "Unmute" : "Mute"} onClick={() => voice.setMuted(!voice.muted)}>{voice.muted ? <VolumeX size={16} /> : <Volume2 size={16} />}</button>
          {status === "speaking" && <button className="rounded-full border-2 border-indigo p-1" aria-label="Pause" onClick={voice.pause}><Pause size={16} /></button>}
          {status === "paused" && <button className="rounded-full border-2 border-indigo p-1" aria-label="Resume" onClick={voice.resume}><Play size={16} /></button>}
          {(status === "speaking" || status === "paused") && <button className="rounded-full border-2 border-indigo p-1" aria-label="Stop speaking" onClick={voice.stopSpeaking}><Square size={16} /></button>}
          <button className="rounded-full border-2 border-indigo p-1" aria-label="Repeat last answer" onClick={() => lastSpoken.current && voice.repeat(normalizeMd(lastSpoken.current))}><Repeat size={16} /></button>
          <label className="flex items-center gap-1">Speed<input type="range" min={0.5} max={2} step={0.25} value={voice.rate} onChange={(e) => voice.setRate(Number(e.target.value))} aria-label="Speech speed" /><span className="w-8">{voice.rate}×</span></label>
          <select aria-label="Voice" value={voice.voiceName} onChange={(e) => voice.setVoice(e.target.value)} className="max-w-40 rounded border-2 border-indigo bg-transparent px-1">
            <option value="">Default voice</option>{voice.voices.map((v) => <option key={v.name} value={v.name}>{v.name}</option>)}
          </select>
        </div>
      )}
      {status === "error" && <div role="alert" className="mt-2 rounded-xl border-2 border-indigo bg-blush p-2 text-sm">{errorMessage(voice.state.error)}</div>}
      {voiceOn && micDisabled && status !== "error" && <div className="mt-2 text-sm opacity-80">{errorMessage(voice.cap.reason)}</div>}

      {images.length > 0 && <div className="mt-2 flex gap-2">{images.map((src, i) => (<div key={i} className="relative"><img src={src} alt="Attached" className="h-16 rounded border-2 border-indigo" /><button aria-label="Remove image" className="absolute -right-2 -top-2 rounded-full bg-white" onClick={() => setImages([])}><X size={16} /></button></div>))}</div>}

      <form className="mt-2 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <button type="button" data-micfocus="1" disabled={micDisabled && !voiceOn} aria-label={listening ? "Stop listening" : "Start voice input"} aria-pressed={listening}
          onClick={() => { if (!voiceOn) setVoiceOn(true); if (listening) voice.stopListening(); else voice.startListening(); }}
          className="relative grid h-12 w-12 shrink-0 place-items-center" title={micDisabled ? errorMessage(voice.cap.reason) : "Voice (Space)"}>
          <Blob shape="bubble" fill={listening ? "var(--blush)" : "var(--peach)"} className="absolute inset-0" morph={listening} />
          <span className="relative" style={{ transform: `scale(${1 + voice.level * 0.5})`, transition: "transform 80ms" }}>{micDisabled ? <MicOff size={20} /> : <Mic size={20} />}</span>
        </button>
        <label className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full border-2 border-indigo hover:bg-sage/30" title="Attach image (max 5 MB)"><ImageIcon size={18} /><input type="file" accept="image/*" hidden onChange={(e) => onImage(e.target.files?.[0])} /></label>
        <label className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full border-2 border-indigo hover:bg-sage/30" title="Attach a PDF worksheet (text is read in your browser)"><FileText size={18} /><input type="file" accept="application/pdf" hidden onChange={(e) => onPdf(e.target.files?.[0])} /></label>
        <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={2} placeholder={listening ? "Listening… (edit, then press Send)" : "Ask a doubt…"} aria-label="Your question"
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
          className="order-first min-h-12 basis-full resize-none rounded-xl sm:order-none sm:basis-0 sm:flex-1 rounded-xl border-2 border-indigo bg-card text-ink placeholder:text-ink/50 p-2 text-ink" />
        {voice.state.interim && <span className="sr-only">{voice.state.interim}</span>}
        {streaming !== null
          ? <button type="button" aria-label="Stop" onClick={() => abort.current?.abort()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 border-indigo bg-blush"><Square size={16} /></button>
          : <button type="submit" aria-label="Send" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 border-indigo bg-butter"><Send size={16} /></button>}
        <label className="font-label flex shrink-0 items-center gap-1 text-sm"><input type="checkbox" checked={voiceOn} onChange={(e) => setVoiceOn(e.target.checked)} />Voice</label>
      </form>
      <p className="mt-1 text-xs opacity-60">Tutor answers can be wrong. Check important results; maths is computed with a calculator tool.</p>
    </div>
  );
}

function Bubble({ m, spokenIdx }: { m: ChatMsg; spokenIdx?: { sentences: string[]; index: number } | null }) {
  const user = m.role === "user";
  const html = mdToHtml(normalizeMd(m.content));
  return (
    <div className={cn("flex gap-2", user ? "justify-end" : "justify-start")}>
      {!user && <Lightbulb size={36} className="mt-1 shrink-0" />}
      <div className={cn("max-w-[85%] rounded-[22px_26px_22px_26px] border-2 border-indigo px-4 py-3 text-ink", user ? "bg-sage/60" : "bg-peach/60 rounded-bl-sm")}>
        {m.images?.map((s, i) => <img key={i} src={s} alt="Attached" className="mb-2 max-h-40 rounded" />)}
        <div className="prose-sm leading-relaxed [&_p]:my-1" dangerouslySetInnerHTML={{ __html: html }} />
        {spokenIdx && <p className="mt-1 rounded bg-butter/70 px-1 text-sm">Reading: {spokenIdx.sentences[spokenIdx.index]}</p>}
        {!user && tag(m) && <p className="font-label mt-1 text-xs opacity-60">{tag(m)}</p>}
      </div>
    </div>
  );
}
function Thinking() {
  return (
    <div className="flex items-center gap-2"><Lightbulb size={36} /><div className="relative h-12 w-24"><Blob shape="bubble" fill="var(--peach)" morph className="absolute inset-0" /><span className="relative z-10 flex h-full items-center justify-center gap-1" aria-label="Thinking">{[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-indigo" style={{ animationDelay: `${i * 0.15}s` }} />)}</span></div></div>
  );
}
