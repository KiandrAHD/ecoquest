# Decision System

Fullscreen-safe city decision workflow. Entry point is the scale button (`Keputusan Kota`) in `MissionHud`, available in normal and fullscreen gameplay without leaving the stage.

## Components

- `src/features/game-ui/MissionHud.tsx` — toolbar button, `aria-label="Keputusan Kota"`, `aria-pressed`, tooltip.
- `src/features/decisions/DecisionPanel.tsx` — modal rendered inside `GameplayStage`. While fullscreen it portals to the stage root (`useDialogContainer`), so the browser keeps painting it.
- `src/features/journal/JournalDialog.tsx` — Decision Journal section reading `decisionHistory`.

## State and logic

- Authoritative state: `useGameStore` fields `player`, `city`, `progression`, `decisionHistory`.
- Decisions come from `src/data/missionDefinitions.ts` (`DecisionDefinition`), including `cost`, `effects`, `requiredObjectives`, `rationale`, `tradeoffs`.
- Preview uses `previewDecision`, which calls the same `validateDecision` used by execution. No separate preview formula.
- Execution: prerequisites → budget → duplicate check → `applyDecision` → immutable city/player update → history entry → autosave.
- Failed validation returns a `DecisionResult` with `ok: false` and leaves state untouched.
- One-time decisions are rejected if their ID already exists in `city.appliedDecisionIds`.

## Fullscreen behavior

- Opening emits `PAUSE_GAME`, sets `isPaused`, locks `document.body` overflow, and moves focus into the panel.
- Closing restores scroll, emits `RESUME_GAME` only when gameplay was not already paused, and restores the controller through the paused flag.
- Phaser is never recreated and no `document.exitFullscreen()` call is made.
- Escape closes confirmation → detail → panel; it never applies a decision.

## Objective consistency

Single authoritative source for objective completion is `useGameStore.progression`. `engine/mission.summarizeInspection` separates `inspected` (discovery) from `completed` (learning/work finished). HUD, sidebar, pause menu, and expedition dashboard all read that summary. Journal discoveries are a separate view and never drive objective status.

## Limitations

- Mission completion remains gated on required objectives, not on applying a decision. Applying one decision cannot complete a mission.
- `reason` strings are player-facing Indonesian copy embedded in the store for failed validation.