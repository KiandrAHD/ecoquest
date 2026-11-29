# Mission System

Mission engine: `src/engine/mission.ts`. Mission lifecycle: `locked → available → in-progress → completed`. Objective lifecycle: `not-started → available → in-progress → completed`. Transitions move one step only.

`src/data/missionDefinitions.ts` owns stable IDs, objective guidance, decision effects, completion requirements, and unlock chain. Required objectives, listed learning IDs, one valid mission decision, passed mini-game, and mission-scoped reflection all gate completion. `evaluateMissionCompletion()` returns exact missing requirements; `finalizeMission()` refuses completion until evaluator passes.

`src/stores/gameStore.ts` is authoritative. Every persisted mutation runs `settleMissionCompletion()`. Completion writes one ledger record and grants reward once; repeat autosaves/reloads cannot duplicate unlock or reward. Mission 01 unlocks Mission 02; Mission 02 unlocks Mission 03. Learning-gated objectives complete only after learning completion.

Guidance resolver: `src/engine/missionFlow.ts`. See [MISSION_GUIDANCE.md](./MISSION_GUIDANCE.md).
