# MathVerse Design Language — "Notebook Doodle"

Source of truth: `docs/design/reference.png` (the "Inspiring Minds to Grow" illustration). Every screen should feel like that image: a sheet of graph paper with hand-drawn school doodles, pastel fills and indigo ink. Playful, but this is a study tool. Doodles live in headers, margins and empty states. Never put them inside the reading column or over maths.

## 1. Core traits (extracted from the reference)

1. **Graph-paper background.** Near-white paper with a thin, cool-grey square grid everywhere.
2. **Misregistered print look.** Pastel fill shapes sit slightly offset (4–8 px) from their indigo outline, like a screen print that slipped. This is the signature trait; use it on cards, buttons, icons and illustrations.
3. **Indigo ink outlines.** Single-weight, round-capped, slightly wobbly strokes in deep indigo.
4. **Black ink accents.** Loose scribble loops, starburst lines, and white 6-point stars outlined in black. Used sparingly as decoration.
5. **Organic blobs.** The central peach speech bubble: soft, asymmetric, with a tail. Hero areas, tutor bubbles and callouts use blob shapes, not rectangles.
6. **Heavy hand-lettered headlines.** Black, condensed, uppercase marker lettering with small dotted lowercase "i"s ("INSPiRiNG").
7. **School-object iconography.** Lightbulb with rays, medal, calendar with a tick, pencil, compass, apple on books. Flat pastel, no gradients, no drop shadows.

## 2. Colour tokens

Sampled from the reference. Define them as CSS variables and Tailwind theme tokens; never hard-code hex values in components.

| Token | Light ("Paper") | Dark ("Chalkboard") | Use |
|---|---|---|---|
| `--paper` | `#FBFEFF` | `#1F2B2E` | Page background |
| `--grid` | `#E6ECEF` | `#2C3A3E` | Graph-paper lines (1 px, 32 px cells) |
| `--ink` | `#111111` | `#F4F1E8` (chalk white) | Headlines, scribbles, body text |
| `--ink-indigo` | `#2A3588` | `#9AA6F0` | Outlines, links, focus rings, icons |
| `--peach` | `#F7CCBB` | `#C99A8A` | Primary surface accent (blobs, active nav, tutor) |
| `--peach-soft` | `#F4D1B9` | `#A87F70` | Secondary peach |
| `--butter` | `#FBEB84` | `#D9C966` | Highlights, primary buttons, XP, "correct" |
| `--gold` | `#F4D57E` | `#C9AE5E` | Medals, achievements |
| `--sage` | `#C3DADC` | `#7FA0A4` | Cards, neutral chips, lab tools |
| `--sage-deep` | `#A5C6CE` | `#5F858C` | Borders on sage, secondary buttons |
| `--blush` | `#F1DDDD` | `#9C7C7C` | Subtle backgrounds, "needs revision" |
| `--white` | `#FFFFFF` | `#263437` | Card interiors |

Semantic mapping:
- correct = butter fill + indigo tick
- incorrect = peach fill + black cross
- warning or unverified = gold
- info = sage
- focus = 3 px `--ink-indigo` dashed, hand-drawn outline

Contrast: body text is always `--ink` on `--paper` or `--white`. Never put text directly on pastel fills below 4.5:1; check every pairing with a contrast script.

Dark mode is a **chalkboard**: dark green-slate paper with a faint chalk grid, chalk-white ink, muted pastels and a light-indigo outline. It is a designed theme, not an inversion.

## 3. Typography

| Role | Font | Notes |
|---|---|---|
| Display / H1–H2 | **Gochi Hand** (Google Fonts), uppercase, letter-spacing 0.02em | Matches the heavy marker lettering. Render the dotted small "i" by swapping lowercase `i` into display headings via a `<HandTitle>` component. (Final choice; see §7b.) |
| H3, labels, buttons | **Patrick Hand** | Friendly but legible |
| UI and body | **Nunito** (400/600/700) | Rounded, matches the soft shapes |
| Lesson reading text | **Nunito** 18 px / 1.7 line height, max 70ch | Calm and readable; no hand fonts in paragraphs |
| Maths | **KaTeX** default fonts, colour `--ink` | Never hand fonts in maths, formulas, answers or numbers in tests |
| Code / numbers in tables | **JetBrains Mono** | |

