import {
  DEFAULT_SETTINGS,
  FONT_FAMILY_IDS,
  DISPLAY_FONT_IDS,
  FONT_SCALE_IDS,
  LINE_HEIGHT_IDS,
  LETTER_SPACING_IDS,
  INTERFACE_SCALE_IDS,
  LANGUAGE_IDS,
  TOUCH_CONTROL_MODES,
  type SettingsState,
} from "@/data/settings";

/**
 * Persistence for user preferences.
 *
 * Stored under its own key (`ecoquest.settings.v1`) so resetting preferences can
 * never touch saved mission progress, which lives in `ecoquest.progress.v1`.
 * Every value is validated on read; unknown or corrupt data falls back to the
 * documented default instead of crashing the app.
 */
export const SETTINGS_STORAGE_KEY = "ecoquest.settings.v1";
export const SETTINGS_SCHEMA_VERSION = 1;

interface StoredSettings {
  version: number;
  values: Partial<SettingsState>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function pickEnum<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

function pickBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function pickVolume(value: unknown, fallback: number): number {
  if (typeof value !== "number" || Number.isNaN(value)) return fallback;
  return Math.max(0, Math.min(100, Math.round(value)));
}

/** Coerces arbitrary parsed data into a complete, valid settings object. */
export function normalizeSettings(raw: unknown): SettingsState {
  const source = isRecord(raw) ? raw : {};
  return {
    language: pickEnum(source.language, LANGUAGE_IDS, DEFAULT_SETTINGS.language),
    confirmBeforeExit: pickBoolean(source.confirmBeforeExit, DEFAULT_SETTINGS.confirmBeforeExit),

    interfaceScale: pickEnum(source.interfaceScale, INTERFACE_SCALE_IDS, DEFAULT_SETTINGS.interfaceScale),
    reduceEffects: pickBoolean(source.reduceEffects, DEFAULT_SETTINGS.reduceEffects),

    bodyFont: pickEnum(source.bodyFont, FONT_FAMILY_IDS, DEFAULT_SETTINGS.bodyFont),
    displayFont: pickEnum(source.displayFont, DISPLAY_FONT_IDS, DEFAULT_SETTINGS.displayFont),
    fontScale: pickEnum(source.fontScale, FONT_SCALE_IDS, DEFAULT_SETTINGS.fontScale),
    lineHeight: pickEnum(source.lineHeight, LINE_HEIGHT_IDS, DEFAULT_SETTINGS.lineHeight),
    letterSpacing: pickEnum(source.letterSpacing, LETTER_SPACING_IDS, DEFAULT_SETTINGS.letterSpacing),

    musicEnabled: pickBoolean(source.musicEnabled, DEFAULT_SETTINGS.musicEnabled),
    sfxEnabled: pickBoolean(source.sfxEnabled, DEFAULT_SETTINGS.sfxEnabled),
    musicVolume: pickVolume(source.musicVolume, DEFAULT_SETTINGS.musicVolume),
    sfxVolume: pickVolume(source.sfxVolume, DEFAULT_SETTINGS.sfxVolume),

    reducedMotion: pickBoolean(source.reducedMotion, DEFAULT_SETTINGS.reducedMotion),
    highContrast: pickBoolean(source.highContrast, DEFAULT_SETTINGS.highContrast),
    largerControls: pickBoolean(source.largerControls, DEFAULT_SETTINGS.largerControls),
    keyboardHints: pickBoolean(source.keyboardHints, DEFAULT_SETTINGS.keyboardHints),

    showTutorialHints: pickBoolean(source.showTutorialHints, DEFAULT_SETTINGS.showTutorialHints),
    showInteractionPrompts: pickBoolean(source.showInteractionPrompts, DEFAULT_SETTINGS.showInteractionPrompts),
    cameraFollow: pickBoolean(source.cameraFollow, DEFAULT_SETTINGS.cameraFollow),
    touchControls: pickEnum(source.touchControls, TOUCH_CONTROL_MODES, DEFAULT_SETTINGS.touchControls),
    autoTutorial: pickBoolean(source.autoTutorial, DEFAULT_SETTINGS.autoTutorial),
    tapToMove: pickBoolean(source.tapToMove, DEFAULT_SETTINGS.tapToMove),
  };
}

function safeStorage(): Storage | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Reads and validates settings; returns defaults when absent or corrupt. */
export function loadSettings(): SettingsState {
  const storage = safeStorage();
  if (!storage) return { ...DEFAULT_SETTINGS };
  try {
    const raw = storage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed: unknown = JSON.parse(raw);
    const values = isRecord(parsed) && isRecord(parsed.values) ? parsed.values : parsed;
    return normalizeSettings(values);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

/** Persists settings with a schema version stamp. Never throws. */
export function saveSettings(settings: SettingsState): boolean {
  const storage = safeStorage();
  if (!storage) return false;
  try {
    const payload: StoredSettings = { version: SETTINGS_SCHEMA_VERSION, values: settings };
    storage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

/** Removes stored preferences only. Mission progress is untouched. */
export function clearSettings(): void {
  const storage = safeStorage();
  if (!storage) return;
  try {
    storage.removeItem(SETTINGS_STORAGE_KEY);
  } catch {
    /* ignore storage failures */
  }
}

/** True when the browser offers persistent storage at all. */
export function hasSettingsStorage(): boolean {
  return safeStorage() !== null;
}

/** True when a settings payload (valid or not) is already present. */
export function hasStoredSettings(): boolean {
  const storage = safeStorage();
  if (!storage) return false;
  try {
    return storage.getItem(SETTINGS_STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}
