# Story Mode Repository Audit

**Date:** 2026-12-06  
**Scope:** Phase 0 read-only audit. Documentation pack `00` through `12` read in full before source inspection.

## Baseline

| Command | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm run lint` | Passed |
| `npm test` | Passed: 38 files, 273 tests |
| `npm run build` | Passed |

No baseline failures found. `dist/` build output existed before this audit and is ignored by Git.

## Current architecture: facts

- React 19.3.1 + TypeScript 5.8.3 + Vite 8.4.0 application. Zustand 5.1.0 owns application and mission domain state. Phaser 4.2.1 owns real-time map/world render state. Versions: `package.json`.
- `src/app/App.tsx` selects screens through `useAppStore().screen`; no router. Phaser-heavy screens are lazy loaded.
- `src/stores/appStore.ts` owns transient UI state, active Mission Mode selection, Phaser-facing presentation state, journal discovery state, and screen navigation.
- `src/stores/gameStore.ts` owns authoritative Mission Mode state and autosaves every successful mission-domain mutation.
- `src/domain/types.ts` defines protected Mission Mode `GameDomainState`. Existing `state.story` is Mission Mode narrative flags plus committed decision IDs. It must not be repurposed.
- `src/services/storage/gameSave.ts` persists `GameDomainState` at `ecoquest.save.v1`, current version `6`. It normalizes parsed data and rejects future versions. Existing migration normalizes defaults rather than destructive conversion.
- `src/game/components/GameCanvas.tsx` owns one Phaser.Game per mounted canvas and destroys it on unmount. Existing behavior creates separate runtime mounts across route changes; it does not keep one long-lived app game.
- `src/game/config/gameConfig.ts` chooses scene list at game creation. It currently supports `world-map` and `mission` only. Mission game config starts `BootScene`, `PreloadScene`, and protected `WorldScene`.
- `src/game/scenes/WorldScene.ts` is protected Mission Mode isometric gameplay. It uses `missionWorldRegistry`, Mission IDs, mission definitions, world effects, objective navigation, and Mission Mode bridge events.
- `src/game/bridge/eventBridge.ts` is generic typed EventTarget infrastructure. `src/game/bridge/events.ts` currently has Mission Mode payloads/events; it can safely gain additive Story Mode events.
- `src/features/game-ui/GameplayStage.tsx`, `GamePrototype.tsx`, `MissionHud.tsx`, `VirtualController.tsx`, and `PauseMenu.tsx` compose Mission Mode Phaser canvas and overlays.
- `src/game/systems/navigation/*`, `src/game/systems/interaction/proximity.ts`, `src/game/input/keyboardFocusGuard.ts`, `src/services/audio/AudioManager.ts`, and settings infrastructure are candidates for selective generic reuse after Story Mode-specific validation.
- CI: `.github/workflows/ci.yml` runs lint, typecheck, test, and production build on Node 22.

## Phaser lifecycle and scene dependencies

`GameCanvas` subscribes bridge listeners, invokes `createGame`, then releases listeners and calls `game.destroy(true)` at unmount. Phaser scene listener cleanup in `WorldScene.dispose()` runs on both shutdown and destroy.

Protected dependency chain:

`GamePrototype` → `GameplayStage` → `GameCanvas(kind="mission")` → `createGameConfig` → `BootScene`, `PreloadScene`, `WorldScene` → `missionWorldRegistry`, mission definitions, `useGameStore`, Mission bridge events.

Story Mode must not attach to this chain by altering `WorldScene` or Mission IDs.

## Persistence findings

`GAME_SAVE_VERSION` is 6. `normalizeGameSave` derives a safe complete state from arbitrary data. `loadGameSave` does not write migrated data; `saveGameSave` serializes the state only after a caller mutation. Corrupt JSON returns `null`; hydration creates a fresh in-memory default but does not overwrite malformed local storage.

Safe adaptation: add `storyMode` to `GameDomainState`, initialize it in `createDefaultDomainState`, normalize it independently, increase save version to 7, and preserve every existing field verbatim/semantically unchanged. Story actions must save full state through existing save service so Mission and Story state remain one atomic payload but separate namespaces. Add an isolated `resetStoryMode`, never call `clearGameSave` for Story reset.

## Existing Story semantics

`GameDomainState.story` contains Mission Mode flags and mission decision IDs. `src/data/story.ts` and Mission UI consume this state. Story Mode requires a new `GameDomainState.storyMode` field and Story-specific identifiers.

## Safe extension points

1. Add `src/domain/story-mode/*`, `src/engine/story-mode/*`, `src/data/story-mode/*`, and `src/features/story-mode/*`.
2. Extend `GameDomainState`, save normalizer, and `useGameStore` with isolated Story Mode state/actions.
3. Add `story-mode` screen ID and Story-specific UI state without changing access gates for Mission screens.
4. Add `GameKind: "story"`; register `StoryBootScene`, `StoryPreloadScene`, `StoryWorldScene` only for this game kind.
5. Add Story bridge events/payloads plus matching cleanup in an isolated Story canvas host.
6. Reuse generic `TypedEventBridge`, settings preference event, audio manager, keyboard focus guard, and component primitives only through Story adapters.

## Protected Mission Mode systems/files

- `src/game/scenes/WorldScene.ts`
- `src/game/config/missionWorldRegistry.ts`
- `src/data/missionDefinitions.ts`, `src/data/missions.ts`, `src/data/districts.ts`
- `src/engine/mission.ts`, `src/engine/missionFlow.ts`, `src/engine/simulation.ts`
- Mission portions of `src/stores/gameStore.ts`, `src/stores/appStore.ts`, and `src/services/storage/gameSave.ts`
- `src/features/missions/*`, `src/features/game-ui/*`, `src/features/districts/*`, `src/features/world-map/*`
- Existing tests under `tests/unit` and `tests/integration`

Additive shared-file edits are allowed only with regression coverage.

## Risks and mitigations

| Risk | Mitigation |
|---|---|
| Story save migration damages campaign fields | Normalize Story Mode separately; add legacy preservation tests; write only after successful story mutation. |
| Story Phaser runtime leaks or duplicates | Keep `GameCanvas` single-owner pattern; Story screen owns one canvas; destroy on unmount; Story scene unsubscribes all bridge/store listeners. |
| Story UI triggers unvalidated progress | React/Phaser emit requests/domain events; pure Story engine validates state/content before mutation. |
| Provisional naming becomes hardcoded | Keep Verdantia, region, character, and content text in registry data. IDs stay stable and Story-prefixed. |
| Mission controls share global bridge events | Add Story-prefixed events. Never reinterpret existing events. |
| Existing main menu omits requested entries | Add Story CTA without removing Mission Mode path. Keep mode labels explicit. |

## Discrepancies from specification

- Specification preference for one application-owned Phaser.Game differs from repository: each mounted `GameCanvas` owns one game and destroys it at unmount. Story Mode will follow repository lifecycle. It will never create two concurrent gameplay canvases.
- Specification suggests a separate Story store. Repository has one authoritative game store and atomic full-save service. Story Mode will be a clearly typed `storyMode` namespace and action group in `useGameStore`, not an independently persisted store. This preserves atomic migration and existing conventions.
- No top-down art/tilemap pipeline exists. Initial Story world will use clearly labeled code-drawn vector placeholders, orthogonal geometry, and centralized region data. No isometric assets will be reused as top-down geometry.

## Final Phase 0 architecture

- **Domain:** `src/domain/story-mode` owns Story IDs, state, content types, conditions, effects, quest events, and ending records.
- **Engine:** pure evaluators/executors under `src/engine/story-mode`; no React or Phaser imports.
- **Content:** centralized `src/data/story-mode` definitions for Greenhaven prologue, characters, dialogues, quests, collectibles, regions, cutscenes, endings.
- **State/save:** `GameDomainState.storyMode`, initialized/normalized in existing persistence path and controlled through isolated `useGameStore` actions.
- **Runtime:** `StoryWorldScene` renders an orthogonal placeholder Greenhaven map and only Story content. It is registered only under `GameKind: "story"`.
- **Presentation:** Story Mode home, HUD, dialogue, journal, pause, ending components own accessible React UI. Phaser emits requests; domain actions validate consequences.
- **Tests:** pure engine/content/save/store tests first; component tests for dialogue/journal/menu; retain all mission tests and full baseline commands each milestone.

## Recommended implementation sequence

1. Isolated Story state, migration, content registry, menu entry, tests.
2. Story game kind, isolated scenes, top-down movement/collision/camera/mobile controls.
3. Interaction bridge, dialogue/effect engine, UI.
4. Quest, discoveries, collectibles, journal.
5. Greenhaven prologue content and cutscene.
6. Ending matrix/evaluator/scene.
7. Additional meaningful regions, responsive and regression polish.
