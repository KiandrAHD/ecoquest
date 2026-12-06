/**
 * Three-slot save management for EcoQuest.
 *
 * Slots are profile/save containers stored under `ecoquest.slots.v1`. Each slot
 * records its game mode (`mission` | `story`) so Mission Mode and Story Mode
 * saves cannot overwrite one another.
 *
 * Backward compatibility with the legacy `ecoquest.save.v1` single-key schema:
 * the legacy key stays as a mirror of the active slot (existing tests keep
 * passing) and is used as the migration source when no slots store exists yet.
 *
 * Migration: if no slots key exists but a legacy save does, the legacy save
 * migrates into Slot 01 with a derived mode. The legacy key is never deleted,
 * so a failed migration cannot destroy the original data.
 */

import type { GameDomainState } from "@/domain/types";
import {
  createDefaultDomainState,
  loadGameSave,
  normalizeGameSave,
  saveGameSave,
} from "@/services/storage/gameSave";

export type SaveSlotMode = "mission" | "story";
export type SaveSlotId = "slot-1" | "slot-2" | "slot-3";

export const SAVE_SLOT_IDS: readonly SaveSlotId[] = ["slot-1", "slot-2", "slot-3"] as const;

export const SLOTS_KEY = "ecoquest.slots.v1";
export const SLOTS_VERSION = 1;

export interface SaveSlot {
  id: SaveSlotId;
  mode: SaveSlotMode | null;
  name: string;
  createdAt: string | null;
  lastPlayedAt: string | null;
  /** Accumulated playtime in milliseconds (best-effort, not authoritative). */
  playtimeMs: number;
  state: GameDomainState | null;
}

export interface SaveSlotsStore {
  version: number;
  activeSlotId: SaveSlotId | null;
  slots: SaveSlot[];
}

/** Derives the mode of a legacy save when auto-migrating it into Slot 01. */
function deriveLegacyMode(state: GameDomainState): SaveSlotMode {
  const storyStarted =
    state.storyMode.status !== "not-started" ||
    state.storyMode.completedQuestIds.length > 0 ||
    state.storyMode.endingId !== null;
  const missionStarted =
    Object.values(state.progression.missions).some(
      (mission) => mission.status === "in-progress" || mission.status === "completed",
    ) || state.missionCompletions.length > 0;

  // A combined save is attributed to Mission Mode (the primary existing mode);
  // Story Mode progress inside it is preserved in the slot state either way.
  return storyStarted && !missionStarted ? "story" : "mission";
}

