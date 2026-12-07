import type { GameDomainState } from "@/domain/types";
import { createEmptyStoryModeState } from "@/domain/story-mode/storyTypes";
import { createDefaultDomainState, loadGameSave, normalizeGameSave } from "@/services/storage/gameSave";

/**
 * Independent save collections.
 *
 * EcoQuest Campaign (`mission`) and Story Mode (`story`) own separate
 * localStorage keys, separate three-slot collections, and separate active-slot
 * pointers. There is no shared `mode`-tagged slot list and no global active slot:
 * a write can only ever reach the collection of the mode it was made for.
 *
 * Legacy keys (`ecoquest.slots.v1`, `ecoquest.save.v1`) are read once for
 * migration and then kept as recovery backups; normal gameplay never writes
 * them.
 */

export type SaveSlotMode = "mission" | "story";
export type SaveSlotId = "slot-1" | "slot-2" | "slot-3";

export const SAVE_SLOT_IDS: readonly SaveSlotId[] = ["slot-1", "slot-2", "slot-3"] as const;
export const SLOTS_VERSION = 1;

export const CAMPAIGN_SAVES_KEY = "ecoquest.campaign.saves.v1";
export const STORY_SAVES_KEY = "ecoquest.story.saves.v1";
export const CAMPAIGN_ACTIVE_SLOT_KEY = "ecoquest.campaign.active-slot.v1";
export const STORY_ACTIVE_SLOT_KEY = "ecoquest.story.active-slot.v1";
export const MIGRATION_KEY = "ecoquest.independent-saves.migration.v1";
/** Legacy shared collection (read-only migration source). */
export const SLOTS_KEY = "ecoquest.slots.v1";

export interface SaveSlot<TState = GameDomainState> {
  id: SaveSlotId;
  name: string;
  createdAt: string | null;
  lastPlayedAt: string | null;
  playtimeMs: number;
  state: TState | null;
}

export interface SaveSlotsStore<TState = GameDomainState> {
  version: number;
  activeSlotId: SaveSlotId | null;
  slots: SaveSlot<TState>[];
}

