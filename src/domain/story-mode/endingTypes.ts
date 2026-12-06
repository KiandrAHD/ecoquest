import type { StoryChoiceId, StoryEndingId, StoryQuestId } from "./storyTypes";

export interface StoryEndingDefinition {
  id: StoryEndingId;
  title: string;
  titleId?: string;
  summary: string;
  accent: string;
}

/**
 * Deterministic ending rule. Evaluation order: highest priority first, then
 * stable lexical rule id. A rule with `isFallback` always matches last.
 */
export interface StoryEndingRule {
  id: string;
  endingId: StoryEndingId;
  priority: number;
  requiredFlags?: string[];
  forbiddenFlags?: string[];
  requiredQuestIds?: StoryQuestId[];
  requiredChoiceOptions?: Array<{ choiceId: StoryChoiceId; optionId: string }>;
  minCompletedQuests?: number;
  minCollectedItems?: number;
  minTotalRelationship?: number;
  isFallback?: boolean;
}

export interface StoryEndingEvaluation {
  endingId: StoryEndingId;
  matchedRuleId: string;
  trace: string[];
}
