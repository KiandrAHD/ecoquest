import type { StoryEffect, StoryCondition } from "./storyConditions";
import type { StoryCharacterId, StoryDialogueId } from "./storyTypes";

export interface DialogueChoice {
  id: string;
  label: string;
  nextNodeId: string;
  conditions?: StoryCondition[];
  effects?: StoryEffect[];
}

export interface DialogueNode {
  id: string;
  speakerId?: StoryCharacterId;
  text: string;
  nextNodeId?: string;
  choices?: DialogueChoice[];
  conditions?: StoryCondition[];
  effects?: StoryEffect[];
  /** Alternate entry point used when the primary start node's conditions fail. */
  entry?: boolean;
}

export interface DialogueDefinition {
  id: StoryDialogueId;
  startNodeId: string;
  repeatable: boolean;
  nodes: DialogueNode[];
}
