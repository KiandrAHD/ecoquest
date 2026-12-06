import type { StoryCondition } from "@/domain/story-mode/storyConditions";
import { getStoryQuestStatus, hasStoryFlag, type StoryModeState } from "@/domain/story-mode/storyTypes";

/** Pure, deterministic condition evaluation. All conditions must hold. */
export function evaluateStoryCondition(state: StoryModeState, condition: StoryCondition): boolean {
  switch (condition.type) {
    case "flag-is-set":
      return hasStoryFlag(state, condition.flag);
    case "flag-is-not-set":
      return !hasStoryFlag(state, condition.flag);
    case "quest-status-is":
      return getStoryQuestStatus(state, condition.questId) === condition.status;
    case "item-is-collected":
      return state.collectedItemIds.includes(condition.itemId);
    case "region-is-unlocked":
      return state.unlockedRegionIds.includes(condition.regionId);
    case "choice-was-selected":
      return state.choices.some(
        (record) => record.choiceId === condition.choiceId && record.optionId === condition.optionId,
      );
    case "relationship-at-least":
      return (state.relationships[condition.characterId] ?? 0) >= condition.value;
    default:
      return false;
  }
}

export function evaluateStoryConditions(
  state: StoryModeState,
  conditions: StoryCondition[] | undefined,
): boolean {
  if (!conditions || conditions.length === 0) return true;
  return conditions.every((condition) => evaluateStoryCondition(state, condition));
}
