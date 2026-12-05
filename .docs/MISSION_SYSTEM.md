# Mission System

Mission engine: `src/engine/mission.ts`. Mission lifecycle: `locked → available → in-progress → completed`. Objective lifecycle: `not-started → available → in-progress → completed`. Transitions move one step only.

`src/data/missionDefinitions.ts` owns stable IDs, objective guidance, decision effects, completion requirements, and unlock chain. Required objectives, listed learning IDs, one valid mission decision, passed mini-game, and mission-scoped reflection all gate completion. `evaluateMissionCompletion()` returns exact missing requirements; `finalizeMission()` refuses completion until evaluator passes.

`src/stores/gameStore.ts` is authoritative. Every persisted mutation runs `settleMissionCompletion()`. Completion writes one ledger record and grants reward once; repeat autosaves/reloads cannot duplicate unlock or reward. The six-mission chain is strictly linear: 01 `save-our-river` → 02 `zero-waste-neighborhood` → 03 `clean-water-lessons` → 04 `grow-the-green` → 05 `power-the-future` → 06 `circular-city`. Each chapter unlocks only the next; `circular-city` (06) has no `unlocks` and is the terminal chapter. Learning-gated objectives complete only after learning completion. On load, `reconcileProgression()` repairs saves that predate the reorder — see [PERSISTENCE.md](./PERSISTENCE.md).

Guidance resolver: `src/engine/missionFlow.ts`. See [MISSION_GUIDANCE.md](./MISSION_GUIDANCE.md).
