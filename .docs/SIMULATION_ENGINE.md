# Simulation Engine

Pure deterministic functions live in `src/engine/simulation.ts`.

`validateDecision` checks duplicate application and budget. `calculateIndicatorChanges` applies only configured data effects. `applyDecision` returns immutable city/player state and before/after snapshots. `normalizeIndicators` clamps all indicators to 0–100. Failed decisions do not mutate state and return player-readable explanations.
