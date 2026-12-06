import type { StoryEndingRule } from "@/domain/story-mode/endingTypes";
import type { StoryModeState } from "@/domain/story-mode/storyTypes";

function matchesRule(state: StoryModeState, rule: StoryEndingRule): { matches: boolean; reasons: string[] } {
  const reasons: string[] = [];
  for (const flag of rule.requiredFlags ?? []) {
    if (!state.flags.includes(flag)) reasons.push(`missing flag ${flag}`);
  }
  for (const flag of rule.forbiddenFlags ?? []) {
    if (state.flags.includes(flag)) reasons.push(`forbidden flag ${flag}`);
  }
  for (const questId of rule.requiredQuestIds ?? []) {
    if (!state.completedQuestIds.includes(questId)) reasons.push(`missing quest ${questId}`);
  }
  for (const choice of rule.requiredChoiceOptions ?? []) {
    if (!state.choices.some((record) => record.choiceId === choice.choiceId && record.optionId === choice.optionId)) {
      reasons.push(`missing choice ${choice.choiceId}=${choice.optionId}`);
    }
  }
  if ((rule.minCompletedQuests ?? 0) > state.completedQuestIds.length) reasons.push(`completed quests below ${rule.minCompletedQuests}`);
  if ((rule.minCollectedItems ?? 0) > state.collectedItemIds.length) reasons.push(`collected items below ${rule.minCollectedItems}`);
  const relationshipTotal = Object.values(state.relationships).reduce((sum, value) => sum + value, 0);
  if ((rule.minTotalRelationship ?? Number.NEGATIVE_INFINITY) > relationshipTotal) reasons.push(`relationship total below ${rule.minTotalRelationship}`);
  return { matches: reasons.length === 0, reasons };
}

/** Pure ending evaluation. Highest priority wins; lexical rule id breaks ties. */
export function evaluateStoryEnding(
  state: StoryModeState,
  rules: readonly StoryEndingRule[],
): { endingId: string; matchedRuleId: string; trace: string[] } {
  const ordered = [...rules].filter((rule) => !rule.isFallback).sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id));
  const trace: string[] = [];
  for (const rule of ordered) {
    const result = matchesRule(state, rule);
    trace.push(`${rule.id}: ${result.matches ? "matched" : result.reasons.join(", ")}`);
    if (result.matches) return { endingId: rule.endingId, matchedRuleId: rule.id, trace };
  }
  const fallback = [...rules].filter((rule) => rule.isFallback).sort((a, b) => a.id.localeCompare(b.id))[0];
  if (fallback) {
    trace.push(`${fallback.id}: fallback`);
    return { endingId: fallback.endingId, matchedRuleId: fallback.id, trace };
  }
  trace.push("implicit-fallback: no authored fallback");
  return { endingId: "ending-a-fragile-balance", matchedRuleId: "implicit-fallback", trace };
}
