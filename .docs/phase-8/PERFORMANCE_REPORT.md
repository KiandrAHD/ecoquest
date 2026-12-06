# Phase 8 — Performance Report

## Measured (local production build, `npm run build`, 6 Dec 2026)

| Chunk | Raw | Gzip | Note |
|---|---|---|---|
| `index.js` (app shell) | 472.98 kB | 138.28 kB | +6.63 kB raw vs Phase 7 baseline (466.35 kB) |
| `index.css` | 73.32 kB | 13.16 kB | +3.58 kB vs baseline (69.74 kB) |
| `GameCanvas.js` (Phaser) | 1,454.01 kB | 383.86 kB | +2.61 kB vs baseline (unchanged structure) |
| `GamePrototype.js` | 100.28 kB | 26.15 kB | +12.52 kB (tutorial overlay + hint UI) |
| `WorldMap.js` | 6.65 kB | 2.34 kB | unchanged |
| `TutorialVideo.js` | 3.98 kB | 1.54 kB | **new, lazy** — not in the initial load |

Baseline for comparison: Phase 7 build was `index` 466.35 kB (gzip 136.25),
`GameCanvas` 1,451.40 kB (gzip 383.21), `GamePrototype` 87.76 kB, CSS 69.74 kB.

## Lazy loading

- `TutorialVideo` is `React.lazy` + `Suspense`; it is a separate chunk and is only
  fetched when *Cara Bermain* renders. Verified by its presence as its own entry in
  the build output and its absence from `index.js`.
- Phaser stays code-split exactly as before (`GameCanvas`, `WorldMap`,
  `GamePrototype`).

## Runtime design choices

| Risk | Mitigation |
|---|---|
| Joystick re-rendering React per pointer move | Axis kept in a ref; knob moved by direct `style.transform`; bridge emits only when the quantized vector changes. |
| Event spam for tutorial movement | `PLAYER_MOVED` fires only after 48 accumulated world px, and only while actually moving. |
| Per-frame allocations | No new objects created in `updateMovement`; the analog path reuses two numbers. |
| Tap-to-move pathfinding cost | One `findGridPath` per tap (same cost as the existing hotspot click), not per frame. |
| Tutorial listeners leaking | Bridge subscriptions returned from the effect and removed on unmount. |
| Pointer listener leaking across scene restarts | `POINTER_DOWN` handler is a stable class field registered once and removed through `cleanupFns` on shutdown/destroy. |

## Not measured (pending, not claimed)

- Frame rate on low-end Android, iPhone SE-class hardware.
- Time-to-interactive / LCP / INP in a real browser.
- Memory growth during a 10-minute session.
- Bundle analysis for tree-shaking opportunities beyond what the chunk split shows.

Only `npm run build` output was used as evidence; no Lighthouse or DevTools profile
was run in this environment.
