import type { StoryCondition } from "./storyConditions";
import type {
  StoryCharacterId,
  StoryCollectibleId,
  StoryCutsceneId,
  StoryEpisodeId,
  StoryRegionId,
} from "./storyTypes";

export type StoryCollectibleCategory = "document" | "relic" | "nature" | "memory";

export interface StoryCharacterDefinition {
  id: StoryCharacterId;
  name: string;
  role: string;
  /** Short journal biography. Names/content are provisional and centralized. */
  biography: string;
  regionId: StoryRegionId;
  accent: string;
  /** Portrait presentation metadata (frame colours + pose). Look is derived from id+accent. */
  portrait?: StoryPortraitDefinition;
}

/** Facial expressions supported by the portrait system. */
export type PortraitExpression =
  | "neutral"
  | "happy"
  | "sad"
  | "surprised"
  | "concerned"
  | "angry"
  | "thinking";

export const PORTRAIT_EXPRESSIONS: readonly PortraitExpression[] = [
  "neutral",
  "happy",
  "sad",
  "surprised",
  "concerned",
  "angry",
  "thinking",
] as const;

/** Per-character portrait frame/pose presentation. */
export interface StoryPortraitDefinition {
  /** CSS colour for the portrait backdrop. */
  background: string;
  /** CSS colour for the portrait ring/frame. */
  ring: string;
  /** Rendered pose (head-and-shoulders bust). */
  pose?: "bust" | "head";
}

export interface StoryCollectibleDefinition {
  id: StoryCollectibleId;
  name: string;
  description: string;
  category: StoryCollectibleCategory;
  regionId: StoryRegionId;
  journalEntry?: string;
  conditions?: StoryCondition[];
}

export interface StoryRegionDefinition {
  id: StoryRegionId;
  name: string;
  description: string;
  /** World-space size of the region map in logical pixels. */
  width: number;
  height: number;
  /** Tile size used by the top-down map. */
  tileSize: number;
  accent: string;
}

export interface StoryEpisodeDefinition {
  id: StoryEpisodeId;
  title: string;
  description: string;
  regionIds: StoryRegionId[];
  /** Conditions that must hold before this episode unlocks. */
  prerequisites?: StoryCondition[];
}

/** Static placement of one interactable in a region map. */
export interface StoryInteractableDefinition {
  /** Stable interactable id used by content, quests, and journal. */
  id: string;
  kind: "npc" | "object" | "inspect" | "collect";
  /** World position (logical pixels). */
  x: number;
  y: number;
  label: string;
  prompt: string;
  characterId?: StoryCharacterId;
  collectibleId?: StoryCollectibleId;
  dialogueId?: string;
  conditions?: StoryCondition[];
  /** One-time interactables disappear from prompting after use. */
  oneTime?: boolean;
}

export interface StoryCutsceneStep {
  type: "dialogue" | "camera" | "move-actor" | "wait" | "fade" | "story-event";
  dialogueId?: string;
  durationMs?: number;
  targetId?: string;
  /** Effects are applied exactly once, including when the cutscene is skipped. */
  effects?: import("./storyConditions").StoryEffect[];
}

export interface StoryCutsceneDefinition {
  id: StoryCutsceneId;
  title: string;
  steps: StoryCutsceneStep[];
  skippable: boolean;
}
