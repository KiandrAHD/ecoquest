# 07 — Save System, Isolation, and Migration

## 1. Primary requirement

Story Mode save data must be isolated from Mission Mode progression. Starting, resetting, completing, or migrating Story Mode must not overwrite Mission Mode data.

## 2. Audit before migration

Before changing save code, identify:
- Current save version.
- Existing serialized shape.
- Migration order and fallback behavior.
- Storage key(s).
- Validation and corruption recovery.
- Existing `story` field semantics.
- Whether saves are local, cloud-backed, or both.

Do not assume a version number from this document or previous discussions is still current. Verify the repository.

## 3. State namespace

Add a separate Story Mode namespace conceptually:

```ts
interface GameSave {
  // Existing fields remain intact.
  story: ExistingMissionNarrativeState;
  storyMode: StoryModeState;
}
```

If the existing save shape differs, adapt without renaming or repurposing existing fields.

## 4. Migration strategy

When a save schema update is required:
1. Read the existing save.
2. Validate its current version and shape.
3. Preserve all known existing fields.
4. Initialize a valid empty Story Mode state.
5. Preserve mission narrative flags and mission completion data exactly.
6. Validate Story Mode references and checkpoint.
7. Write the new version only after successful migration.
8. Keep a safe recovery path if parsing or migration fails.

Never replace a malformed or partially readable save with a blank save without first attempting the established recovery strategy.

## 5. Autosave

Autosave after important, committed state transitions:
- Quest started/completed.
- Choice recorded.
- Collectible collected.
- Region unlocked.
- Episode completed.
- Checkpoint changed.
- Ending recorded.

Avoid writing to storage every frame or every small movement update. Debounce or batch non-critical changes where appropriate.

## 6. Checkpoints

A checkpoint is a recovery location, not necessarily a rollback of all committed progress.

Default behavior:
- Restore player location and safe world context.
- Preserve committed quest progress.
- Preserve collected items.
- Preserve recorded choices.
- Preserve unlocked regions.
- Do not replay one-time cutscenes unless designed to replay.

If a true rewind mechanic is later introduced, it must be explicitly designed and must not be confused with normal checkpoint recovery.

## 7. Reset behavior

Provide separate reset actions:
- Reset Story Mode: clears only `storyMode`.
- Reset Mission Mode: preserves Story Mode.
- Full game reset: clears both only after clear confirmation and explicit user intent.

Reset tests must prove that unrelated mode data remains byte-for-byte or semantically unchanged.

## 8. Save validation

Handle:
- Missing `storyMode` in older saves.
- Unknown content IDs.
- Invalid player coordinates.
- Invalid region or episode IDs.
- Duplicate IDs in arrays.
- Malformed choice records.
- Unsupported future save version.
- Storage quota or write failure.

Show a useful error or recovery message. Never leave the game in a half-mutated in-memory state after a failed save.

## 9. Required migration tests

- Current old-version save migrates.
- Mission completion records are preserved.
- Existing mission story flags are preserved.
- New Story Mode state initializes correctly.
- Existing save loads after migration.
- Invalid checkpoint falls back safely.
- Story Mode reset preserves Mission Mode.
- Mission Mode reset preserves Story Mode.
- Full reset clears both only through explicit flow.
## 10. Independent save collections (v1)

Campaign and Story Mode now own separate three-slot collections:

- Campaign: `ecoquest.campaign.saves.v1`, active pointer `ecoquest.campaign.active-slot.v1`.
- Story: `ecoquest.story.saves.v1`, active pointer `ecoquest.story.active-slot.v1`.

Normal autosave never mirrors to `ecoquest.save.v1` and never writes the other mode's collection. Runtime state is projected at persistence boundaries: Campaign stores Campaign data with fresh Story state; Story stores Story data with fresh Campaign state.

Legacy `ecoquest.slots.v1` and `ecoquest.save.v1` remain read-only recovery backups. Migration classifies legacy slots by explicit `mode`, writes both new collections, then sets `ecoquest.independent-saves.migration.v1` only after both writes succeed. Migration retries safely and never overwrites an existing independent slot.

See [INDEPENDENT_SAVE_ARCHITECTURE.md](./INDEPENDENT_SAVE_ARCHITECTURE.md) for contracts, hydration, reset, recovery, and test coverage.
