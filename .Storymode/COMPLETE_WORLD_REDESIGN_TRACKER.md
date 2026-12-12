# COMPLETE WORLD REDESIGN TRACKER

Updated: 2026-12-12

| Phase | Scope | Result | Commit |
|---|---|---|---|
| 0 | Repo audit, risk inventory, baseline validation | Done | `2dc7691` audit doc |
| 1 | Biome prop art + deterministic terrain scatter | Done | `6107850` |
| 2 | Greenhaven world density/composition | Done: 95–125 target enforced | `6107850` |
| 3 | Whispering Woods world density/composition | Done: 145–190 target enforced | `6107850` |
| 4 | Silverstream world density/composition | Done: 90–125 target enforced | `6107850` |
| 5 | Emberfield world density/composition | Done: 110–145 target enforced | `6107850` |
| 6 | Sunpeak world density/composition | Done: 95–125 target enforced | `6107850` |
| 7 | Sanctuary world density/composition | Done: 100–135 target enforced | `6107850` |
| Wildlife | Species roster, art, deterministic behavior | Done: 29 authored species across six regions | `7aebaa3` |
| 8 | Tas Petualang inventory | Done: Inventaris, Jurnal, Satwa dan Temuan, Misi | `7aebaa3` |
| 9 | Persistent consequence structures | Done: 12 broad, idempotent consequence areas | `2dc7691` |
| 10 | Tests, builds, visual QA, docs, commits | Done | Final commit pending |

## World Rules Kept

- Story Mode uses logical world pixels. Isometric screen projection remains render-only.
- Mission Mode files and behavior untouched.
- Scatter uses stable seeded hashes. No `Math.random` world placement.
- Scatter avoids authored paths, water, bridges, interactables, exits, landmarks, and authored props.
- Scatter ground decor cannot block. Detail props stay clear of walking paths.
- Consequence art resolves only from persisted `regionStates`, redraws live, destroys previous art first, and changes no collision.
- Bag reads existing `collectedItemIds`, `discoveredLocationIds`, and `questProgress`; no duplicate inventory save field.

## QA Matrix

| Viewport | Story world | Bag | Result |
|---|---|---|---|
| 1920×1080 | `qa-after-greenhaven-1920x1080.png` | `qa-after-bag-1920x1080.png` | Pass |
| 1366×768 | `qa-after-greenhaven-1366x768.png` | — | Pass |
| 1024×768 | `qa-after-greenhaven-1024x768.png` | — | Pass |
| 768×1024 | `qa-after-greenhaven-768x1024.png` | — | Pass |
| 412×915 | `qa-after-greenhaven-412x915.png` | — | Pass |
| 390×844 | `qa-after-greenhaven-390x844.png` | — | Pass |
| 360×800 | `qa-after-greenhaven-360x800.png` | — | Pass |

Observed mobile behavior: header labels truncate rather than overlap; quest panel and D-pad remain usable; interaction button stays reachable. Canvas world crops naturally into portrait view.

## Validation

- `npm run typecheck` — pass
- `npm run lint` — pass
- `npm test` — 67 files, 505 tests pass
- `npm run build` — pass. Existing Vite chunk-size warning remains; build succeeds.
