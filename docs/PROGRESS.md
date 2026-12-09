# Status
Not started. Next: S1.

## S4 Maths Lab (branch `lab`, worktree ../mv-lab)
- Done: 12 tools at /lab and /lab/[tool] via one config-driven `LabTool` shell (validated inputs, steps/tables, Mafs graph, "How this works", URL state, copy link). Pure maths in `lib/math/*`; 87 tests pass (every tool computes with defaults; edge cases: vertical lines, a=0, r>n, huge BigInt, negative mod, no-solution/infinite, degenerate circles, removable/jump/infinite limits).
- Animations: Euclid rectangle cutting (play/pause/step/reset), limit approaching-dot + filling table, curve pen-reveal on change, ghost parent graph, draggable snapping points that squash on grab (Points & Lines).
- Checked: lint, typecheck, vitest, all 12 pages load in a browser with 0 console errors; screenshots in docs/design/shot-lab-*.png.
- Gaps: Playwright not run on this branch; Simplifier is result-only by design; extrema are numeric approximations (labelled). tsconfig target raised to ES2020 for BigInt; `GraphSpec` gained a "ghost:" style and Mafs paper-theme CSS (merge with main).
- Next: merge `lab` into main (S6).
