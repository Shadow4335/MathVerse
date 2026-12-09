# Quality report

## Manual Chrome voice checklist (S5)

Voice cannot be tested in headless automation (it needs a real microphone, speakers and permission prompts). Run this once in desktop Chrome on `http://localhost:3000/tutor` (localhost counts as a secure context). Tick each line and note anything that failed. Status: **not yet run by a person**.

### Input (speech recognition)
- [ ] Tick the **Voice** box, click the mic. Chrome asks for microphone permission. Allow it. The mic blob starts wobbling.
- [ ] Say "what is a quadratic equation". Grey interim text appears in the box while you speak. You can edit it before pressing Send.
- [ ] Stop talking for about 6 seconds. Listening stops by itself (silence).
- [ ] Click the mic again while listening. It stops. The transcript stays in the box.
- [ ] While listening, press **Esc**. Listening stops.
- [ ] Focus the mic button (Tab) and press **Space**. Listening starts; Space again stops.
- [ ] Start listening, then click a sidebar link. Listening stops on navigation and the browser's recording indicator disappears.
- [ ] The mic never starts by itself on page load or after a reply.

### Permission and device errors (each must show its own message)
- [ ] Block the microphone in the site settings, click the mic: "Microphone permission was denied…".
- [ ] Unplug or disable the microphone (or use a Chrome profile with none), click the mic: "No microphone was found…".
- [ ] Open the app by a LAN IP over plain http (for example `http://192.168.x.x:3000`): "Voice needs a secure page…".

### Fallback without Web Speech (for example Firefox)
- [ ] With `GROQ_API_KEY` set, the mic records with explicit start and stop (no interim text), then the words appear in the box via `/api/transcribe`.
- [ ] Without `GROQ_API_KEY` the mic is disabled and the text explains why.

### Output (speech synthesis)
- [ ] After a reply with Voice on, the tutor reads it aloud. Maths is spoken in words ("x squared", "the square root of…", "less than or equal to").
- [ ] The sentence being read is highlighted under the answer.
- [ ] Pause, resume, stop and repeat all work. Mute stops speech immediately and stays muted after a reload.
- [ ] Speed slider (0.5× to 2×) changes the speaking speed. The voice picker lists English voices, and the choice is kept after reload.
- [ ] Start talking (click the mic) while the tutor is speaking: speech stops first.
- [ ] Voice replies are 2 to 4 sentences, with no tables or long lists.

### Animation
- [ ] Idle mic gently breathes. While listening the blob grows with your voice volume. While the tutor thinks, the bubble morphs with three bouncing dots.
- [ ] With Settings → Animations set to Off, the mic blob stops moving.

## Automated checks run for S5
See `docs/PROGRESS.md`. Unit tests cover `toSpeech` and the voice state machine; the tutor route and the chat/panel/resources pages were exercised in a browser with Playwright (text only).
