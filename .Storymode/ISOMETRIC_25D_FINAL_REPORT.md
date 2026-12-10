# Story Mode Isometric 2.5D — Final Report

**Date:** 2026-12-10
**Branch:** `main` → `origin/main`
**Baseline:** `c9795d2` — 62 test files / 462 tests green
**Delivered:** `99e5889`, `943e30c`, `8636e1a`

## Outcome

Story Mode now presents as isometric 2.5D in the same visual language as Mission
Mode, while the entire gameplay simulation is unchanged. Movement, collision,
A* navigation, NPC wander, exits, checkpoints and saves all still run in
**logical world pixels**. Projection happens only at draw time.

## What changed

| Area | File | Change |
|---|---|---|
| Projection | `src/game/scenes/story/storyIso.ts` | `gridToScreen`, `screenToGrid`, `worldToScreen`, `screenToWorld`, `projectedBounds`, `isoDepth`, `screenDirectionToWorld`, `isoFacingForWorld`, `worldDirectionScreenScale` |
| Terrain/props | `src/game/scenes/story/storyIsoRender.ts` (new) | Draws all six maps with shared `iso.ts` primitives; `storyTileKindAt`, `storyPropFoot`, `storyBlockFoot` |
| Characters | `src/game/scenes/story/storyCharacterRenderer.ts` | Rewritten on `isoCharacter`; `StoryActor` interface preserved |
| Scene | `src/game/scenes/story/StoryWorldScene.ts` | `player` = logical `{x,y}`; actor container at projected screen foot; world/NPC/label/prompt/marker/route/exits all projected; camera follows actor with projected bounds; screen-relative input; tap-to-move via shared A* |
| Debug | `src/game/scenes/story/collisionDebugOverlay.ts` | Optional `project` hook projects collider/grid to screen |
| Tests | `tests/unit/storyIso.test.ts`, `tests/unit/storyIsoRender.test.ts` (new) | Projection, inverse, grid, bounds, input direction, terrain classification, prop anchors, depth monotonicity, prop-kind coverage, collision invariance, screen-constant speed |

## Coordinate contract

- Logical/persistent: world pixels (`tileSize = 32`), checkpoint `playerPosition {x,y,facing}`. Unchanged schema.
- Screen: `worldToScreen()` at draw only. `screenToWorld()` for pointer input.
- Depth: projected foot baseline Y; terrain `-10_000_000`; ground decor `-1_000_000`.
- Input is screen-relative; `worldDirectionScreenScale()` keeps on-screen walk speed equal in every direction.

## Protected areas (verified untouched)

- `src/game/scenes/WorldScene.ts`, `missionWorldRegistry.ts`, `src/data/missionDefinitions.ts`, `missions.ts`, `districts.ts`, `src/engine/mission.ts`, `missionFlow.ts`, `simulation.ts`.
- `.ECOQUEST_Project_Documentation/`.
- Story domain IDs and `storyMode` save namespace.
- Single `Phaser.Game` / `GameCanvas`; `StoryBoot → StoryPreload → StoryWorld` family; typed bridge events (payloads remain logical coords).
- `src/game/art/iso.ts` — reused read-only, not modified.

## Verification

| Gate | Result |
|---|---|
| `npm run typecheck` | pass |
| `npm run lint` | pass |
| `npm test` | 64 files / 487 tests pass |
| `npm run build` | pass (pre-existing large-chunk warning only) |
| Browser smoke (`localhost:5173`) | green: slot → new game → Greenhaven renders isometric (diamond tiles, iso houses/stall/trees/water, NPC labels), dialogue works, no console errors; keyboard movement path executes clean |

## Deliberate simplifications (`ponytail:`)

- Flat terrain (no per-tile elevation) — Story maps authored flat.
- Four-cardinal actor art; movement supports 8 directions.
- Tap-to-move draws no target marker (route followed silently).

## Remaining / limitations

- Full three-viewport visual QA (360/768/1366) not re-run this session; UI/CSS untouched by this work, and the iso scene renders correctly at desktop. Recommend one manual mobile pass.
- Optional polish: prop sway tweens, animated water, elevation-aware terrain, 8-way actor sprites.
