# Mission System

Mission engine lives in `src/engine/mission.ts`. Mission lifecycle is `locked → available → in-progress → completed`; objective lifecycle is `not-started → available → in-progress → completed`. Transitions move one step only. Required objectives gate completion. `src/data/missionDefinitions.ts` owns stable mission/objective IDs and decision effects. Mission 01 unlocks Mission 02; Mission 02 unlocks Mission 03. Learning-gated objectives complete only after learning completion.