function safeStorage(): Storage | null {
  try {
    return typeof window !== "undefined" && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function slotNumber(id: SaveSlotId): string {
  return id.slice("slot-".length);
}

function emptySlot<T>(id: SaveSlotId): SaveSlot<T> {
  return { id, name: "", createdAt: null, lastPlayedAt: null, playtimeMs: 0, state: null };
}

function emptyStore<T>(): SaveSlotsStore<T> {
  return { version: SLOTS_VERSION, activeSlotId: null, slots: SAVE_SLOT_IDS.map((id) => emptySlot<T>(id)) };
}

function savesKeyFor(mode: SaveSlotMode): string {
  return mode === "story" ? STORY_SAVES_KEY : CAMPAIGN_SAVES_KEY;
}

function activeKeyFor(mode: SaveSlotMode): string {
  return mode === "story" ? STORY_ACTIVE_SLOT_KEY : CAMPAIGN_ACTIVE_SLOT_KEY;
}

function defaultNameFor(mode: SaveSlotMode, id: SaveSlotId): string {
  return `${mode === "story" ? "Petualangan" : "Kampanye"} — Slot ${slotNumber(id)}`;
}

/** Keeps only the slice of a domain state that the given mode owns. */
export function projectStateForMode(mode: SaveSlotMode, state: GameDomainState): GameDomainState {
  if (mode === "story") {
    return { ...createDefaultDomainState(), storyMode: state.storyMode };
  }
  return { ...state, storyMode: createEmptyStoryModeState() };
}

function normalizeForMode(mode: SaveSlotMode, raw: unknown): GameDomainState {
  return projectStateForMode(mode, normalizeGameSave(raw));
}

function normalizeSlot<T>(raw: unknown, id: SaveSlotId, normalize: (value: unknown) => T): SaveSlot<T> {
  if (!isRecord(raw)) return emptySlot<T>(id);
  const hasState = raw.state !== null && raw.state !== undefined;
  return {
    id,
    name: typeof raw.name === "string" && raw.name.trim() ? raw.name.trim() : "",
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : null,
    lastPlayedAt: typeof raw.lastPlayedAt === "string" ? raw.lastPlayedAt : null,
    playtimeMs:
      typeof raw.playtimeMs === "number" && Number.isFinite(raw.playtimeMs)
        ? Math.max(0, Math.floor(raw.playtimeMs))
        : 0,
    state: hasState ? normalize(raw.state) : null,
  };
}

function readCollection<T>(key: string, normalize: (value: unknown) => T): SaveSlotsStore<T> {
  const storage = safeStorage();
  if (!storage) return emptyStore<T>();
  try {
    const raw = storage.getItem(key);
    if (!raw) return emptyStore<T>();
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || parsed.version !== SLOTS_VERSION || !Array.isArray(parsed.slots)) {
      return emptyStore<T>();
    }
    const slots = parsed.slots;
    const active = parsed.activeSlotId;
    return {
      version: SLOTS_VERSION,
      activeSlotId: SAVE_SLOT_IDS.includes(active as SaveSlotId) ? (active as SaveSlotId) : null,
      slots: SAVE_SLOT_IDS.map((id, index) => normalizeSlot(slots[index], id, normalize)),
    };
  } catch {
    return emptyStore<T>();
  }
}

function writeCollection<T>(key: string, value: SaveSlotsStore<T>): boolean {
  const storage = safeStorage();
  if (!storage) return false;
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function readActivePointer(mode: SaveSlotMode): SaveSlotId | null {
  const storage = safeStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(activeKeyFor(mode));
    return SAVE_SLOT_IDS.includes(raw as SaveSlotId) ? (raw as SaveSlotId) : null;
  } catch {
    return null;
  }
}

function writeActivePointer(mode: SaveSlotMode, id: SaveSlotId | null): boolean {
  const storage = safeStorage();
  if (!storage) return false;
  try {
    if (id) storage.setItem(activeKeyFor(mode), id);
    else storage.removeItem(activeKeyFor(mode));
    return true;
  } catch {
    return false;
  }
}

/**
 * One-time migration of the shared legacy collections into the two independent
 * collections. Idempotent: the marker is written only after both collections
 * persist successfully, existing slots are never overwritten, and every legacy
 * key is preserved as a recovery backup.
 */
function migrateLegacyOnce(): void {
  const storage = safeStorage();
  if (!storage) return;
  try {
    if (storage.getItem(MIGRATION_KEY)) return;
  } catch {
    return;
  }

  const campaign = readCollection<GameDomainState>(CAMPAIGN_SAVES_KEY, (value) => normalizeForMode("mission", value));
  const story = readCollection<GameDomainState>(STORY_SAVES_KEY, (value) => normalizeForMode("story", value));
  const nextCampaign: SaveSlotsStore<GameDomainState> = { ...campaign, slots: [...campaign.slots] };
  const nextStory: SaveSlotsStore<GameDomainState> = { ...story, slots: [...story.slots] };

  try {
    const rawLegacy = storage.getItem(SLOTS_KEY);
    if (rawLegacy) {
      const parsed: unknown = JSON.parse(rawLegacy);
      if (isRecord(parsed) && Array.isArray(parsed.slots)) {
        let legacyActive: { id: SaveSlotId; mode: SaveSlotMode } | null = null;
        for (const entry of parsed.slots) {
          if (!isRecord(entry)) continue;
          const id = entry.id as SaveSlotId;
          const index = SAVE_SLOT_IDS.indexOf(id);
          if (index < 0 || !isRecord(entry.state)) continue;
          const mode: SaveSlotMode = entry.mode === "story" ? "story" : "mission";
          const target = mode === "story" ? nextStory : nextCampaign;
          if (target.slots[index].state) continue; // never overwrite a newer save
          target.slots[index] = {
            id,
            name: typeof entry.name === "string" && entry.name.trim() ? entry.name : defaultNameFor(mode, id),
            createdAt: typeof entry.createdAt === "string" ? entry.createdAt : null,
            lastPlayedAt: typeof entry.lastPlayedAt === "string" ? entry.lastPlayedAt : null,
            playtimeMs: typeof entry.playtimeMs === "number" && Number.isFinite(entry.playtimeMs) ? entry.playtimeMs : 0,
            state: normalizeForMode(mode, entry.state),
          };
          if (parsed.activeSlotId === id) legacyActive = { id, mode };
        }
        if (legacyActive) {
          if (legacyActive.mode === "story") nextStory.activeSlotId = legacyActive.id;
          else nextCampaign.activeSlotId = legacyActive.id;
        }
      }
    }
  } catch {
    /* Corrupt legacy collection: keep it untouched as a backup. */
  }

  const legacy = loadGameSave();
  if (legacy) {
    const storyStarted =
      legacy.state.storyMode.status !== "not-started" ||
      legacy.state.storyMode.completedQuestIds.length > 0 ||
      legacy.state.storyMode.endingId !== null;
    const missionStarted =
      legacy.state.missionCompletions.length > 0 ||
      Object.values(legacy.state.progression.missions).some(
        (mission) => mission.status === "in-progress" || mission.status === "completed",
      );
    // A single old save can own both domains. Project each independently rather
    // than assigning the whole payload to one mode and losing the other domain.
    const destinations: SaveSlotMode[] = storyStarted && missionStarted ? ["mission", "story"] : storyStarted ? ["story"] : ["mission"];
    for (const mode of destinations) {
      const target = mode === "story" ? nextStory : nextCampaign;
      if (target.slots[0].state) continue;
      target.slots[0] = {
        id: "slot-1",
        name: "Simpanan Lama — Slot 1",
        createdAt: legacy.savedAt,
        lastPlayedAt: legacy.savedAt,
        playtimeMs: 0,
        state: normalizeForMode(mode, legacy.state),
      };
    }
  }

  const campaignOk = writeCollection(CAMPAIGN_SAVES_KEY, nextCampaign);
  const storyOk = writeCollection(STORY_SAVES_KEY, nextStory);
  if (!campaignOk || !storyOk) return; // stay unmarked so the next load retries
  if (nextCampaign.activeSlotId) writeActivePointer("mission", nextCampaign.activeSlotId);
  if (nextStory.activeSlotId) writeActivePointer("story", nextStory.activeSlotId);
  try {
    storage.setItem(MIGRATION_KEY, "1");
  } catch {
    /* the marker is retried on the next load; writes above are idempotent */
  }
}

/** Loads the collection for one mode (exactly three canonical slots). */
export function loadModeSlots(mode: SaveSlotMode): SaveSlotsStore<GameDomainState> {
  migrateLegacyOnce();
  const collection = readCollection<GameDomainState>(savesKeyFor(mode), (value) => normalizeForMode(mode, value));
  return { ...collection, activeSlotId: readActivePointer(mode) ?? collection.activeSlotId };
}

export function listModeSlots(mode: SaveSlotMode): SaveSlot[] {
  return loadModeSlots(mode).slots;
}

export function getSlot(slots: SaveSlotsStore, id: SaveSlotId): SaveSlot | null {
  return slots.slots.find((slot) => slot.id === id) ?? null;
}

export function getModeActiveSlot(mode: SaveSlotMode): SaveSlot | null {
  const collection = loadModeSlots(mode);
  return collection.activeSlotId ? getSlot(collection, collection.activeSlotId) : null;
}

export function setModeActiveSlot(mode: SaveSlotMode, id: SaveSlotId | null): boolean {
  const collection = readCollection<GameDomainState>(savesKeyFor(mode), (value) => normalizeForMode(mode, value));
  const collectionOk = writeCollection(savesKeyFor(mode), { ...collection, activeSlotId: id });
  const pointerOk = writeActivePointer(mode, id);
  return collectionOk && pointerOk;
}

/** Creates (or resets) one slot of one mode and makes it active for that mode. */
export function createModeSlot(id: SaveSlotId, mode: SaveSlotMode, customName?: string): SaveSlot | null {
  const index = SAVE_SLOT_IDS.indexOf(id);
  if (index < 0) return null;
  const collection = readCollection<GameDomainState>(savesKeyFor(mode), (value) => normalizeForMode(mode, value));
  const now = new Date().toISOString();
  const fresh: SaveSlot = {
    id,
    name: customName?.trim() || defaultNameFor(mode, id),
    createdAt: now,
    lastPlayedAt: now,
    playtimeMs: 0,
    state: projectStateForMode(mode, createDefaultDomainState()),
  };
  const slots = collection.slots.map((slot, position) => (position === index ? fresh : slot));
  if (!writeCollection(savesKeyFor(mode), { ...collection, activeSlotId: id, slots })) return null;
  if (!writeActivePointer(mode, id)) return null;
  return fresh;
}

/** Autosave target: writes only the active slot of the given mode. */
export function writeModeState(
  mode: SaveSlotMode,
  id: SaveSlotId,
  state: GameDomainState,
  playtimeDeltaMs?: number,
): boolean {
  const index = SAVE_SLOT_IDS.indexOf(id);
  if (index < 0) return false;
  const collection = readCollection<GameDomainState>(savesKeyFor(mode), (value) => normalizeForMode(mode, value));
  const previous = collection.slots[index];
  if (!previous.state) return false; // never autosave into an empty/foreign slot
  const now = new Date();
  const elapsed =
    playtimeDeltaMs ??
    Math.max(0, now.getTime() - (previous.lastPlayedAt ? new Date(previous.lastPlayedAt).getTime() : now.getTime()));
  const slots = collection.slots.map((slot, position) =>
    position === index
      ? {
          ...slot,
          state: projectStateForMode(mode, state),
          lastPlayedAt: now.toISOString(),
          playtimeMs: slot.playtimeMs + elapsed,
        }
      : slot,
  );
  if (!writeCollection(savesKeyFor(mode), { ...collection, activeSlotId: id, slots })) return false;
  return writeActivePointer(mode, id);
}

export function deleteModeSlot(mode: SaveSlotMode, id: SaveSlotId): boolean {
  const index = SAVE_SLOT_IDS.indexOf(id);
  if (index < 0) return false;
  const collection = readCollection<GameDomainState>(savesKeyFor(mode), (value) => normalizeForMode(mode, value));
  const slots = collection.slots.map((slot, position) => (position === index ? emptySlot<GameDomainState>(id) : slot));
  const nextActive = (readActivePointer(mode) ?? collection.activeSlotId) === id ? null : (readActivePointer(mode) ?? collection.activeSlotId);
  if (!writeCollection(savesKeyFor(mode), { ...collection, activeSlotId: nextActive, slots })) return false;
  if (readActivePointer(mode) === id) writeActivePointer(mode, null);
  return true;
}

/** Saves the full runtime state into the active slot of the given mode only. */
export function persistGameState(mode: SaveSlotMode, state: GameDomainState): boolean {
  const active = getModeActiveSlot(mode);
  if (!active) return false;
  return writeModeState(mode, active.id, state);
}

/** Removes both independent collections and their active pointers (full reset). */
export function clearSlotData(): void {
  const storage = safeStorage();
  if (!storage) return;
  for (const key of [CAMPAIGN_SAVES_KEY, STORY_SAVES_KEY, CAMPAIGN_ACTIVE_SLOT_KEY, STORY_ACTIVE_SLOT_KEY]) {
    try {
      storage.removeItem(key);
    } catch {
      /* ignore */
    }
  }
}

/** Full erase: independent collections plus the legacy keys. */
export function clearAllSaveData(): void {
  clearSlotData();
  const storage = safeStorage();
  if (!storage) return;
  for (const key of ["ecoquest.save.v1", SLOTS_KEY, MIGRATION_KEY]) {
    try {
      storage.removeItem(key);
    } catch {
      /* ignore */
    }
  }
}
