import { describe, it, expect } from "vitest";
import { voiceReducer as r, initialVoice, capability, errorMessage, type VoiceEvent, type VoiceState } from "./voiceMachine";
const run = (events: VoiceEvent[], from: VoiceState = initialVoice) => events.reduce(r, from);
describe("voice machine", () => {
  it("mic only starts on click, then needs permission", () => { expect(r(initialVoice, { type: "INTERIM", text: "x" }).status).toBe("idle"); expect(r(initialVoice, { type: "MIC_CLICK" }).status).toBe("requesting-permission"); });
  it("grant -> listening -> interim then final text accumulates", () => { const s = run([{ type: "MIC_CLICK" }, { type: "PERMISSION_GRANTED" }, { type: "INTERIM", text: "solve" }]); expect(s).toMatchObject({ status: "listening", interim: "solve" }); expect(run([{ type: "FINAL", text: "solve x" }, { type: "FINAL", text: "squared" }], s).final).toBe("solve x squared"); });
  it("click again, Esc, silence and navigation stop listening", () => { const l = run([{ type: "MIC_CLICK" }, { type: "PERMISSION_GRANTED" }]); for (const e of [{ type: "MIC_CLICK" }, { type: "ESC" }, { type: "SILENCE" }, { type: "STOP" }] as VoiceEvent[]) expect(r(l, e).status).toBe("idle"); expect(r(l, { type: "NAVIGATE" })).toEqual(initialVoice); });
  it("keeps the transcript when listening stops so it can be edited and sent", () => { const l = run([{ type: "MIC_CLICK" }, { type: "PERMISSION_GRANTED" }, { type: "FINAL", text: "hello" }]); expect(r(l, { type: "SILENCE" })).toMatchObject({ status: "idle", final: "hello" }); });
  it("permission denied / no mic / insecure give distinct errors", () => { for (const reason of ["denied", "no-mic", "insecure"] as const) { const s = run([{ type: "MIC_CLICK" }, { type: "PERMISSION_DENIED", reason }]); expect(s).toMatchObject({ status: "error", error: reason }); } expect(new Set(["denied", "no-mic", "insecure"].map((x) => errorMessage(x as never))).size).toBe(3); });
  it("error -> click retries", () => expect(r(run([{ type: "ERROR", reason: "network" }]), { type: "MIC_CLICK" }).status).toBe("requesting-permission"));
  it("submit -> thinking -> speaking -> pause/resume -> end", () => { let s = run([{ type: "SUBMIT" }]); expect(s.status).toBe("thinking"); s = run([{ type: "RESPONSE_READY" }], s); expect(s.status).toBe("speaking"); s = run([{ type: "PAUSE" }], s); expect(s.status).toBe("paused"); s = run([{ type: "RESUME" }], s); expect(s.status).toBe("speaking"); expect(r(s, { type: "SPEAK_END" })).toEqual(initialVoice); });
  it("speaking stops when the user starts talking; Esc stops speech", () => { const sp = run([{ type: "SUBMIT" }, { type: "RESPONSE_READY" }]); expect(r(sp, { type: "USER_SPEECH" }).status).toBe("listening"); expect(r(sp, { type: "MIC_CLICK" }).status).toBe("requesting-permission"); expect(r(sp, { type: "ESC" }).status).toBe("idle"); });
  it("ignores events that do not apply", () => { expect(r(initialVoice, { type: "PAUSE" })).toBe(initialVoice); expect(r(initialVoice, { type: "RESPONSE_READY" })).toBe(initialVoice); expect(r(initialVoice, { type: "SPEAK_END" })).toBe(initialVoice); });
});
describe("capability detection (mock environments)", () => {
  it("web speech preferred", () => expect(capability({ webkitSpeechRecognition: {}, isSecureContext: true }).cap).toBe("webspeech"));
  it("recorder only with MediaRecorder + devices + Groq key", () => { expect(capability({ MediaRecorder: {}, mediaDevices: {}, groqConfigured: true, isSecureContext: true }).cap).toBe("recorder"); expect(capability({ MediaRecorder: {}, mediaDevices: {}, groqConfigured: false, isSecureContext: true })).toEqual({ cap: "none", reason: "unsupported" }); });
  it("insecure context beats everything", () => expect(capability({ SpeechRecognition: {}, isSecureContext: false })).toEqual({ cap: "none", reason: "insecure" }));
  it("neither -> text fallback", () => expect(capability({ isSecureContext: true }).cap).toBe("none"));
});
