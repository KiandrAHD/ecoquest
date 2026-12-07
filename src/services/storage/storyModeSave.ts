import {
  createEmptyStoryModeState,
  type StoryChoiceRecord,
  type StoryCheckpoint,
  type StoryModeState,
  type StoryQuestProgress,
} from "@/domain/story-mode/storyTypes";
import { getStoryRegionMap } from "@/data/story-mode/regionMaps";
import { getStoryEpisode } from "@/data/story-mode/regionDefinitions";
import { deriveRegionStatesFromChoices, deriveRegionStatesFromFlags } from "@/engine/story-mode/worldEffectMapping";

/**
 * Story Mode save normalization.
 *
 * This module is deliberately independent of Mission Mode normalization: it
 * receives only the `storyMode` slice and never reads or writes mission fields.
 * Legacy saves have no `storyMode` slice at all, so a missing value resolves to
 * a valid empty Story Mode state while every mission field is preserved by the
 * caller.
 */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function pickStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of value) {
    if (typeof item === "string" && item.length > 0 && !seen.has(item)) {
      seen.add(item);
      result.push(item);
    }
  }
  return result;
}

function pickRecord(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {};
}

function normalizeStatus(value: unknown): StoryModeState["status"] {
  return value === "in-progress" || value === "completed" ? value : "not-started";
}

function normalizeQuestProgress(raw: unknown): Record<string, StoryQuestProgress> {
  if (!isRecord(raw)) return {};
  const result: Record<string, StoryQuestProgress> = {};
  for (const [questId, entry] of Object.entries(raw)) {
    if (!isRecord(entry)) continue;
    const status = entry.status;
    if (status !== "available" && status !== "active" && status !== "completed") continue;
    const objectives: Record<string, number> = {};
    const rawObjectives = pickRecord(entry.objectives);
    for (const [objectiveId, count] of Object.entries(rawObjectives)) {
      if (typeof count === "number" && Number.isFinite(count) && count >= 0) {
        objectives[objectiveId] = Math.floor(count);
      }
    }
    result[questId] = { status, objectives };
  }
  return result;
}

function normalizeChoices(raw: unknown): StoryChoiceRecord[] {
  if (!Array.isArray(raw)) return [];
  const result: StoryChoiceRecord[] = [];
  const seen = new Set<string>();
  for (const entry of raw) {
    if (!isRecord(entry)) continue;
    if (typeof entry.choiceId !== "string" || typeof entry.optionId !== "string") continue;
    const key = entry.choiceId;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({
      choiceId: entry.choiceId,
      optionId: entry.optionId,
      dialogueId: typeof entry.dialogueId === "string" ? entry.dialogueId : "",
      recordedAt: typeof entry.recordedAt === "string" ? entry.recordedAt : "",
    });
  }
  return result;
}

function normalizeRelationships(raw: unknown): Record<string, number> {
  const result: Record<string, number> = {};
  for (const [characterId, value] of Object.entries(pickRecord(raw))) {
    if (typeof value === "number" && Number.isFinite(value)) result[characterId] = value;
  }
  return result;
}

function normalizeRegionStates(raw: unknown): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [regionId, value] of Object.entries(pickRecord(raw))) {
    if (typeof value === "string" && value.length > 0) result[regionId] = value;
  }
  return result;
}

function normalizeCheckpoint(raw: unknown): StoryCheckpoint | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.regionId !== "string" || typeof raw.episodeId !== "string") return null;
  const map = getStoryRegionMap(raw.regionId);
  const episode = getStoryEpisode(raw.episodeId);
  if (!map || !episode || !episode.regionIds.includes(raw.regionId)) return null;
  const position = pickRecord(raw.playerPosition);
  const x = position.x;
  const y = position.y;
  const facing = position.facing;
  if (typeof x !== "number" || !Number.isFinite(x)) return null;
  if (typeof y !== "number" || !Number.isFinite(y)) return null;
  if (x < 0 || y < 0 || x > map.cols * map.tileSize || y > map.rows * map.tileSize) return null;
  if (facing !== "up" && facing !== "down" && facing !== "left" && facing !== "right") return null;
  return {
    id: typeof raw.id === "string" ? raw.id : `${raw.regionId}-checkpoint`,
    episodeId: raw.episodeId,
    regionId: raw.regionId,
    playerPosition: { x, y, facing },
    savedAt: typeof raw.savedAt === "string" ? raw.savedAt : "",
  };
}

/**
 * Coerces arbitrary parsed data into a complete Story Mode state. Unknown or
 * malformed fields degrade to safe defaults; valid progress is preserved.
 */
export function normalizeStoryModeState(raw: unknown): StoryModeState {
  if (!isRecord(raw)) return createEmptyStoryModeState();
  const questProgress = normalizeQuestProgress(raw.questProgress);
  const completedQuestIds = new Set(pickStringArray(raw.completedQuestIds));
  const activeQuestIds = new Set(pickStringArray(raw.activeQuestIds));
  // Reconcile the derived id lists with authoritative quest progress.
  for (const [questId, entry] of Object.entries(questProgress)) {
    if (entry.status === "completed") completedQuestIds.add(questId);
    if (entry.status === "active") activeQuestIds.add(questId);
  }
  const endingId = typeof raw.endingId === "string" && raw.endingId.length > 0 ? raw.endingId : null;
  const status = normalizeStatus(raw.status);
  return {
    status: endingId ? "completed" : status,
    activeEpisodeId: typeof raw.activeEpisodeId === "string" ? raw.activeEpisodeId : null,
    activeRegionId: typeof raw.activeRegionId === "string" ? raw.activeRegionId : null,
    unlockedEpisodeIds: pickStringArray(raw.unlockedEpisodeIds),
    completedEpisodeIds: pickStringArray(raw.completedEpisodeIds),
    unlockedRegionIds: pickStringArray(raw.unlockedRegionIds),
    discoveredLocationIds: pickStringArray(raw.discoveredLocationIds),
    activeQuestIds: [...activeQuestIds],
    completedQuestIds: [...completedQuestIds],
    questProgress,
    collectedItemIds: pickStringArray(raw.collectedItemIds),
    flags: pickStringArray(raw.flags),
    choices: normalizeChoices(raw.choices),
    relationships: normalizeRelationships(raw.relationships),
    regionStates: deriveRegionStatesFromChoices(
      normalizeChoices(raw.choices),
      deriveRegionStatesFromFlags(pickStringArray(raw.flags), normalizeRegionStates(raw.regionStates)),
    ),
    completedDialogueIds: pickStringArray(raw.completedDialogueIds),
    processedQuestEventKeys: pickStringArray(raw.processedQuestEventKeys),
    checkpoint: normalizeCheckpoint(raw.checkpoint),
    endingId,
    endingCompletedAt: typeof raw.endingCompletedAt === "string" ? raw.endingCompletedAt : null,
    endingTrace: pickStringArray(raw.endingTrace),
  };
}

/** True when Story Mode has any persisted progress worth continuing. */
export function hasStoryModeProgress(state: StoryModeState): boolean {
  return state.status !== "not-started" || state.endingId !== null || state.completedQuestIds.length > 0;
}