Hand fonts are for at most ~8 words at a time.

## 4. Shapes, strokes and surfaces

- **Hand-drawn borders.** Use `roughjs` (or `perfect-freehand` paths) to render card, button and input outlines in `--ink-indigo`, stroke 2.5 px, roughness ~1.2, bowing ~1. Seed each element's randomness from its id so outlines don't change on every render.
- **Misregistered fill.** Each card or button is two layers: a pastel fill shape offset `translate(6px, 6px)` behind a white or transparent body with the indigo rough outline on top. On hover the gap shrinks to 2 px (the "press together" effect). On active it hits 0.
- **Corner radius.** 18–28 px with slight irregularity. Hero and tutor surfaces use blob paths (generate with a seeded blob generator, 6–8 points, low randomness).
- **No drop shadows, no gradients, no glassmorphism.** Depth comes only from the offset fill.
- **Icons.** Lucide for small UI icons (stroke `--ink-indigo`, 2 px, round caps). Custom doodle SVGs for large illustrative icons (see §6).
- **Graph paper.** Background is a CSS `background-image` of two linear gradients making 32 px squares in `--grid`. Mafs coordinate planes in the lab and lessons use the same grid colour, so graphs feel drawn on the page.
- **Highlights.** Key terms in lessons get a butter marker highlight via `rough-notation` (`highlight`, multiline). Definitions get a hand-drawn `box`. Headings get a short scribble `underline`.

## 5. Components (build in a `/styleguide` route)

| Component | Look |
|---|---|
| App shell | Graph-paper canvas. Sidebar is a torn notebook-page strip with a sage offset fill. The active item has a peach blob behind it and a small hand-drawn arrow. Collapsing folds it to a column of doodle icons. |
| Top bar | Transparent over the paper. ⌘K search opens a peach speech-bubble command palette. |
| Primary button | Butter fill offset, indigo rough outline, Patrick Hand label |
| Secondary button | Sage fill offset |
| Ghost button | Outline only |
| Cards (chapter, lesson, formula, question) | White body, indigo rough outline, pastel offset fill. Colour cycles through peach / sage / butter by chapter. |
| Chapter card | Big doodle icon, hand-lettered chapter number ("01") in black marker, a progress "pencil" bar (see §7) |
| Inputs | Notebook-line style: a single hand-drawn indigo underline, no box. Focus redraws the underline in butter-highlighted indigo. |
| MathLive field | Same underline treatment |
| Badges | Small blob chips. Official = sage with tiny book doodle. Supplementary = blush with tiny pencil doodle. Verified = butter with tick. Unverified = gold with "?" |
| Tabs | Notebook divider tabs with offset fills |
| Modals | A paper sheet with a slight rotation (−0.6°), an indigo outline and a washi-tape strip on top (sage, semi-transparent) |
| Tooltips | Small peach speech bubbles with a tail |
| Tables | Indigo hand-drawn row rules, no vertical lines |
| Toasts | Sticky-note style: butter square, slight rotation, tape strip |
| Tutor chat | Student messages in sage blobs on the right; tutor messages in peach speech-bubble blobs with a tail on the left; the tutor avatar is a lightbulb doodle |
| Empty states | One doodle (e.g. apple on books) plus a hand-lettered line ("NOTHiNG HERE YET") |
| Progress ring | Hand-drawn circle that the compass "draws" |

## 6. Doodle library (custom SVG, same style as the reference)

Build these as React SVG components in `components/doodles/`. Each has an indigo outline layer and a separately offset pastel fill layer, and supports `animate="draw"`.

- Generic: lightbulb with rays (hints, tutor), medal (achievements), calendar with tick (streaks), pencil (progress, editing), compass (geometry, completion), apple on books (library, empty states), scribble loop, starburst, 6-point star, washi tape, hand-drawn arrow, sparkle.
- Per-chapter icons:
  - 01 algebra: "x + y" tiles
  - 02 lines: ruler and a sloped line
  - 03 circles: compass drawing a circle
  - 04 counting foundations: dice
  - 05 counting advanced: balls in boxes (stars and bars)
  - 06 GCD: stacked blocks and a magnifier
  - 07 graphs of functions: wavy curve on axes
  - 08 inequalities: number line with an arrow
  - 09 limits: curve approaching a dotted asymptote
  - 10 logs: growing staircase
  - 11 modular: clock face
  - 12 quadratics: parabola
  - 13 relations: arrow diagram between two blobs
  - 14 sequences: dot staircase
  - 15 transformations: shape with a shifted ghost copy

