import type { DialogueChoice, DialogueDefinition, DialogueNode } from "@/domain/story-mode/dialogueTypes";
import type { StoryModeState } from "@/domain/story-mode/storyTypes";
import { evaluateStoryConditions } from "./storyConditionEvaluator";

export function findDialogueNode(definition: DialogueDefinition, nodeId: string): DialogueNode | null {
  return definition.nodes.find((node) => node.id === nodeId) ?? null;
}

/**
 * Resolves the dialogue entry node. The authored `startNodeId` is preferred,
 * but any node marked `entry` whose conditions pass is used as a fallback so a
 * conversation can branch on story state without an empty first screen.
 */
export function resolveStartNode(
  definition: DialogueDefinition,
  state: StoryModeState,
): DialogueNode | null {
  const candidates: DialogueNode[] = [];
  const start = findDialogueNode(definition, definition.startNodeId);
  if (start) candidates.push(start);
  for (const node of definition.nodes) {
    if (node.entry && node !== start) candidates.push(node);
  }
  for (const node of candidates) {
    if (evaluateStoryConditions(state, node.conditions)) return node;
  }
  return null;
}

/** Choices whose conditions currently hold. */
export function getAvailableChoices(node: DialogueNode, state: StoryModeState): DialogueChoice[] {
  return (node.choices ?? []).filter(
    (choice) =>
      !state.choices.some((record) => record.choiceId === choice.effects?.find((effect) => effect.type === "record-choice")?.choiceId) &&
      evaluateStoryConditions(state, choice.conditions),
  );
}

/** Resolves the next node for a plain continue, validated against the definition. */
export function resolveNextNode(
  definition: DialogueDefinition,
  node: DialogueNode,
  state: StoryModeState,
): DialogueNode | null {
  if (node.choices && node.choices.length > 0) return null;
  if (!node.nextNodeId) return null;
  const next = findDialogueNode(definition, node.nextNodeId);
  if (!next) return null;
  if (!evaluateStoryConditions(state, next.conditions)) {
    // The direct target is gated. A sibling `entry` node whose conditions pass
    // is the authored alternative branch (e.g. "not ready" vs "ready"), so it
    // takes priority over skipping.
    for (const candidate of definition.nodes) {
      if (!candidate.entry || candidate === next) continue;
      if (evaluateStoryConditions(state, candidate.conditions)) return candidate;
    }
    // Otherwise skip past the failed node, but never beyond a terminal node;
    // this prevents a permanently locked dialogue.
    return resolveNextNode(definition, next, state);
  }
  return next;
}

export function resolveChoiceTarget(
  definition: DialogueDefinition,
  choice: DialogueChoice,
): DialogueNode | null {
  return findDialogueNode(definition, choice.nextNodeId);
}

/** True when the dialogue has been completed before (one-time dialogues). */
export function isDialogueCompleted(state: StoryModeState, dialogueId: string): boolean {
  return state.completedDialogueIds.includes(dialogueId);
}
