# Quest Navigation

Status: **integrated in `WorldScene`; pure modules covered by unit tests**.

## Modules

| Concern | Location |
|---|---|
| Mission/objective lifecycle | `src/engine/mission.ts` |
| Active-objective selection | `src/game/systems/navigation/activeObjective.ts` |
| Grid A* | `src/game/systems/navigation/gridAStar.ts` |
| Legacy Mission 01 adapter | `src/game/systems/navigation/mapAdapter.ts` |
| Quest route planner | `src/game/systems/navigation/QuestNavigator.ts` |
| Path renderer | `src/game/systems/navigation/pathRenderer.ts` |
| Scene integration | `src/game/scenes/WorldScene.ts` |
| HUD objective tracker | `src/features/game-ui/MissionHud.tsx` |

## Authoritative route data

`src/data/missionDefinitions.ts` owns stable objective IDs. World hotspots emit the same ID, so `useGameStore.recordDiscovery(objectId)` resolves mission and objective without label matching. Each district's hotspot IDs are asserted equal to its mission objective IDs in `tests/unit/missionWorldRegistry.test.ts`.

`selectActiveObjective(definition, progress)` returns `null` unless the mission is `in-progress`. It prefers an `in-progress` objective over an `available` one; equal status follows definition order.

## Runtime integration

`WorldScene` owns the route:

1. Builds `QuestNavigationInput` from `getMissionDefinition(missionId)`, authoritative `useGameStore.progression`, active level hotspots, player grid position, and per-district walkability (border margin, `map.blocked`, water).
2. Re-plans when the player crosses a grid tile and whenever `progression` changes (discovery, learning, decision, completion).
3. Renders the planner output with `NavigationPathRenderer` (golden path, animated chevrons, beacon pin, target ring).
4. Uses `planQuestRoute` states: `path`, `arrived`, `unreachable`, `missing-hotspot`. Unreachable/absent hotspots never draw a fake path.
5. Keeps manual movement independent: route display never completes objectives; discovery stays with `recordDiscovery`.
6. Reduced motion (`prefers-reduced-motion` / settings) freezes chevrons and beacon bob while keeping the path and beacon visible.

The HUD shows the active objective title and tells the player to follow the golden path. The path is drawn below props (`depth 1.6`); beacon/label sit above them.

## Tests

- `tests/unit/navigation.test.ts` — objective priority/order and A* behavior.
- `tests/unit/questRoute.test.ts` — route to active objective, blocked hotspot tile → adjacent goal, unreachable route, missing hotspot, no active objective, stable signature, waypoint simplification.

## World-map status source

`WorldMap.tsx` derives all six district statuses from authoritative domain progression through `getDistrictStatusMap(progression)` and pushes that derived state to Phaser. District catalogue data in `src/data/districts.ts` supplies presentation metadata and mission links, not lifecycle status.