## 7. Motion and animation

Library: **Motion** (`motion/react`, formerly Framer Motion) for component and page motion; `rough-notation` for annotation draw-ins; SVG `stroke-dasharray` / `stroke-dashoffset` for line drawing. Animate only `transform`, `opacity` and SVG stroke properties.

### Motion personality
Hand-made and slightly bouncy, like paper and pencil.
- Springs: `{ type: "spring", stiffness: 380, damping: 24 }` for UI.
- Draw-ins: ease `[0.65, 0, 0.35, 1]`, 500–900 ms.
- Micro-interactions: 120–250 ms.
- Page transitions: ≤ 350 ms.
- Nothing ever delays input or answer feedback.

### Global
- **Page transitions:** the outgoing page slides up 12 px and fades. The incoming page drops in with a −1° → 0° rotation settle, like a sheet placed on a desk.
- **Doodles draw themselves:** on first view (IntersectionObserver), outlines draw via dashoffset and then the pastel fill fades in and slides into its offset position (the misregistration "lands").
- **Headlines:** hand-lettered titles reveal word by word with a small pop (scale 0.9 → 1, rotate ±2° random per word, stagger 60 ms).
- **Ambient decoration (home and chapter headers only):** stars twinkle (scale 1 ↔ 1.15, rotate slowly, 3–5 s loops, random delays); the scribble loop slowly redraws every ~8 s; bulb rays pulse gently. Max 3 ambient animations visible at once. No ambient motion on lesson, exam or tutor reading areas.
- **Hover:** cards lift (y −3 px) while the offset fill shrinks 6 → 2 px; doodle icons wiggle (rotate −4° → 4° → 0, 300 ms). Buttons press (offset → 0, scale 0.98) on tap.
- **Focus:** the dashed indigo ring draws around the element.
- **Loading:** a scribble loop drawing endlessly; skeletons are pencil-sketched grey outlines that shimmer by redrawing, not a gradient sweep.
- **Numbers:** dashboard stats count up (600 ms) on first view.

### Learning moments
- **Lesson sections:** key-term highlights and definition boxes draw in (`rough-notation`) as they scroll into view, once each.
- **Worked examples:** "Show next step" reveals each step with the step's line being "written" left to right (clip-path reveal, 400 ms). The "why" note slides in as a margin sticky note.
- **Hint revealed:** the lightbulb doodle switches on (fill butter, rays draw outward).
- **Correct answer:** a medal swings in on its ribbon (rotate spring from −25°) with 3–5 stars bursting outward and fading. +XP floats up in hand lettering. Total ≤ 900 ms; the next action is clickable immediately.
- **Wrong answer:** the input does a soft horizontal shake (3 cycles, 6 px) and a pencil-eraser wipe clears the field when retrying. No red flashing.
- **Show Answer & Full Solution:** the solution panel unfolds like a folded paper (scaleY from the top edge with a crease shadow line), then the steps write in sequentially.
- **Topic status change:** the status chip flips like a card (rotateY).
- **Mastered:** a tick is drawn on the calendar doodle.

### Progress and gamification
- **Progress bar = pencil:** a yellow pencil whose length is the track. The graphite line it leaves behind grows to the value, and the pencil tip moves with it.
- **Chapter complete:** the compass doodle draws a full circle around the chapter number, then confetti made of small stars, triangles and π symbols (≤ 24 pieces, 1.2 s, once).
- **Streak:** calendar pages flip to today's date and a tick draws.
- **Level up / achievement:** a sticky note slaps onto the screen (scale 1.2 → 1 with rotation), and auto-dismisses after 3 s.

### Lab and graphs
- Function curves draw from left to right like a pen when plotted or changed (400 ms).
- Draggable points squash slightly on grab.
- The Euclidean algorithm visualiser animates rectangles being cut into squares step by step, with play/pause/step controls.
- Transformation sliders morph the curve live; a faint "ghost" of the parent graph stays in pencil grey.
- Limit explorer: a dot slides along the curve toward the target from each side, with the values table filling in sync.

