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
| 9 | Gameplay responsive/visual polish | COMPLETED | `StoryHud.tsx`, `StoryMinimap.tsx` responsive layout | `npm run typecheck`, `npm run lint`, `npm test` 50 files/375 tests, `npm run build` | Live Story canvas verified at `360x800`, `768x1024`, `1366x768`; HUD/minimap no overlap; minimap expand/collapse | `c909136^` | Remaining tiny viewports (390x844, 412x915) share the same `sm` breakpoint behavior. |
| 10 | Region & narrative completion | COMPLETED | Whispering Woods redesign, named-location landmark props, exit-on-E, region-completion guidance, debug-overlay colour invariant, progression validator | `npm run typecheck`, `npm run lint`, `npm test` 53 files/405 tests, `npm run build` | No green debug grid after transitions; main quest active on region entry; reachable-content validator clean | See report | No browser visual QA in this environment; placeholder art retained. |
| 11 | Campaign stabilization | COMPLETED | Immutable choice engine/save migration, water/bridge collision, Sanctuary portrait fix + error boundary, persistent region variants/signs, sprint+stamina, objective reachability, six-region integration regression | `npm run typecheck`, `npm run lint`, `npm test` 58 files/419 tests, `npm run build`; browser verified Sanctuary, sprint drain/regen, Silverstream world sign | See `.Storymode/FULL_CAMPAIGN_STABILIZATION_REPORT.md` | Pending | Full ending credits and viewport matrix for sprint button deferred; build retains existing chunk-size warning. |
| 12 / Iso 0–1 | Architecture audit and projection foundation | COMPLETED | `.Storymode/ISOMETRIC_25D_ARCHITECTURE_AUDIT.md`, `src/game/scenes/story/storyIso.ts`, `tests/unit/storyIso.test.ts`, tracker | `npm run typecheck`, `npm run lint`, `npm test` 63 files/476 tests, `npm run build` | Logical coordinates retained; projection/inverse/grid/bounds/elevation/input tests pass | `99e5889` | Terrain, props, actors, click-to-move and camera migration remained at this milestone. |
| 13 / Iso 2–4 | Isometric terrain, props, actors, movement, camera, tap-to-move | COMPLETED | `src/game/scenes/story/storyIsoRender.ts`, `storyCharacterRenderer.ts`, `StoryWorldScene.ts`, `collisionDebugOverlay.ts`, `storyIso.ts`, `tests/unit/storyIsoRender.test.ts` | `npm run typecheck`, `npm run lint`, `npm test` 64 files/487 tests, `npm run build` | Terrain/props use Campaign `iso.ts`; logical player/NPC positions project to screen; screen-relative input normalized to constant screen speed; click/tap-to-move feeds the same movement engine; checkpoint stays logical; Mission untouched | `943e30c` | Visual/browser QA still pending; flat terrain and four-cardinal actor art are documented `ponytail:` simplifications. |

## Region & narrative completion (phase 10)

See `.Storymode/REGION_AND_NARRATIVE_COMPLETION_REPORT.md` for the full
report. Headlines:

- Region transitions are owned by the bridge/scene only; `GameCanvas` boots
  once per session and is never recreated by a `regionId` prop change.
- The collision-debug overlay is red/blue/cyan only — never green — and is
  destroyed/reset on every transition (`cleanupRun()` idempotent).
- Each region's main quest auto-starts on entry (prerequisite-gated), so the
  HUD always shows a live objective; quest events explored before activation
  are no longer consumed.
- Exits require an explicit E/Interact; after a region completes, the HUD
  and world pin guide the player to the next region's gate by name and
  direction.
- Whispering Woods is rebuilt as Ranger Station → Whispering Clearing →
  east arch crossing, with kind-specific landmark props at every named
  location in Greenhaven and the Woods.
- `validateStoryProgression()` proves spawn→target reachability for every
  region; `storyRegionTransition.test.ts` covers the overlay invariant and
  six consecutive transitions.

## Verification evidence

- `npm run typecheck` passed.
- `npm run lint` passed.
- `npm test`: 50 files / 375 tests passed.
- `npm run build` passed. Vite reports existing chunk-size warning for the main bundle.
- Browser QA passed on the clean dev server (`localhost:5199`): Story save slot creation, checkpoint resume, prologue dialogue, HUD, minimap, and Phaser canvas verified at `360x800` (mobile, minimap collapsed to a toggle), `768x1024` (tablet), and `1366x768` (desktop).

## Visual QA (phase 9)

- Clean dev server on `localhost:5199` (Vite 8.4.0) after restarting the stale pre-existing process.
- Flow verified live: landing → main menu → Story Mode save slot → "Permainan baru di slot ini" → confirm dialog → Greenhaven Village canvas.
- Checkpoint resume verified: reload → "Lanjutkan Story" → slot "Lanjutkan" → world restored with saved quest state.
- `360x800`: quest panel left, minimap collapsed to "Peta" toggle (no overlap with the panel's collapse control), duplicate header buttons hidden, player light skin/blue shirt visible, interaction prompt shown.
- `768x1024` and `1366x768`: expanded minimap shows terrain, paths, water band, bridges, props, landmarks, and live player/target markers.
- Minimap expand/collapse works on mobile; expanded overlay covers the quest panel by design and "Kecilkan" restores it.

## Mission regression assessment

- Mission runtime `WorldScene`, mission data, and mission entry points remain separate from Story runtime.
- Save v6 → v7 migration preserves Mission fields and legacy `story` state while adding independent `storyMode`.
- Story-only reset preserves Mission state; Mission-only reset preserves Story state; full erase clears both.
- Full test suite passed after Story changes.
