# Mission World Registry

Status: **integrated**. All six missions route through one registry into one `WorldScene`. Browser smoke verification completed for Education, Green, and Waste; visual parity remains a human-playtest concern.

## Purpose

`src/game/config/missionWorldRegistry.ts` is the single mission-to-world lookup. It maps each `MissionId` to district, level builder, map builder, terrain painter, grid metadata, origin, and camera bounds. One shared `WorldScene` renders every registered mission; the registry decides which level data feeds it.

## Registry entries

| Mission | District | Level module | Grid |
|---|---|---|---|
| `save-our-river` | `river` | `game/art/riverVillage.ts` | `VILLAGE_GRID` |
| `zero-waste-neighborhood` | `market` | `game/art/marketDistrict.ts` | `MARKET_GRID` |
| `clean-water-lessons` | `education` | `game/art/educationDistrict.ts` | `EDUCATION_GRID` |
| `grow-the-green` | `green` | `game/art/greenDistrict.ts` | `GREEN_GRID` |
| `power-the-future` | `energy` | `game/art/energyDistrict.ts` | `ENERGY_GRID` |
| `circular-city` | `waste` | `game/art/wasteDistrict.ts` | `WASTE_GRID` |

Shared level geometry contract lives in `src/game/art/districtLayout.ts` (`LevelMap`, `LevelBuild`, `LevelHotspot`, `createLevelMap`, `paintLevel`, `blockArea`, `keyOf`). Every district speaks the same tile language, so `WorldScene` has no per-district branches.

## Public API

- `ALL_MISSION_IDS`, `DEFAULT_MISSION_ID`.
- `setActiveMissionId(id)` / `getActiveMissionId()`: config-to-scene handshake.
- `isMissionId(value)`: runtime guard for saved/external strings.
- `getMissionWorld(id)`: returns entry; unknown ID falls back to the default so stale data cannot blank the world.
- `allMissionWorlds()`, `buildMissionMap(id)`.

Registry imports Phaser only as a type, so it is unit-testable.

## Runtime contract

1. React selects a mission.
2. Gameplay config receives `missionId` and calls `setActiveMissionId` before Phaser boots.
3. Shared `WorldScene.init()` reads explicit scene data or the active mission, validates the ID, and stores the request.
4. `WorldScene.create()` resolves the registry entry, paints the registered map, builds the level, sets camera bounds, hydrates world effects, and plans the quest route.
5. Scene emits `MISSION_SCENE_READY` with actual mission and district IDs.
6. React keeps ownership of progression, panels, economy, pause, and save.

Phaser owns only transient render and input state.

## Objective mapping

| Mission | Objectives / hotspots |
|---|---|
| 01 | `clue-drain`, `clue-waste`, `knowledge-eco`, `npc-bu-sari`, `community-cleanup`, optional `eco-companion` |
| 02 | `market-sorting`, `market-organic`, `market-vendor` |
| 03 | `education-classroom`, `education-lab`, `education-teacher` |
| 04 | `green-canopy`, `green-nursery`, `green-ranger` |
| 05 | `energy-grid`, `energy-solar`, `energy-household` |
| 06 | `waste-chain`, `waste-recycling`, `waste-mrf`, `waste-worker` |

Every hotspot ID matches a stable objective ID in `missionDefinitions.ts`. `tests/unit/missionWorldRegistry.test.ts` asserts this equality for all six missions, so a rogue hotspot fails CI.

## Correctness rules

- Unknown mission IDs never crash startup; registry fallback is intentional.
- Scene data is validated with `isMissionId`.
- Registry grid/origin/size must match the level builder output.
- Domain objective totals are definition-driven; scene hotspot count is presentation only.
- Scene visited set is transient; authoritative discovery lives in `useGameStore.progression`.
- World effects hydrate from persisted effect IDs, never from hotspot visits.

## Verification

- `tests/unit/missionWorldRegistry.test.ts` — lookup, fallback, map build, ID guard, hotspot/objective alignment.
- Browser QA: verified World Map lock state plus Education, Green, and Waste scene load/hotspot counts. Human playtesting remains required to confirm every hotspot is comfortably reachable on all target devices.

## Extension checklist

- Add mission definition, objectives, decisions, unlock relation.
- Add district art module (map builder, terrain painter, level builder, hotspots).
- Add registry entry with exact grid, origin, and world size.
- Add IDs to shared types where needed.
- Add unit tests for lookup, fallback, map build, ID guard, hotspot alignment.
- Browser-test selection, load, objectives, decision, completion, unlock, reload.
- Run `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`.