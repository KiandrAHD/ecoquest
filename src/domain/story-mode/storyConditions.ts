import type {
  StoryCharacterId,
  StoryChoiceId,
  StoryCollectibleId,
  StoryQuestId,
  StoryRegionId,
} from "./storyTypes";

/**
 * Explicit, typed condition/effect vocabulary for Story Mode content.
 * Content data must use these discriminated unions only; arbitrary executable
 * expressions are never evaluated.
 */
export type StoryCondition =
  | { type: "flag-is-set"; flag: string }
  | { type: "flag-is-not-set"; flag: string }
  | { type: "quest-status-is"; questId: StoryQuestId; status: "locked" | "available" | "active" | "completed" }
  | { type: "item-is-collected"; itemId: StoryCollectibleId }
  | { type: "region-is-unlocked"; regionId: StoryRegionId }
  | { type: "choice-was-selected"; choiceId: StoryChoiceId; optionId: string }
  | { type: "relationship-at-least"; characterId: StoryCharacterId; value: number };

export type StoryEffect =
  | { type: "set-flag"; flag: string }
  | { type: "remove-flag"; flag: string }
  | { type: "start-quest"; questId: StoryQuestId }
  | { type: "complete-quest"; questId: StoryQuestId }
  | { type: "unlock-region"; regionId: StoryRegionId }
  | { type: "add-collectible"; itemId: StoryCollectibleId }
  | { type: "change-relationship"; characterId: StoryCharacterId; delta: number }
  | { type: "record-choice"; choiceId: StoryChoiceId; optionId: string }
  | { type: "update-region-state"; regionId: StoryRegionId; state: string };

export const STORY_CONDITION_TYPES = [
  "flag-is-set",
  "flag-is-not-set",
  "quest-status-is",
  "item-is-collected",
  "region-is-unlocked",
  "choice-was-selected",
  "relationship-at-least",
] as const;

export const STORY_EFFECT_TYPES = [
  "set-flag",
  "remove-flag",
  "start-quest",
  "complete-quest",
  "unlock-region",
  "add-collectible",
  "change-relationship",
  "record-choice",
  "update-region-state",
] as const;
