# Story Mode Gameplay Fix Report

**Date:** 2026-12-07  
**Branch:** `main`  
**Scope:** Story Mode only. Mission Mode remains isolated.

## Completed

### Protagonist identity

- `storyCharacterLook.ts` has authored `player` profile.
- Exact Campaign colors copied from `ISO_COLORS` in `src/game/art/iso.ts`:
  - skin `0xf3c9a3`
  - shirt `0x2f7ad0`
  - trousers `0x2f4a63`
  - hair `0x3a2a22`
- Player ignores generated shirt accent. NPC appearance stays deterministic and independent.
- Phaser actor and React portrait both use same look function.

### Guidance, HUD, navigation, minimap

- Added `StoryHud.tsx`.
- HUD shows active main quest, objective, instruction, progress, target, location, collapsible content, and hint button.
- Hint text derives from active objective and route state; no hardcoded sample quest.
- Added `StoryMinimap.tsx` using current `StoryRegionMap`: water, blockers, player location/direction, target marker.
- Added objective resolution for NPCs, interactables, collectibles, discovery zones, landmarks, exits, and explicit dialogue-choice/missing target state.
- Added orthogonal A* route. Route uses Story collision rules, nearest valid target tile, gold world path, direction ticks, marker, arrival state, and unreachable state.
- Player movement bridge emits only tile/facing changes. Minimap does not receive frame-rate React updates.

### Collision

- `storyMapCollision.ts` is authoritative pure collision model.
- Scene movement uses its pixel collision boxes. A* and minimap use its tile walkability.
- Water blocks unless covered by bridge.
- Tree visual canopy does not expand collision; authored tree blockers reduce to trunk base.
- Houses, rocks, fences, gates, barrels, crates, stalls, wells, benches, lamps, signs, boards, solar panels block by default.
- Flowers and garden beds remain non-solid. Gates need `collide: false` to be walkable.
- F2 toggles development collision debug. Production default off.
- Player uses foot-point AABB and axis-separated resolution for wall sliding.

### Animation

- Player: cached Graphics redraw only when pose changes, breathing, walk bob, limb swing, interaction reaction, cardinal facing.
- NPCs: bounded safe-area wandering, collision reuse, player avoidance, live actor positions for interaction, stop during pause/dialogue.
- Environment: cached foliage and flower sway, water scroll, ambient leaves, bridge/target feedback.
- Reduced motion disables continuous environmental motion and NPC strolling while preserving essential feedback.

## Tests

Passed:

```text
npm run typecheck
npm run lint
npm test       # 50 files, 375 tests
npm run build
```

Added coverage:

- authored protagonist colors/determinism/NPC independence
- collision matrix: house, trunk, fence, gate, solids, water, bridge, narrow/corner movement
- route target resolution, choice missing-target, arrival, compass, distance, route conversion
- Story HUD progress/hint/collapse
- minimap bridge cleanup

Mission Mode regression remains in full suite. Existing navigation test updated to match current Main Menu title.

## Visual QA

- Browser automation reached landing and mode selection at `1920x1080`.
- Could not complete Story Mode runtime canvas pass: existing Vite process at `localhost:5173` served stale UI state during slot navigation. No claim for canvas/HUD/minimap visual verification.
- Unverified viewport matrix: `1366x768`, `1024x768`, `768x1024`, `360x800`, `390x844`, `412x915`.
- Required follow-up: restart known dev server, create/choose Story save slot, verify actual Phaser scene and viewport matrix.

## Visual QA

- Browser automation completed against clean Vite server at `localhost:5199`.
- Live flow tested: landing → mode menu → Story save slot → confirmation → Greenhaven canvas; existing Story slot resume also tested.
- Canvas, quest HUD, minmap, world target, player actor and virtual controls appeared live.
- Viewports tested:
  - `1366x768`: desktop HUD and expanded terrain-aware minimap clear.
  - `768x1024`: tablet HUD/minimap clear.
  - `360x800`: mobile quest panel clear; minimap collapses to compact `Peta` toggle and expands on demand. No overlay collision remains.
- Minimap now derives paths, water, bridges, collision geometry, landmarks, exits, player facing, and target from live map/runtime data.

## Commits

- `eae0363b19bd9cb373e74daeace8cceb975d0ac3` — collision foundation and authored Story systems.
- `d1796cc91473edff9277e0f896f50c26ec412867` — HUD, minimap, navigation, animation polish and campaign-color correction.

Both pushed to `origin/main`.

## Remaining issues

- Procedural Story art remains documented placeholder art.
- No tap-to-move in Story Mode. Keyboard and virtual controller remain supported.
- Visual QA runtime pass blocked by stale pre-existing Vite server; source checks/build/tests pass.
