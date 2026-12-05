import { create } from "zustand";
import { useShallow } from "zustand/react/shallow";
import { DEFAULT_SETTINGS, type SettingsState } from "@/data/settings";
import {
  clearSettings,
  hasStoredSettings,
  loadSettings,
  saveSettings,
} from "@/services/storage/settingsStorage";

/**
 * Central, persistent settings store.
 *
 * The store owns the single source of truth for user preferences. Every
 * component reads only the field it needs (`useSettingsStore((s) => s.bodyFont)`),
 * so a volume change never re-renders the game canvas.
 *
 * Writes are write-through: the store updates first (instant UI feedback) and
 * then persists to localStorage. Persistence failures are silent by design —
 * the app keeps working with in-memory preferences.
 */
export interface SettingsStoreState extends SettingsState {
  /** Merge a partial update and persist the result. */
  update: (partial: Partial<SettingsState>) => void;
  /** Restore every default and remove the stored payload (progress untouched). */
  reset: () => void;
  /**
   * Erase stored preferences entirely and fall back to defaults in memory
   * WITHOUT writing them back. Used by "delete all local data" so the device
   * returns to a true first-run state.
   */
  eraseAll: () => void;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

/** Preferences for this session; follows the OS motion preference on first run. */
function initialSettings(): SettingsState {
  const stored = loadSettings();
  if (!hasStoredSettings() && prefersReducedMotion()) {
    stored.reducedMotion = true;
  }
  return stored;
}

export const useSettingsStore = create<SettingsStoreState>((set, get) => ({
  ...initialSettings(),

  update: (partial) => {
    set(partial);
    const { update: _update, reset: _reset, eraseAll: _eraseAll, ...values } = get();
    saveSettings(values);
  },

  reset: () => {
    clearSettings();
    set({ ...DEFAULT_SETTINGS });
    const { update: _update, reset: _reset, eraseAll: _eraseAll, ...values } = get();
    saveSettings(values);
  },

  eraseAll: () => {
    clearSettings();
    set({ ...DEFAULT_SETTINGS });
  },
}));

/** Reads the current preferences without subscribing (for non-React callers). */
export function getSettings(): SettingsState {
  const { update: _update, reset: _reset, eraseAll: _eraseAll, ...values } = useSettingsStore.getState();
  return values;
}

/**
 * Subscribes to the preference values only (actions excluded) with a shallow
 * comparison. Components that need the whole snapshot can use this without
 * re-rendering on unrelated action identity changes.
 */
export function useSettings(): SettingsState {
  return useSettingsStore(
    useShallow((state) => {
      const { update: _update, reset: _reset, eraseAll: _eraseAll, ...values } = state;
      return values;
    }),
  );
}
