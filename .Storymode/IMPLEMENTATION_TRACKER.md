# Story Mode Implementation Tracker

| Phase | Task | Status | Files changed | Tests executed | Acceptance | Commit SHA | Known limitations |
|---|---|---|---|---|---|---|---|
| 0 | Read full specification, audit repository, baseline checks, design freeze | COMPLETED | `REPOSITORY_AUDIT.md`, `ARCHITECTURE_DECISIONS.md`, this file | typecheck, lint, 273-test suite, build: passed | Audit and architecture complete. Mission boundaries identified. | `2a6313f` | Manual browser QA not run in Phase 0. |
| 1 | Isolated domain foundation | COMPLETED | `src/domain/story-mode/*`, `src/engine/story-mode/*`, `src/data/story-mode/*`, `src/services/storage/storyModeSave.ts`, `src/features/story-mode/*`, `src/game/scenes/story/*`, `src/domain/types.ts`, `src/services/storage/gameSave.ts`, `src/stores/gameStore.ts`, `src/app/App.tsx`, `src/types/index.ts`, `src/game/config/*`, `src/game/bridge/events.ts`, `tests/unit/storyModeFoundation.test.ts`, `.docs/PERSISTENCE.md` | typecheck, lint, 283-test suite (39 files), build: passed | `storyMode` namespace isolated; save v7 migration preserves Mission fields; Story reset ≠ Mission reset; content validator clean. | Pending commit | Story HUD/dialogue UI and scene polish land in later phases. |
| 2 | Top-down playable prototype | NOT_STARTED | — | — | — | — | — |
| 3 | Interaction and dialogue engine | NOT_STARTED | — | — | — | — | — |
| 4 | Quest and exploration systems | NOT_STARTED | — | — | — | — | — |
| 5 | Prologue vertical slice | NOT_STARTED | — | — | — | — | — |
| 6 | Narrative consequences and endings | NOT_STARTED | — | — | — | — | — |
| 7 | Expansion and release polish | NOT_STARTED | — | — | — | — | — |

## Phase 0 mission regression assessment

No production source changed. Existing Mission Mode test suite passed: 38 files / 273 tests. No Mission behavior impact.

## Phase 1 mission regression assessment

Mission Mode protection verified by tests, not assumptions:
- Save v6 → v7 migration keeps `player`, `progression`, `missionCompletions`, and legacy `story` flags intact while only `storyMode` is filled (`storyModeFoundation.test.ts`).
- `resetStoryMode` clears Story Mode only; Mission coins/progress survive and the full save is rewritten atomically.
- `resetMissionProgressOnly` (now used by the journal "Hapus seluruh progres" flow) clears Mission fields and preserves Story Mode.
- `eraseAllLocalData` still removes every `ecoquest.*` key and resets both domains.
- `WorldScene`, mission data, mission tests, and mission entry points were not modified. Full suite: 39 files / 283 tests passed. `GAME_SAVE_VERSION` assertion updated 6 → 7 intentionally.
