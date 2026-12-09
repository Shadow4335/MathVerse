"use client";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { capability, initialVoice, voiceReducer, type Capability, type VoiceError } from "./voiceMachine";
import { toSpeech, sentences } from "./toSpeech";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Rec = any;
const RATE_KEY = "mv-voice-rate", VOICE_KEY = "mv-voice-name", MUTE_KEY = "mv-voice-mute";

/** Browser glue for the voice machine: Web Speech / MediaRecorder input, speechSynthesis output. */
export function useVoice(opts: { groqConfigured: boolean; onTranscript: (text: string, final: boolean) => void }) {
  const [state, dispatch] = useReducer(voiceReducer, initialVoice);
  const [cap, setCap] = useState<{ cap: Capability; reason?: VoiceError }>({ cap: "none", reason: "unsupported" });
  const [level, setLevel] = useState(0); // 0..1 mic volume
  const [rate, setRateS] = useState(1);
  const [voiceName, setVoiceNameS] = useState("");
  const [muted, setMutedS] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [spoken, setSpoken] = useState<{ sentences: string[]; index: number } | null>(null);
  const rec = useRef<Rec>(null);
  const media = useRef<{ mr: MediaRecorder; stream: MediaStream; chunks: Blob[] } | null>(null);
  const audio = useRef<{ ctx: AudioContext; raf: number } | null>(null);
  const last = useRef("");
  const cb = useRef(opts.onTranscript); cb.current = opts.onTranscript;

  useEffect(() => {
    const w = window as any;
    setCap(capability({ SpeechRecognition: w.SpeechRecognition, webkitSpeechRecognition: w.webkitSpeechRecognition, MediaRecorder: w.MediaRecorder, mediaDevices: navigator.mediaDevices, isSecureContext: window.isSecureContext, groqConfigured: opts.groqConfigured }));
    setRateS(Number(localStorage.getItem(RATE_KEY) || 1)); setVoiceNameS(localStorage.getItem(VOICE_KEY) || ""); setMutedS(localStorage.getItem(MUTE_KEY) === "1");
    const load = () => setVoices(speechSynthesis.getVoices()); load(); speechSynthesis.addEventListener?.("voiceschanged", load);
    return () => { speechSynthesis.removeEventListener?.("voiceschanged", load); speechSynthesis.cancel(); };
  }, [opts.groqConfigured]);

  const stopMeter = () => { if (audio.current) { cancelAnimationFrame(audio.current.raf); audio.current.ctx.close().catch(() => {}); audio.current = null; } setLevel(0); };
  const meter = useCallback((stream: MediaStream) => { // AnalyserNode only while listening
    try {
      const ctx = new AudioContext(); const an = ctx.createAnalyser(); an.fftSize = 256; ctx.createMediaStreamSource(stream).connect(an);
      const buf = new Uint8Array(an.frequencyBinCount);
      const tick = () => { an.getByteFrequencyData(buf); setLevel(Math.min(1, buf.reduce((a, b) => a + b, 0) / buf.length / 90)); audio.current!.raf = requestAnimationFrame(tick); };
      audio.current = { ctx, raf: requestAnimationFrame(tick) };
    } catch {}
  }, []);

  const stopListening = useCallback(() => {
    try { rec.current?.stop(); } catch {}
    rec.current = null;
    const m = media.current; if (m) { try { if (m.mr.state !== "inactive") m.mr.stop(); } catch {} }
    stopMeter(); dispatch({ type: "STOP" });
  }, []);

  const stopSpeaking = useCallback(() => { speechSynthesis.cancel(); setSpoken(null); dispatch({ type: "SPEAK_END" }); }, []);

  const startListening = useCallback(async () => {
    speechSynthesis.cancel(); setSpoken(null);
    dispatch({ type: "MIC_CLICK" });
    if (cap.cap === "none") { dispatch({ type: "ERROR", reason: cap.reason ?? "unsupported" }); return; }
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) { const n = (e as DOMException).name; dispatch({ type: "PERMISSION_DENIED", reason: n === "NotFoundError" || n === "OverconstrainedError" ? "no-mic" : window.isSecureContext ? "denied" : "insecure" }); return; }
    dispatch({ type: "PERMISSION_GRANTED" });
    meter(stream);
    last.current = "";
    if (cap.cap === "webspeech") {
      stream.getTracks().forEach((t) => t.stop()); // recognition opens its own stream; meter keeps ctx only until stopped
      const w = window as any; const R = w.SpeechRecognition || w.webkitSpeechRecognition; const r: Rec = new R();
      r.lang = "en-IN"; r.interimResults = true; r.continuous = true;
      let silence: ReturnType<typeof setTimeout>;
      const arm = () => { clearTimeout(silence); silence = setTimeout(() => stopListening(), 6000); };
      r.onresult = (ev: any) => {
        arm(); let fin = "", interim = "";
        for (let i = 0; i < ev.results.length; i++) { const t = ev.results[i][0].transcript; if (ev.results[i].isFinal) fin += t; else interim += t; }
        last.current = (fin + " " + interim).trim(); dispatch({ type: "INTERIM", text: interim }); cb.current(last.current, false);
      };
      r.onerror = (ev: any) => { clearTimeout(silence); if (ev.error === "no-speech" || ev.error === "aborted") { stopListening(); return; } dispatch({ type: "ERROR", reason: ev.error === "not-allowed" ? "denied" : ev.error === "audio-capture" ? "no-mic" : ev.error === "network" ? "network" : "other" }); stopMeter(); };
      r.onend = () => { clearTimeout(silence); stopMeter(); cb.current(last.current, true); dispatch({ type: "STOP" }); };
      rec.current = r; arm(); r.start(); return;
    }
    // MediaRecorder -> /api/transcribe (explicit start/stop, no interim text)
    const mr = new MediaRecorder(stream); const chunks: Blob[] = []; media.current = { mr, stream, chunks };
    mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    mr.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop()); stopMeter();
      const fd = new FormData(); fd.append("audio", new Blob(chunks, { type: mr.mimeType || "audio/webm" }));
      try { const r = await fetch("/api/transcribe", { method: "POST", body: fd }); const j = await r.json(); if (!r.ok) throw new Error(j.error); cb.current(j.text ?? "", true); }
      catch { dispatch({ type: "ERROR", reason: "network" }); }
    };
    mr.start();
  }, [cap, meter, stopListening]);

  const speak = useCallback((md: string) => {
    if (muted || !("speechSynthesis" in window)) return;
    const parts = sentences(toSpeech(md)); if (!parts.length) return;
    speechSynthesis.cancel(); dispatch({ type: "SUBMIT" }); dispatch({ type: "RESPONSE_READY" });
    const v = speechSynthesis.getVoices().find((x) => x.name === voiceName);
    parts.forEach((t, i) => {
      const u = new SpeechSynthesisUtterance(t); u.rate = rate; if (v) u.voice = v;
      u.onstart = () => setSpoken({ sentences: parts, index: i });
      u.onend = () => { if (i === parts.length - 1) { setSpoken(null); dispatch({ type: "SPEAK_END" }); } };
      u.onerror = () => { if (i === parts.length - 1) { setSpoken(null); dispatch({ type: "SPEAK_END" }); } };
      speechSynthesis.speak(u);
    });
  }, [muted, rate, voiceName]);

  const pause = () => { speechSynthesis.pause(); dispatch({ type: "PAUSE" }); };
  const resume = () => { speechSynthesis.resume(); dispatch({ type: "RESUME" }); };
  const setRate = (r: number) => { setRateS(r); localStorage.setItem(RATE_KEY, String(r)); };
  const setVoice = (n: string) => { setVoiceNameS(n); localStorage.setItem(VOICE_KEY, n); };
  const setMuted = (m: boolean) => { setMutedS(m); localStorage.setItem(MUTE_KEY, m ? "1" : "0"); if (m) stopSpeaking(); };

  // Space/Esc: Esc stops; navigation stops everything (hook unmount).
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") { stopListening(); speechSynthesis.cancel(); setSpoken(null); dispatch({ type: "ESC" }); } };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [stopListening]);
  useEffect(() => () => { try { rec.current?.abort(); } catch {} media.current?.stream.getTracks().forEach((t) => t.stop()); stopMeter(); speechSynthesis.cancel(); }, []);

  const englishVoices = useMemo(() => voices.filter((v) => /^en/i.test(v.lang)), [voices]);
  return { state, cap, level, rate, voiceName, muted, voices: englishVoices, spoken, startListening, stopListening, speak, stopSpeaking, pause, resume, setRate, setVoice, setMuted, repeat: (md: string) => speak(md) };
}
