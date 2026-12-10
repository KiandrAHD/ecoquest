# Isometric 2.5D Transformation — Implementation Tracker

**Date:** 2026-12-10
**Branch:** `main`
**Baseline:** `c9795d2` (62 test files / 462 tests green)
**Constraint:** Mission Mode files untouched; Story Mode stays authoritative in logical world pixels.

## Milestones

| Phase | Scope | Status | Commit | Verification |
|---|---|---|---|---|
| 0 | Architecture audit | Done | `99e5889` | `.Storymode/ISOMETRIC_25D_ARCHITECTURE_AUDIT.md` |
| 1 | Projection layer (`storyIso.ts`) | Done | `99e5889` | 14 projection/input tests; full suite 63/476 |
| 2 | Iso terrain + props renderer (`storyIsoRender.ts`) | Done | `943e30c` | Tile classification, anchor, prop and collision-invariance tests |
| 3 | Iso character renderer | Done | `943e30c` | `isoCharacter` reuse; `StoryActor` call sites unchanged |
| 4 | Movement, camera, tap-to-move | Done | `943e30c` | Screen-relative input + constant screen speed; shared A* route; logical collision unchanged |
| 5 | Gameplay integration | Done | `943e30c` | Interaction, exits, zones, prompts, nav markers/routes project at draw time |
| 6 | Six-region migration | Done | `943e30c` | All six maps render through the same painter |
| 7 | Polish | Partial | — | Ambient overlay/leaf particles preserved; reduced-motion respected; animation polish deferred |
| 8 | Full QA | Partial | — | typecheck/lint/test/build green; browser smoke test documented in final report |

## Coordinate contract

- Gameplay, collision, A*, interactables, exits, NPC wander and the save checkpoint use **logical world pixels** (`tileSize = 32`).
- Screen position is produced by `worldToScreen()` only at draw time.
- `screenToWorld()` converts click/tap points back to logical pixels.
- Depth = projected foot baseline screen Y; terrain sits at a negative depth.
- Input is screen-relative; `worldDirectionScreenScale()` keeps on-screen speed constant across iso directions.

## Protected areas verified

- `src/game/scenes/WorldScene.ts`, mission registry/data/engine/flow/simulation unchanged.
- Story domain IDs and `storyMode` save namespace unchanged.
- Single `Phaser.Game` / `GameCanvas` lifecycle and the `StoryBoot → StoryPreload → StoryWorld` scene family retained.
- Bridge events unchanged; payload coordinates remain logical.
- `.ECOQUEST_Project_Documentation/` untouched.

## Deliberate simplifications (`ponytail:`)

- Flat terrain: no per-tile elevation until maps author heights.
- Four-cardinal actor art; movement itself supports 8 directions.
- Tap-to-move has no drawn target marker (route is followed silently).

## Remaining work

- Browser visual QA at mobile/tablet/desktop viewports and a final polish pass.
- Optional: per-prop sway tweens, water animation, elevation-aware terrain.