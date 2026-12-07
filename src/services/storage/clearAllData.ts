import { GAME_SAVE_KEY } from "@/services/storage/gameSave";
import { PROGRESS_STORAGE_KEY } from "@/services/storage/progressStorage";
import { SETTINGS_STORAGE_KEY } from "@/services/storage/settingsStorage";
import {
  CAMPAIGN_ACTIVE_SLOT_KEY,
  CAMPAIGN_SAVES_KEY,
  MIGRATION_KEY,
  SLOTS_KEY,
  STORY_ACTIVE_SLOT_KEY,
  STORY_SAVES_KEY,
} from "@/services/storage/saveSlots";

/** Every localStorage key owned by ECOQUEST. */
export const KNOWN_DATA_KEYS = [
  GAME_SAVE_KEY,
  PROGRESS_STORAGE_KEY,
  SETTINGS_STORAGE_KEY,
  CAMPAIGN_SAVES_KEY,
  STORY_SAVES_KEY,
  CAMPAIGN_ACTIVE_SLOT_KEY,
  STORY_ACTIVE_SLOT_KEY,
  MIGRATION_KEY,
  SLOTS_KEY,
] as const;

/** Prefix matching any present or future `ecoquest.*` payload. */
const DATA_KEY_PREFIX = "ecoquest.";

/**
 * Erases all ECOQUEST data stored on this device: the game save, the
 * exploration journal, and user preferences/settings. Keys belonging to other
 * applications (or the browser) that do not start with `ecoquest.` are left
 * untouched. Storage failures are ignored; callers reset in-memory state
 * separately, so the game always returns to a fresh state even when the
 * browser refuses writes (private mode, quota, disabled storage).
 */
export function clearAllLocalData(): void {
  try {
    if (typeof window === "undefined" || !window.localStorage) return;
    const storage = window.localStorage;
    const keysToRemove = new Set<string>(KNOWN_DATA_KEYS);
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (key && key.startsWith(DATA_KEY_PREFIX)) keysToRemove.add(key);
    }
    for (const key of keysToRemove) {
      try {
        storage.removeItem(key);
      } catch {
        /* ignore per-key storage failures */
      }
    }
  } catch {
    /* ignore storage failures */
  }
}
