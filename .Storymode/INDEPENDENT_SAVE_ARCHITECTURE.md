# Independent Save Architecture

## Ownership

EcoQuest Campaign and Story Mode own separate LocalStorage collections. A slot ID is local to its collection: Campaign `slot-1` and Story `slot-1` are unrelated records.

| Mode | Saves key | Active pointer |
| --- | --- | --- |
| EcoQuest Campaign | `ecoquest.campaign.saves.v1` | `ecoquest.campaign.active-slot.v1` |
| Story Mode | `ecoquest.story.saves.v1` | `ecoquest.story.active-slot.v1` |

Each collection has exactly `slot-1`, `slot-2`, and `slot-3`.

## Contract

```ts
interface SaveSlot<TState> {
  id: "slot-1" | "slot-2" | "slot-3";
  name: string;
  createdAt: string | null;
  lastPlayedAt: string | null;
  playtimeMs: number;
  state: TState | null;
}
```

Campaign serialization projects `storyMode` to fresh empty state. Story serialization projects every Campaign field to fresh defaults and keeps only `storyMode`. Shared runtime `GameDomainState` does not create shared persistence ownership.

## Autosave and hydration

`GameStore.activeSaveMode` is explicit. `persistGameState(mode, state)` resolves only that mode's active pointer, refuses empty slots, then writes only that collection. No normal gameplay writes `ecoquest.save.v1` or `ecoquest.slots.v1`.

Selecting a slot loads its own projected state, sets `activeSaveMode`, and navigates to its mode. Switching modes reloads a fresh projection, preventing previous mode state from leaking into gameplay.

## Legacy migration

Migration reads `ecoquest.slots.v1` and `ecoquest.save.v1`. Explicit legacy slot `mode` chooses destination collection. Legacy single save projects each started domain independently into the corresponding `slot-1`; a dual-domain save therefore writes both projections once. Source keys remain recovery backups.

`ecoquest.independent-saves.migration.v1` is written only after both collection writes succeed. Existing independent records are never overwritten. Retrying migration is idempotent.

## Reset and recovery

Mode deletion clears only matching collection slot and matching active pointer. Full erase removes both collections, pointers, migration marker, and legacy keys through existing explicit full-reset flow. Malformed collection data reads as three empty slots without deleting raw data.

## Test coverage

`tests/unit/saveSlots.test.ts` covers collections, pointers, write/delete isolation, corruption, migration, hydration, and autosave ownership. `tests/integration/storyMenuAndSlots.test.tsx` covers two separate slot-selection pages and mode-only lists.
