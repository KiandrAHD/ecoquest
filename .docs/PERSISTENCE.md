# Persistence

`src/services/storage/gameSave.ts` stores authoritative domain state under `ecoquest.save.v1`. Payload has `version`, `savedAt`, and validated state. Load normalizes malformed values, ignores future schema versions, and returns fresh defaults when storage is absent/corrupt. `useGameStore` hydrates on app mount and autosaves every domain mutation. Save status exposes `idle`, `saved`, and `unavailable`. Reset removes game save only. Settings and prototype journal keep separate keys.

## Schema history

| Version | Added | Migration |
|---|---|---|
| v2 | `worldState` (permanent world consequences) | `normalizeGameSave` fills defaults |
| v3 | `miniGames` (attempts/best score/passed) | same |
| v4 | `briefingsSeen` | same |
| v5 | `assessments` (pre-test/post-test attempts) | `normalizeAssessments` rebuilds attempts and **recomputes** `correct`/`total`/`score` from the stored answers, so a tampered or stale score in LocalStorage can never inflate the Learning Report |
| v6 | `story` (flags + committed decision IDs); six named city indicators replace the four legacy keys | `migrateLegacyIndicators` remaps `environment`/`community`/`economy`/`resourceEfficiency` onto the six named indicators, then `reconcileProgression` repairs the reordered six-mission chain without skipping a chapter |
| v7 | `storyMode` (isolated Story Mode progression namespace) | `normalizeStoryModeState` fills only the missing/invalid `storyMode` slice; every Mission Mode field and the legacy `story` flags are preserved untouched |

Current `GAME_SAVE_VERSION` is `7`. Older saves keep loading with safe defaults for the new fields. The v7 Story Mode slice is normalized independently in `src/services/storage/storyModeSave.ts`, so a malformed or absent `storyMode` value can never discard Mission Mode progress. Story-only reset replaces `storyMode` and keeps the rest of the save; mission-only reset replaces Mission fields and keeps `storyMode`; full erase removes both. The v6 legacy indicator mapping is:

| Legacy key (v5) | New indicator (v6) |
|---|---|
| `environment` | `waterQuality` and `biodiversity` |
| `community` | `environmentalAwareness` |
| `economy` | `circularEconomy` |
| `resourceEfficiency` | `energyEfficiency` |
| `environment` + `resourceEfficiency` (mean) | `wasteManagement` |

Progression repair runs on every load (`reconcileProgression` in `src/engine/mission.ts`). It opens **exactly one** chapter — the first locked mission after the completed prefix — so a legacy save that completed missions 01–02 and the old energy finale opens only Education (03), never cascading into 04/05/06.
