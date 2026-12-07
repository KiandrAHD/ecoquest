# Story Mode Implementation Tracker

| Phase | Task | Status | Files changed | Tests executed | Acceptance | Commit SHA | Known limitations |
|---|---|---|---|---|---|---|---|
| 0 | Repository audit, baseline, design freeze | COMPLETED | `.Storymode/REPOSITORY_AUDIT.md`, `.Storymode/ARCHITECTURE_DECISIONS.md` | Baseline typecheck, lint, 273 tests, build | Mission/Story boundaries documented | `2a6313f` | Phase 0 had no browser QA. |
| 1 | Isolated Story domain foundation | COMPLETED | Story domain/data/engine, save migration, store, entry points, bridge, foundation tests | Typecheck, lint, 283 tests, build | Save v7 migration; independent Story reset; content validator clean | `f79f6e6` | Story visuals remain code-drawn placeholders. |
| 2 | Top-down playable Story runtime | COMPLETED | `StoryWorldScene.ts`, `storyGeometry.ts`, Story bridge, geometry tests | Typecheck, lint, 297 tests, build; desktop/mobile browser QA | Movement, collision, camera, resize, keyboard/mobile controls, exits, cleanup | Pending | Tablet viewport not separately captured. |
| 3 | Interaction and dialogue | COMPLETED | `StoryDialogueOverlay.tsx`, dialogue engine/actions, bridge pause events, dialogue flow tests | Typecheck, lint, 297 tests; browser intro dialogue QA | NPC/object interaction, authored nodes, choices, pause/resume, conditional branches | Pending | No separate dialogue reducer; validated actions remain source of truth. |
| 4 | Quest and exploration systems | COMPLETED | Story journal, quest actions, discovery/reach wiring, exploration tests | Typecheck, lint, 297 tests; journal browser QA | Quest objectives, collectibles, characters, locations, reach events, journal | Pending | Content remains provisional Verdantia/Greenhaven material. |
| 5 | Prologue vertical slice | COMPLETED | Story screen bootstrap, intro dialogue, prologue data and tests | Typecheck, lint, 297 tests, build; desktop/mobile browser QA | New adventure enters Greenhaven, starts quest, opens intro, advances dialogue | Pending | Cutscene runtime remains represented by authored dialogue bootstrap. |
| 6 | Narrative consequences and endings | COMPLETED | Ending overlay, ending evaluation wiring, campaign tests | Typecheck, lint, 297 tests; build passed | Full campaign test reaches cooperation and fragile-balance endings; ending overlay/reset flow wired | Pending | Full ending browser playthrough not completed; automated campaign coverage passes. |
| 7 | Expansion and release polish | COMPLETED | Responsive HUD/journal/pause polish, tracker/report | Typecheck, lint, 297 tests, build; Story browser smoke QA | Mission regression preserved; Story entry, dialogue, journal, pause, mobile layout verified | Pending | Build reports existing large-chunk warning; Story art/assets remain placeholders. |
| 8 | Critical gameplay revision | COMPLETED (visual QA partial) | Authored Campaign protagonist look, Story HUD/minimap/navigation, authoritative collision, animation polish, focused tests | `npm run typecheck`, `npm run lint`, `npm test` 50 files/375 tests, `npm run build` | Guidance and collision unit coverage passed; live canvas QA needs clean dev server | `eae0363`, `d1796cc` | Existing Vite server blocked clean Story runtime visual pass; viewport matrix remains pending. |

## Verification evidence

- `npm run typecheck` passed.
- `npm run lint` passed.
- `npm test`: 42 files / 297 tests passed.
- `npm run build` passed. Vite reports existing chunk-size warning for the main bundle.
- Browser smoke QA passed at desktop and `390x844` mobile viewport: Story entry, prologue dialogue, journal open/close, and Story HUD rendered.

## Mission regression assessment

- Mission runtime `WorldScene`, mission data, and mission entry points remain separate from Story runtime.
- Save v6 → v7 migration preserves Mission fields and legacy `story` state while adding independent `storyMode`.
- Story-only reset preserves Mission state; Mission-only reset preserves Story state; full erase clears both.
- Full test suite passed after Story changes.
