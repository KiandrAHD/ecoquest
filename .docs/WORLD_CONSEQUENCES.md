# World Consequences

Status: **domain, data, persistence, Phaser hydration, and NPC reaction display integrated**.

## Decision effect

`src/engine/simulation.ts` applies authored indicator effects only: validates duplicates and budget, returns immutable before/after indicators clamped `0..100`, subtracts cost without a negative balance, and leaves state unchanged on failure.

`src/stores/gameStore.ts` records city state, mission decision ID, decision history, and world-effect IDs in one autosaved domain transition.

## Authored consequence data

`DecisionDefinition` supports:

- `worldEffects`: declarative effect definitions (`structure`, `cleanup`, `vegetation`, `signage`, `npc-reaction`);
- `npcReactions`: authored reaction text keyed by NPC and decision ID.

All three mission decision sets declare effects and reactions. Each effect has a stable ID plus a placement anchor; `placementDefinitions.ts` validates anchor existence, positive dimensions, and anchor-id agreement.

Applied effects also join `LevelMap.blocked`, the same collision geometry used by player footprint checks, safe spawn/recovery, and A*. Rehydration is idempotent, so reload cannot duplicate visuals or collision footprints.

## Persisted world state

```ts
interface WorldState {
  appliedEffectIds: string[];
  permanentEffectIds: string[];
}
```

Stored under `ecoquest.save.v1`, save schema version `2`. Older saves normalize missing `worldState` to empty arrays; IDs are deduplicated. `worldStateTransitions.ts` provides deterministic `registerWorldEffects` and replay-safe `retainPermanentWorldEffects`.

## Rendering and hydration

`WorldEffectRegistry` validates and hydrates definitions by stable ID. `WorldEffectRenderer` hydrates a render target idempotently in deterministic order (permanent first).

`WorldScene` (Phaser) implements the concrete render target:

- On `create`, it collects `worldEffects` from the active mission's decisions and calls `hydrate(useGameStore.getState().worldState)`.
- On every `worldState` change it re-hydrates; already-rendered effect IDs are skipped, so props never double.
- Each effect draws at its anchor's screen position (structure/cleanup/vegetation/signage) and adds its footprint to `map.blocked`, so a consequence is physical, not decorative.
- Effects render below the player/NPC depth by projected baseline, consistent with all other props.
- `dispose` destroys effect graphics on scene shutdown.

## Store sequence

Successful `useGameStore.applyDecision(decisionId)`:

1. Resolve decision definition.
2. Check objective prerequisites.
3. Run simulation validation/application.
4. Add decision ID to city and owning mission progress.
5. Build decision history entry.
6. Register authored `decision.worldEffects` into `worldState`.
7. Autosave complete domain state.

Failed prerequisite, budget, or duplicate validation updates nothing.

## NPC reactions

`src/data/npcReactions.ts` reads reactions from mission decision data at runtime. `DialoguePanel` (in `LearningPanel.tsx`) resolves the current mission's applied decision IDs, filters reactions for the NPC being spoken to, and renders each reaction as a "Reaksi warga" callout. No reaction text is duplicated outside data.

## Replay rules

- One-time effect IDs are never added twice.
- Permanent effects survive mission replay (`retainPermanentWorldEffects`).
- Temporary effects are cleared on replay/reset.
- Reset progress clears `worldState` entirely.

## Validation

- `tests/unit/worldEffects.test.ts` — dedupe, permanent retention, hydration, anchor validation.
- `tests/unit/completion.test.ts` — completion/reward idempotency and save migration.
- Browser QA (required): apply decision, confirm the prop appears once, reload, confirm it persists; talk to the NPC and confirm the reaction text.