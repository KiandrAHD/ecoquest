import type { StoryCondition, StoryEffect } from "./storyConditions";
import type { StoryEpisodeId, StoryQuestId, StoryRegionId } from "./storyTypes";

export type StoryQuestType = "main" | "side" | "discovery";
export type StoryQuestStatus = "locked" | "available" | "active" | "completed";
export type StoryQuestObjectiveType = "talk" | "interact" | "collect" | "discover" | "reach" | "choice";

export interface StoryQuestObjective {
  id: string;
  type: StoryQuestObjectiveType;
  /** Stable target id: character, object, collectible, location, or choice. */
  targetId: string;
  description: string;
  requiredCount?: number;
}

export interface StoryQuestDefinition {
  id: StoryQuestId;
  episodeId: StoryEpisodeId;
  regionId?: StoryRegionId;
  type: StoryQuestType;
  title: string;
  description: string;
  objectives: StoryQuestObjective[];
  prerequisites?: StoryCondition[];
  /** Effects applied exactly once when the quest completes. */
  onCompleteEffects?: StoryEffect[];
  repeatable?: boolean;
}

/**
 * Verified domain event accepted by the quest engine. UI/Phaser events are
 * requests; the store maps them into these events only after validation.
 * `eventKey` makes duplicate delivery idempotent.
 */
export interface StoryQuestDomainEvent {
  type: StoryQuestObjectiveType;
  targetId: string;
  eventKey: string;
  count?: number;
}
