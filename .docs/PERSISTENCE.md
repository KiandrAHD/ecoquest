# Persistence

`src/services/storage/gameSave.ts` stores authoritative domain state under `ecoquest.save.v1`. Payload has `version`, `savedAt`, and validated state. Load normalizes malformed values, ignores future schema versions, and returns fresh defaults when storage is absent/corrupt. `useGameStore` hydrates on app mount and autosaves every domain mutation. Save status exposes `idle`, `saved`, and `unavailable`. Reset removes game save only. Settings and prototype journal keep separate keys.

## Schema history

| Version | Added | Migration |
|---|---|---|
| v2 | `worldState` (permanent world consequences) | `normalizeGameSave` fills defaults |
| v3 | `miniGames` (attempts/best score/passed) | same |
| v4 | `briefingsSeen` | same |
| v5 | `assessments` (pre-test/post-test attempts) | `normalizeAssessments` rebuilds attempts and **recomputes** `correct`/`total`/`score` from the stored answers, so a tampered or stale score in LocalStorage can never inflate the Learning Report |

Current `GAME_SAVE_VERSION` is `5`. Older saves keep loading with safe defaults for the new fields.
