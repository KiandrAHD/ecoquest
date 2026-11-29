# Persistence

`src/services/storage/gameSave.ts` stores authoritative domain state under `ecoquest.save.v1`. Payload has `version`, `savedAt`, and validated state. Load normalizes malformed values, ignores future schema versions, and returns fresh defaults when storage is absent/corrupt. `useGameStore` hydrates on app mount and autosaves every domain mutation. Save status exposes `idle`, `saved`, and `unavailable`. Reset removes game save only. Settings and prototype journal keep separate keys.