### AI tutor and voice
- **Thinking:** the tutor's speech bubble blob gently morphs (path interpolation between 3 blob shapes) with three bouncing ink dots.
- **Streaming text** appears normally (no typewriter delay on top of streaming). KaTeX blocks fade in when complete.
- **Listening:** the big mic button sits inside a peach blob that wobbles with live input volume (Web Audio `AnalyserNode` only while listening). Around it, a scribble ring redraws in real time.
- **Speaking:** bulb rays pulse with the speech; the current sentence is softly highlighted in butter.
- **Idle mic:** a subtle "breathing" scale (1 ↔ 1.03, 3 s).

### Exams
Calm mode. No ambient motion, no celebrations during the test. The timer is a pencil shrinking (sharpened down) as time passes, turning gold at 5 minutes left. The results page then gets one celebration based on the score band.

### Accessibility and performance rules
- Respect `prefers-reduced-motion`: replace movement with simple opacity fades, disable ambient loops, confetti, shakes and draw-ins (show final state).
- A Settings toggle, "Animations: Full / Reduced / Off", overrides the OS setting and is persisted.
- No flashing above 3 Hz. Nothing animates text the user is currently reading.
- 60 fps target. Lazy-load doodle and celebration components. Pause ambient animations when the tab is hidden or when offscreen.
- Each animation is a reusable variant or hook in `lib/motion/` (`useDrawOnView`, `celebrate()`, `shake()`, `pageTransition`, etc.) so screens stay consistent.

## 7b. Implementation shortcuts (use these; they override heavier techniques above)

These keep the look but cut build time and code size.
- **Offset fill.** Use a CSS solid offset shadow, `box-shadow: 6px 6px 0 var(--fill)`, on an element with `border: 2.5px solid var(--ink-indigo)`. Hover changes it to `2px 2px`; active changes it to `0 0`. No roughjs per element.
- **Wobbly outline.** Define one global SVG filter, `<filter id="wobble">` (`feTurbulence` baseFrequency ≈ 0.02, numOctaves 2, plus `feDisplacementMap` scale ≈ 2.5), and apply it as `filter: url(#wobble)` to a pseudo-element border layer only, never to text. Under Reduced/Off animation settings it stays static.
- **Blobs.** Use 3 hand-tuned blob `path`s in a constants file, reused everywhere (hero, tutor bubble, active nav, mic). Morph between them with Motion `animate={{ d }}`.
- **Doodles.**
  - Hand-draw SVGs only for the 8 hero doodles: lightbulb, medal, calendar, pencil, compass, apple-on-books, scribble loop, star.
  - Every other icon, including the 15 chapter icons, is `<DoodleIcon>`: a Lucide icon (stroke `--ink-indigo`, 2.25 px, wobble filter) on a small pastel blob offset 4 px. Chapter mapping:
    - Variable, Ruler, CircleDot, Dice5, Boxes, Divide, LineChart, ChevronsLeftRight, TrendingUp, Sigma, Clock, Parabola (fall back to Spline if missing), GitFork, ListOrdered, Move.
- **Draw-in.** Use one `useDrawOnView` hook: it sets `pathLength` from 0 to 1 with Motion on every `path` inside `[data-draw]`.
- **Highlights.** Use rough-notation only for lesson key terms, definition boxes and heading underlines.
- **Confetti and stars.** Use one `celebrate(kind)` function that renders ≤ 24 absolutely positioned SVG pieces animated with Motion and removed after 1.2 s. No confetti library.
- **Pencil progress.** One `<PencilProgress value>` component: an SVG pencil whose x position and graphite line width follow `value`.
- **Fonts.** Use Gochi Hand (display), Patrick Hand (labels) and Nunito (UI/body) via `next/font/google`. Skip the font comparison page.

## 8. Do / Don't

Do:
- keep the reading column clean white paper
- use the offset fill consistently
- use one or two doodles per screen region
- use generous whitespace
- use the pastel colours as fills and indigo as line

Don't:
- use gradients, glass, neon or drop shadows
- use hand fonts in paragraphs or maths
- put more than three pastel colours in a single component
- animate around text while it is being read
- use emoji as decoration
