# Mission Transitions

Status: **integrated**. Completion requirements, exactly-once completion ledger, completion/intro/finale overlays, and the unlock chain are implemented and unit-tested.

## Lifecycle orders

Mission: `locked` → `available` → `in-progress` → `completed`.
Objective: `not-started` → `available` → `in-progress` → `completed`.

Generic transitions move exactly one adjacent step forward and never regress. Invalid transitions return the input unchanged.

## Engine functions

Location: `src/engine/mission.ts`.

| Function | Effect |
|---|---|
| `canTransitionMission/Objective` | true only one rank ahead |
| `transitionMission/Objective` | advance one step or return input |
| `startMission` | `available` → `in-progress`; `not-started` objectives become `available` |
| `recordObjectiveDiscovery` | `not-started` → `available` → `in-progress`; no-op when `completed` |
| `completeObjective` | → `completed` when current is `in-progress` |
| `resetMissionProgress` | non-completed mission back to active objectives; completed untouched |
| `isMissionComplete` | legacy: every required objective `completed` |
| `evaluateMissionCompletion` | full gate: required objectives + learning + decision + mini-game + reflection; returns missing requirements and `nextMissionId` |
| `finalizeMission` | completes and unlocks `unlocks` when still `locked`; uses full evaluation when given learning/reflections |
| `summarizeInspection` | `inspected`, `completed`, `total` |

`finalizeMission` keeps a backward-compatible objective-only path when called without context (existing tests/legacy callers). The store always passes learning and reflections.

## Completion requirements

Declared per mission in `src/data/missionDefinitions.ts` via `completionRequirements`:

- `learningIds`: learning content that must be in `learning.completedIds`;
- `decisionIds`: at least one applied decision from this list (mission-scoped `appliedDecisionIds`);
- `miniGame`: `true` requires `miniGames[missionId].passed` from a passed assessment;
- `reflection`: a `reflections` entry for the mission.

Optional objectives never block completion.

## Store-driven completion

`settleMissionCompletion(state)` runs on every autosave (`src/stores/gameStore.ts`):

1. For each mission definition in order, skip `completed` missions.
2. Run `evaluateMissionCompletion` with the draft learning, mini-game progress, and reflections.
3. If complete, `finalizeMission` completes it and unlocks the next mission.
4. If no ledger record exists, append `MissionCompletionRecord { missionId, completedAt, rewardGranted: true }` and add `MISSION_COMPLETE_REWARD` (60) once.

Because the ledger is the reward gate, repeated autosaves, re-renders, or reloads never double-grant. `applyCompletionRewards` status-diff logic was removed.

Save migration: v1 saves have no `missionCompletions`; `normalizeGameSave` projects any `completed` mission status into a record with `rewardGranted: true`, so old completions do not pay out again. `completedAt` uses the save timestamp (`new Date(0)` when absent) for determinism.

## UI transitions (`src/features/missions/transitions/`)

`MissionTransitionOverlay` is mounted inside `GameplayStage` and watches the active mission's ledger record:

1. On completion of currently open mission, show `MissionCompleteScreen`. Reload keeps this active mission's completion surface available; records for other missions are pre-seeded as handled.
2. `Lanjutkan` → if a next mission exists, show `NextMissionIntro`; otherwise `FinaleScreen`.
3. `NextMissionIntro` counts down 5 seconds and auto-starts; `Tunda` closes without starting; reduced motion disables auto-countdown and shows only explicit `Mulai Mission Berikutnya`.
4. Auto/`Mulai Mission Berikutnya` selects + starts next mission. `GameCanvas` changes mission through its existing lifecycle; no second Phaser instance is created. Historic journal discoveries are retained.
5. Mission 03 loads through `missionWorldRegistry` into real Energy District. `FinaleScreen` (Mission 03, no `unlocks`) returns to world map.

While any overlay is visible, the world pauses via `PAUSE_GAME`/`RESUME_GAME` (`reason: "mission-transition"`). All overlays portal into the fullscreen stage root via `useDialogContainer`, so the transition never calls `document.exitFullscreen()` and never recreates the Phaser instance.

## Unlock chain

- `save-our-river` → `zero-waste-neighborhood`
- `zero-waste-neighborhood` → `power-the-future`
- `power-the-future` → none (finale)

Initial progression: Mission 01 `available`, others `locked`.

## Edge behavior

- Repeated discovery of a completed objective is a no-op.
- Unknown objective IDs are ignored.
- Duplicate learning completion is idempotent.
- Reward is granted once per mission, regardless of repeat evaluations or reload.
- `finalizeMission` unlocks the next mission only while it is `locked`.

## Known limitations

- `MissionSelect` "Buka Lagi" still calls `startMission`, a no-op for completed missions; replaying a completed mission is not supported yet.
- `resetMissionProgress` leaves completed missions unchanged.
- Mission 02/03 district content is registry-routed. Browser QA captures desktop and mobile transition evidence in `.docs/visual-qa/`.
- `progressAfterLearning` scans all missions (correct today, not constrained to the active mission).