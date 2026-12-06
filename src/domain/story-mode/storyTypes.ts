/**
 * Story Mode identity and runtime state.
 *
 * These identifiers are a separate namespace from Mission Mode. Story Mode
 * must never use MissionId, DistrictId, or the existing mission `story`
 * state. All Story Mode progression lives in `storyMode`.
 */

export type StoryEpisodeId = string;
export type StoryRegionId = string;
export type StoryCharacterId = string;
export type StoryQuestId = string;
export type StoryCollectibleId = string;
export type StoryDialogueId = string;
export type StoryCutsceneId = string;
export type StoryChoiceId = string;
export type StoryEndingId = string;

export type StoryModeStatus = "not-started" | "in-progress" | "completed";

export type StoryFacing = "up" | "down" | "left" | "right";

export interface StoryCheckpoint {
  id: string;
  episodeId: StoryEpisodeId;
  regionId: StoryRegionId;
  playerPosition: {
    x: number;
    y: number;
    facing: StoryFacing;
  };
  savedAt: string;
}

/** Immutable record of one committed Story Mode dialogue choice. */
export interface StoryChoiceRecord {
  choiceId: StoryChoiceId;
  optionId: string;
  dialogueId: StoryDialogueId;
  recordedAt: string;
}

/** Per-quest runtime progress. Objective counts are keyed by objective id. */
export interface StoryQuestProgress {
  status: "available" | "active" | "completed";
  /** Completed count per objective id. Missing key means zero. */
  objectives: Record<string, number>;
}

export interface StoryModeState {
  status: StoryModeStatus;
  activeEpisodeId: StoryEpisodeId | null;
  activeRegionId: StoryRegionId | null;
  unlockedEpisodeIds: StoryEpisodeId[];
  completedEpisodeIds: StoryEpisodeId[];
  unlockedRegionIds: StoryRegionId[];
  discoveredLocationIds: string[];
  activeQuestIds: StoryQuestId[];
  completedQuestIds: StoryQuestId[];
  /** Authoritative per-quest progress. Id lists above are derived mirrors. */
  questProgress: Record<StoryQuestId, StoryQuestProgress>;
  collectedItemIds: StoryCollectibleId[];
  flags: string[];
  choices: StoryChoiceRecord[];
  relationships: Record<StoryCharacterId, number>;
  regionStates: Record<StoryRegionId, string>;
  /** Dialogue ids that have played to completion (one-time dialogues). */
  completedDialogueIds: StoryDialogueId[];
  /** Idempotency keys for verified quest domain events. */
  processedQuestEventKeys: string[];
  checkpoint: StoryCheckpoint | null;
  endingId: StoryEndingId | null;
  endingCompletedAt: string | null;
  endingTrace: string[];
}

/** Fresh Story Mode state for a new adventure. Lists are empty by design. */
export function createEmptyStoryModeState(): StoryModeState {
  return {
    status: "not-started",
    activeEpisodeId: null,
    activeRegionId: null,
    unlockedEpisodeIds: [],
    completedEpisodeIds: [],
    unlockedRegionIds: [],
    discoveredLocationIds: [],
    activeQuestIds: [],
    completedQuestIds: [],
    questProgress: {},
    collectedItemIds: [],
    flags: [],
    choices: [],
    relationships: {},
    regionStates: {},
    completedDialogueIds: [],
    processedQuestEventKeys: [],
    checkpoint: null,
    endingId: null,
    endingCompletedAt: null,
    endingTrace: [],
  };
}

export function hasStoryFlag(state: StoryModeState, flag: string): boolean {
  return state.flags.includes(flag);
}

export function getStoryQuestStatus(
  state: StoryModeState,
  questId: StoryQuestId,
): "locked" | "available" | "active" | "completed" {
  const progress = state.questProgress[questId];
  if (progress) return progress.status;
  return "locked";
}