function emptySlot(id: SaveSlotId): SaveSlot {
  return { id, mode: null, name: "", createdAt: null, lastPlayedAt: null, playtimeMs: 0, state: null };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function safeStorage(): Storage | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

function slotNumber(id: SaveSlotId): string {
  return id.replace("slot-", "");
}

function normalizeSlot(raw: unknown, id: SaveSlotId): SaveSlot {
  if (!isRecord(raw)) return emptySlot(id);

  const mode = raw.mode === "story" ? "story" : raw.mode === "mission" ? "mission" : null;
  const hasState = isRecord(raw.state);
  const defaultName = mode === "story" ? "Cerita" : mode === "mission" ? "Misi" : "Simpanan";

  return {
    id,
    mode: hasState ? mode : null,
    name:
      typeof raw.name === "string" && raw.name.trim()
        ? raw.name.trim()
        : `${defaultName} — Slot ${slotNumber(id)}`,
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : null,
    lastPlayedAt: typeof raw.lastPlayedAt === "string" ? raw.lastPlayedAt : null,
    playtimeMs:
      typeof raw.playtimeMs === "number" && Number.isFinite(raw.playtimeMs)
        ? Math.max(0, Math.floor(raw.playtimeMs))
        : 0,
    state: hasState ? normalizeGameSave(raw.state) : null,
  };
}

function normalizeSlotsStore(parsed: unknown): SaveSlotsStore | null {
  if (!isRecord(parsed)) return null;
  if (typeof parsed.version !== "number" || parsed.version > SLOTS_VERSION) return null;
  if (!Array.isArray(parsed.slots) || parsed.slots.length !== SAVE_SLOT_IDS.length) return null;

  return {
    version: SLOTS_VERSION,
    activeSlotId:
      typeof parsed.activeSlotId === "string" &&
      (SAVE_SLOT_IDS as readonly string[]).includes(parsed.activeSlotId)
        ? (parsed.activeSlotId as SaveSlotId)
        : null,
    slots: parsed.slots.map((rawSlot, index) => {
      const id = SAVE_SLOT_IDS[index] ?? (`slot-${index + 1}` as SaveSlotId);
      return normalizeSlot(rawSlot, id);
    }),
  };
}

/**
 * Loads the slots store. When no slots key exists but a legacy save does, the
 * legacy save migrates into Slot 01 (derived mode, full data preserved) and the
 * result is persisted so the migration is idempotent.
 */
export function loadSlots(): SaveSlotsStore {
  const storage = safeStorage();

  if (storage) {
    try {
      const raw = storage.getItem(SLOTS_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        const normalized = normalizeSlotsStore(parsed);
        if (normalized) return normalized;
      }
    } catch {
      /* corrupt payload → fall through to migration below */
    }
  }

  const now = new Date().toISOString();
  const baseSlots: SaveSlot[] = SAVE_SLOT_IDS.map((id) => emptySlot(id));
  const legacy = loadGameSave();

  if (legacy) {
    baseSlots[0] = {
      id: "slot-1",
      mode: deriveLegacyMode(legacy.state),
      name: `Simpanan Lama — Slot 1`,
      createdAt: legacy.savedAt ?? now,
      lastPlayedAt: legacy.savedAt ?? now,
      playtimeMs: 0,
      state: legacy.state,
    };
  }

  const migrated: SaveSlotsStore = {
    version: SLOTS_VERSION,
    activeSlotId: null,
    slots: baseSlots,
  };
  // Persist so the migration does not re-run on every load. The legacy key is
  // intentionally NOT removed: it stays as a recovery backup.
  saveSlots(migrated);
  return migrated;
}

/** Persists the slots store. Returns whether the write succeeded. */
export function saveSlots(store: SaveSlotsStore): boolean {
  const storage = safeStorage();
  if (!storage) return false;
  try {
    storage.setItem(SLOTS_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

/** Returns the slot with the given id, or null. */
export function getSlot(slots: SaveSlotsStore, id: SaveSlotId): SaveSlot | null {
  return slots.slots.find((slot) => slot.id === id) ?? null;
}

/** True only when the slot holds a state of the requested mode. */
export function isSlotCompatible(slot: SaveSlot | null, mode: SaveSlotMode): boolean {
  return slot?.mode === mode && slot?.state !== null;
}

/**
 * Writes the authoritative state into the given slot (autosave target) and
 * accumulates playtime. Only that slot is touched. Callers still mirror to the
 * legacy key separately for backward compatibility.
 */
export function writeSlotState(
  slotId: SaveSlotId,
  state: GameDomainState,
  meta?: { playtimeDeltaMs?: number },
): boolean {
  const slots = loadSlots();
  const index = slots.slots.findIndex((slot) => slot.id === slotId);
  if (index === -1) return false;

  const previous = slots.slots[index];
  const now = new Date();
  const elapsed =
    meta?.playtimeDeltaMs ??
    Math.max(
      0,
      now.getTime() - (previous.lastPlayedAt ? new Date(previous.lastPlayedAt).getTime() : now.getTime()),
    );

  const nextSlots = [...slots.slots];
  nextSlots[index] = {
    ...previous,
    state,
    lastPlayedAt: now.toISOString(),
    playtimeMs: previous.playtimeMs + elapsed,
  };
  return saveSlots({ ...slots, activeSlotId: slotId, slots: nextSlots });
}

/**
 * Creates (or replaces) a slot for the requested mode with a fresh default
 * domain state. The slot becomes the active one.
 */
export function createSlot(slotId: SaveSlotId, mode: SaveSlotMode, customName?: string): SaveSlot | null {
  const slots = loadSlots();
  const index = slots.slots.findIndex((slot) => slot.id === slotId);
  if (index === -1) return null;

  const now = new Date().toISOString();
  const number = slotNumber(slotId);
  const name =
    customName?.trim() ||
    (mode === "story" ? `Petualangan — Slot ${number}` : `Misi — Slot ${number}`);

  const fresh: SaveSlot = {
    id: slotId,
    mode,
    name,
    createdAt: now,
    lastPlayedAt: now,
    playtimeMs: 0,
    state: createDefaultDomainState(),
  };
  const nextSlots = [...slots.slots];
  nextSlots[index] = fresh;
  const ok = saveSlots({ ...slots, activeSlotId: slotId, slots: nextSlots });
  return ok ? fresh : null;
}

/** Clears one slot back to empty. Other slots are untouched. */
export function deleteSlot(slotId: SaveSlotId): boolean {
  const slots = loadSlots();
  const index = slots.slots.findIndex((slot) => slot.id === slotId);
  if (index === -1) return false;

  const nextSlots = [...slots.slots];
  nextSlots[index] = emptySlot(slotId);
  return saveSlots({
    ...slots,
    activeSlotId: slots.activeSlotId === slotId ? null : slots.activeSlotId,
    slots: nextSlots,
  });
}

/** Updates the active slot pointer without touching slot contents. */
export function setActiveSlot(slotId: SaveSlotId | null): boolean {
  const slots = loadSlots();
  return saveSlots({ ...slots, activeSlotId: slotId });
}

/** Returns the currently active slot (if any). */
export function getActiveSlot(): SaveSlot | null {
  const slots = loadSlots();
  if (!slots.activeSlotId) return null;
  return getSlot(slots, slots.activeSlotId);
}

/**
 * Mirrors the current domain state to the active slot (if any) AND to the
 * legacy key. Called by the game store autosave so both stores stay in sync.
 * When no slot is active this is a plain legacy write (existing behaviour).
 */
export function persistGameState(state: GameDomainState): boolean {
  const legacyOk = saveGameSave(state);
  const active = getActiveSlot();
  if (!active) return legacyOk;
  const slotOk = writeSlotState(active.id, state);
  return legacyOk && slotOk;
}

/** Removes the slots key (full erase flow). The legacy key is handled elsewhere. */
export function clearSlotData(): void {
  const storage = safeStorage();
  if (!storage) return;
  try {
    storage.removeItem(SLOTS_KEY);
  } catch {
    /* ignore */
  }
}

/** Removes BOTH the slots key and the legacy key (full erase). */
export function clearAllSaveData(): void {
  clearSlotData();
  const storage = safeStorage();
  if (!storage) return;
  try {
    storage.removeItem("ecoquest.save.v1");
  } catch {
    /* ignore */
  }
}

