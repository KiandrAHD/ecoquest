# Isometric 2.5D Transformation — Architecture Audit (Phase 0)

**Date:** 2026-12-10
**Scope:** Read-only audit before the Story Mode isometric 2.5D transformation.
**Baseline:** `main` in sync with `origin/main` (no divergence, clean tree).

## Baseline commands

| Command | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm run lint` | Passed |
| `npm test` | Passed — 62 files, 462 tests |
| `npm run build` | Passed (existing large-chunk warning retained) |

## 1. Current Story Mode architecture

- **Rendering:** orthogonal top-down 2.5D. `StoryWorldScene` positions the player directly in *logical world pixels* (tileSize = 32) and draws ground as `TileSprite`s, props as one `Image` per prop, characters as vector `Graphics` redrawn per pose.
- **Coordinates:** one system only — logical world pixels. `player.x/y`, blocker `StoryBox`es, exits, interactables, discovery zones, and the checkpoint all share it.
- **Collision:** `storyMapCollision.ts` builds AABB boxes in world pixels; `canStandAt` does axis-separated AABB tests. Visual geometry is already separate from collision (trunk/footprint only).
- **Depth:** `depthFor(footY) = footY` (world pixel row).
- **Navigation:** `storyNavigation.ts` is Phaser-free; A* on the logical tile grid via `storyMapCollision.makeTileWalkable`. Routes/waypoints are world pixels.
- **Camera:** `startFollow(player, lerp, lerp)` with zoom from `cameraZoomFor`.
- **Persistence:** checkpoint stores logical `playerPosition {x,y,facing}` through `STORY_PLAYER_MOVED`. Save v7 namespace `storyMode`.

## 2. Existing isometric implementation (Mission Mode reference)

- `src/game/art/iso.ts` is the reference toolkit: `ISO {tileW:64, tileH:32}`, `isoToScreen`, `isoBlock`, `isoWaterTile`, `isoHouse`, `isoTree`, `isoRock`, `isoMarketStall`, `isoBridge`, `isoBench`, `isoStreetLamp`, `isoInfoBoard`, `isoSolarPanels`, `isoWaterTanks`, `isoBarrels`, `isoCharacter`, `isoEco`, `isoShadow`, `isoLabelChip`, `isoGroundRing`.
- `src/game/art/districtLayout.ts` + `greenDistrict.ts` show the pattern: grid-tile map, `project(gx,gy)=isoToScreen`, `paintLevel` terrain into one Graphics, one Graphics per prop with `depth = screenY`, player container at screen coords.
- `WorldScene.ts` is Mission Mode gameplay (PROTECTED). It keeps the player in *screen* space and converts to grid for collision via `screenToGrid`.

## 3. Reusable as-is (no change)

- `src/game/art/iso.ts` — pure drawing helpers; reused directly.
- `src/game/art/districtLayout.ts` helpers `levelSize`, `keyOf` (Layout only; not required).
- `src/game/systems/navigation/gridAStar.ts` — pure A*.
- `src/data/story-mode/storyMapCollision.ts` — authoritative logical collision.
- `src/features/story-mode/storyNavigation.ts`, `storyGuidance.ts` — pure, world-pixel space.
- `StoryModeState`, save schema, bridge infrastructure.

## 4. Needs Story-specific implementation

- **Projection:** a Story `storyIso.ts` (world px ↔ screen px, grid ↔ screen, direction mapping, bounds, depth). `iso.ts` has no inverse and no pixel-space world.
- **Terrain renderer:** `paintLevel` assumes a `LevelMap` with `tiles`; Story maps are rect-based (`blockers/water/paths/props`). A Story painter classifies the rect map into a tile grid and reuses `isoBlock`/`isoWaterTile`.
- **Prop mapping:** `StoryPropKind` → an `iso.ts` draw call (Story props have no iso art yet).
- **Character renderer:** current top-down vector actor → iso actor using `isoCharacter`.
- **Camera/input:** screen-relative input + projected follow target.

## 5. Coordinate-system implications

- **Logical world pixels stay authoritative** for movement, collision, A*, interactables, exits, discovery zones, NPC wander, and the checkpoint. No save migration needed.
- **Screen space is derived** via the projection. Never stored.
- **Depth** becomes the projected baseline screenY of the foot point (monotonic with `gx+gy`).
- **Input:** raw keyboard/joystick axes are screen space; converted to world direction through the inverse projection, then normalized (equal diagonal speed preserved).

## 6. Collision and navigation implications

- Collision unchanged (logical AABB). Visual props may overhang without affecting blocking (already true).
- A* unchanged (logical tile grid).
- Rendered routes/markers project logical waypoints; the data model is untouched.

## 7. Character and NPC implications

- NPC logical positions remain authoritative (already stored on `npcAmbients`); render containers move to projected screen coords.
- `StoryActor` keeps its interface; `setPosition` becomes a *screen* setter, logical position moves to the scene/NPC records.
- `storyCharacterLook` is unchanged so React portraits match the world.

## 8. Save and checkpoint compatibility

- `StoryCheckpoint.playerPosition` keeps logical pixels. The renderer projects it. No schema bump.
- Spawn/resolve checkpoint logic unchanged except projection at draw time.

## 9. Protected Mission Mode files (do not modify)

`src/game/scenes/WorldScene.ts`, `src/game/config/missionWorldRegistry.ts`, `src/data/missionDefinitions.ts`, `src/data/missions.ts`, `src/data/districts.ts`, `src/engine/mission.ts`, `src/engine/missionFlow.ts`, `src/engine/simulation.ts`, Mission features, and Mission save semantics.

`src/game/art/iso.ts` is shared infrastructure: **read-only** reuse. Any change must be purely additive and regression-tested.

## 10. Implementation milestones and regression tests

| Phase | Deliverable | Regression |
|---|---|---|
| 1 | `storyIso.ts` projection + tests | `storyIso.test.ts`; existing geometry/collision tests stay green |
| 2 | Iso terrain + props renderer | collision/navigation tests green; Mission unchanged |
| 3 | Iso character renderer | `storyCharacterLook`/portrait tests green |
| 4 | Movement/collision/input projection + tap-to-move | `storyGeometry`, `tapToMove`, sprint tests green |
| 5 | Gameplay integration | dialogue/quest/journal/exit tests green |
| 6 | Six-region migration | `storyRegionTransition`, `storyProgressionValidator` green |
| 7 | Polish + reduced motion | full suite green |
| 8 | Full QA | full suite + browser matrix |

## Decisions

1. **Projection layer, not a coordinate rewrite.** Logical world pixels remain the single gameplay truth; only presentation is projected. Preserves saves, collision, navigation, and all existing tests.
2. **Reuse `iso.ts` drawing helpers** directly for a guaranteed identical visual language to Campaign.
3. **Screen-relative input**, converted through the inverse projection, so pressing "up" moves the player up the screen as players expect.
4. **Keep `depthFor` and `normalizeMoveInput` untouched**; add iso-specific helpers in `storyIso.ts` so pinned unit tests keep their meaning.
