// Pure voice state machine (no browser APIs). The hook wires events to SpeechRecognition / MediaRecorder / speechSynthesis.
export type VoiceStatus = "idle" | "requesting-permission" | "listening" | "thinking" | "speaking" | "paused" | "error";
export type VoiceError = "denied" | "no-mic" | "insecure" | "unsupported" | "network" | "other";
export interface VoiceState { status: VoiceStatus; error?: VoiceError; interim: string; final: string }
export type VoiceEvent =
  | { type: "MIC_CLICK" } | { type: "PERMISSION_GRANTED" } | { type: "PERMISSION_DENIED"; reason: Exclude<VoiceError, "unsupported" | "network" | "other"> }
  | { type: "INTERIM"; text: string } | { type: "FINAL"; text: string } | { type: "SILENCE" } | { type: "STOP" } | { type: "ESC" } | { type: "NAVIGATE" }
  | { type: "SUBMIT" } | { type: "RESPONSE_READY" } | { type: "SPEAK_END" } | { type: "PAUSE" } | { type: "RESUME" } | { type: "USER_SPEECH" } | { type: "ERROR"; reason: VoiceError } | { type: "RESET" };

export const initialVoice: VoiceState = { status: "idle", interim: "", final: "" };
const idle = (s: VoiceState): VoiceState => ({ status: "idle", interim: "", final: s.final });

export function voiceReducer(s: VoiceState, e: VoiceEvent): VoiceState {
  switch (e.type) {
    case "RESET": return initialVoice;
    case "NAVIGATE": return initialVoice; // everything stops on navigation
    case "ERROR": return { status: "error", error: e.reason, interim: "", final: s.final };
    case "MIC_CLICK":
      if (s.status === "idle" || s.status === "error") return { status: "requesting-permission", interim: "", final: "" };
      if (s.status === "listening") return idle(s); // click again = stop
      if (s.status === "speaking" || s.status === "paused") return { status: "requesting-permission", interim: "", final: "" }; // talking over the tutor stops speech
      return s;
    case "PERMISSION_GRANTED": return s.status === "requesting-permission" ? { status: "listening", interim: "", final: "" } : s;
    case "PERMISSION_DENIED": return s.status === "requesting-permission" ? { status: "error", error: e.reason, interim: "", final: "" } : s;
    case "INTERIM": return s.status === "listening" ? { ...s, interim: e.text } : s;
    case "FINAL": return s.status === "listening" ? { ...s, interim: "", final: (s.final + " " + e.text).trim() } : s;
    case "SILENCE": case "STOP": return s.status === "listening" ? idle(s) : s;
    case "ESC": return s.status === "listening" || s.status === "speaking" || s.status === "paused" ? idle(s) : s;
    case "SUBMIT": return s.status === "idle" || s.status === "listening" ? { status: "thinking", interim: "", final: "" } : s;
    case "RESPONSE_READY": return s.status === "thinking" ? { status: "speaking", interim: "", final: "" } : s;
    case "SPEAK_END": return s.status === "speaking" || s.status === "paused" ? initialVoice : s;
    case "PAUSE": return s.status === "speaking" ? { ...s, status: "paused" } : s;
    case "RESUME": return s.status === "paused" ? { ...s, status: "speaking" } : s;
    case "USER_SPEECH": return s.status === "speaking" || s.status === "paused" ? { status: "listening", interim: "", final: "" } : s;
  }
}
export type Capability = "webspeech" | "recorder" | "none";
export interface Env { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown; MediaRecorder?: unknown; mediaDevices?: unknown; isSecureContext?: boolean; groqConfigured?: boolean }
/** Web Speech if present; else MediaRecorder + /api/transcribe when Groq is configured; else none (text fallback). */
export function capability(env: Env): { cap: Capability; reason?: VoiceError } {
  if (env.isSecureContext === false) return { cap: "none", reason: "insecure" };
  if (env.SpeechRecognition || env.webkitSpeechRecognition) return { cap: "webspeech" };
  if (env.MediaRecorder && env.mediaDevices && env.groqConfigured) return { cap: "recorder" };
  return { cap: "none", reason: "unsupported" };
}
export const errorMessage = (e?: VoiceError) => ({ denied: "Microphone permission was denied. Allow it in the browser's site settings, then try again.", "no-mic": "No microphone was found. Plug one in or use the text box.", insecure: "Voice needs a secure page (https or localhost).", unsupported: "This browser has no speech recognition and Groq transcription is not configured. Use the text box.", network: "Speech recognition lost its connection. Try again.", other: "Voice input failed. Try again or type instead." }[e ?? "other"]);
