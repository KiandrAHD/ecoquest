import type { DiscoveryEntry, InteractableType, MissionId } from "@/types";

/**
 * Local exploration progress (discovery log).
 *
 * Deliberately separate from settings (`ecoquest.settings.v1`) so resetting
 * preferences never erases the player's journal. Persistence is best-effort:
 * every failure is reported as `false` and never throws, because the game must
 * keep running even when storage is disabled (private mode, quota, etc.).
 */
export const PROGRESS_STORAGE_KEY = "ecoquest.progress.v1";
export const PROGRESS_SCHEMA_VERSION = 1;

export interface StoredProgress {
  version: number;
  visitedObjects: Record<string, string>;
  discoveries: DiscoveryEntry[];
  updatedAt: string | null;
}

export interface ProgressSnapshot {
  visitedObjects: Record<string, string>;
  discoveries: DiscoveryEntry[];
  updatedAt: string | null;
}

const EMPTY_PROGRESS: ProgressSnapshot = {
  visitedObjects: {},
  discoveries: [],
  updatedAt: null,
};

const INTERACTABLE_TYPES: readonly InteractableType[] = ["npc", "clue", "knowledge", "community", "eco"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeVisited(raw: unknown): Record<string, string> {
  if (!isRecord(raw)) return {};
  const result: Record<string, string> = {};
  for (const [id, at] of Object.entries(raw)) {
    if (typeof at === "string") result[id] = at;
  }
  return result;
}

function normalizeDiscoveries(raw: unknown): DiscoveryEntry[] {
  if (!Array.isArray(raw)) return [];
  const result: DiscoveryEntry[] = [];
  const seen = new Set<string>();
  for (const entry of raw) {
    if (!isRecord(entry) || typeof entry.id !== "string" || seen.has(entry.id)) continue;
    const type = typeof entry.type === "string" && (INTERACTABLE_TYPES as readonly string[]).includes(entry.type)
      ? (entry.type as InteractableType)
      : "clue";
    seen.add(entry.id);
    result.push({
      id: entry.id,
      label: typeof entry.label === "string" ? entry.label : entry.id,
      type,
      missionId: (typeof entry.missionId === "string" ? entry.missionId : null) as MissionId | null,
      at: typeof entry.at === "string" ? entry.at : new Date().toISOString(),
    });
  }
  return result;
}

function safeStorage(): Storage | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadProgress(): ProgressSnapshot {
  const storage = safeStorage();
  if (!storage) return { ...EMPTY_PROGRESS };
  try {
    const raw = storage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return { ...EMPTY_PROGRESS };
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return { ...EMPTY_PROGRESS };
    return {
      visitedObjects: normalizeVisited(parsed.visitedObjects),
      discoveries: normalizeDiscoveries(parsed.discoveries),
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : null,
    };
  } catch {
    return { ...EMPTY_PROGRESS };
  }
}

/** Persists progress. Returns whether the write succeeded. */
export function saveProgress(snapshot: ProgressSnapshot): boolean {
  const storage = safeStorage();
  if (!storage) return false;
  try {
    const payload: StoredProgress = {
      version: PROGRESS_SCHEMA_VERSION,
      visitedObjects: snapshot.visitedObjects,
      discoveries: snapshot.discoveries,
      updatedAt: snapshot.updatedAt ?? new Date().toISOString(),
    };
    storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function clearProgress(): void {
  const storage = safeStorage();
  if (!storage) return;
  try {
    storage.removeItem(PROGRESS_STORAGE_KEY);
  } catch {
    /* ignore storage failures */
  }
}

export { EMPTY_PROGRESS };
