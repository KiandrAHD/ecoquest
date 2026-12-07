import type { StoryQuestDefinition, StoryQuestDomainEvent } from "@/domain/story-mode/questTypes";
import type { StoryModeState, StoryQuestId, StoryQuestProgress } from "@/domain/story-mode/storyTypes";
import { evaluateStoryConditions } from "./storyConditionEvaluator";

/** Rebuilds derived quest id lists from the authoritative progress map. */
export function deriveQuestLists(
  progress: Record<StoryQuestId, StoryQuestProgress>,
): { activeQuestIds: StoryQuestId[]; completedQuestIds: StoryQuestId[] } {
  const activeQuestIds: StoryQuestId[] = [];
  const completedQuestIds: StoryQuestId[] = [];
  for (const [questId, entry] of Object.entries(progress)) {
    if (entry.status === "active") activeQuestIds.push(questId);
    if (entry.status === "completed") completedQuestIds.push(questId);
  }
  activeQuestIds.sort();
  completedQuestIds.sort();
  return { activeQuestIds, completedQuestIds };
}

function withProgress(
  state: StoryModeState,
  questId: StoryQuestId,
  progress: StoryQuestProgress,
): StoryModeState {
  const questProgress = { ...state.questProgress, [questId]: progress };
  const lists = deriveQuestLists(questProgress);
  return { ...state, questProgress, ...lists };
}

export function isQuestAvailable(
  state: StoryModeState,
  definition: StoryQuestDefinition,
): boolean {
  if (state.questProgress[definition.id]) return false;
  return evaluateStoryConditions(state, definition.prerequisites);
}

/**
 * Starts a quest when its definition exists and prerequisites hold.
 * Returns the original state unchanged when the quest is unknown, already
 * started, or prerequisites are unmet. This is the validation boundary:
 * UI events alone never start a quest.
 */
export function startQuest(
  state: StoryModeState,
  definition: StoryQuestDefinition | undefined,
): StoryModeState {
  if (!definition) return state;
  if (state.questProgress[definition.id]) return state;
  if (!evaluateStoryConditions(state, definition.prerequisites)) return state;
  return withProgress(state, definition.id, { status: "active", objectives: {} });
}

/** Marks a quest available (visible in journal) without activating objectives. */
export function offerQuest(
  state: StoryModeState,
  definition: StoryQuestDefinition | undefined,
): StoryModeState {
  if (!definition) return state;
  if (state.questProgress[definition.id]) return state;
  if (!evaluateStoryConditions(state, definition.prerequisites)) return state;
  return withProgress(state, definition.id, { status: "available", objectives: {} });
}

function objectiveCount(progress: StoryQuestProgress, objectiveId: string): number {
  return progress.objectives[objectiveId] ?? 0;
}

export function isQuestObjectivesComplete(
  definition: StoryQuestDefinition,
  progress: StoryQuestProgress,
): boolean {
  return definition.objectives.every(
    (objective) => objectiveCount(progress, objective.id) >= (objective.requiredCount ?? 1),
  );
}

export interface QuestEventResult {
  state: StoryModeState;
  /** Quest ids completed by this event, in definition order. */
  completedQuestIds: StoryQuestId[];
  /** True when the event key was already processed and nothing changed. */
  duplicate: boolean;
}

/**
 * Applies one verified domain event to all active quests. Idempotent:
 * duplicate event keys and events for already-complete objectives change
 * nothing. Completed quests collect their `onCompleteEffects` through the
 * effect executor by the caller, exactly once at the status transition.
 */
export function applyQuestEvent(
  state: StoryModeState,
  definitions: readonly StoryQuestDefinition[],
  event: StoryQuestDomainEvent,
): QuestEventResult {
  if (state.processedQuestEventKeys.includes(event.eventKey)) {
    return { state, completedQuestIds: [], duplicate: true };
  }

  // Ignore events that cannot advance a live objective. Persisting those keys
  // would make exploration before a quest starts permanently lose its trigger.
  const canAdvance = definitions.some((definition) => {
    const progress = state.questProgress[definition.id];
    return Boolean(
      progress?.status === "active" &&
        definition.objectives.some(
          (objective) =>
            objective.type === event.type &&
            objective.targetId === event.targetId &&
            objectiveCount(progress, objective.id) < (objective.requiredCount ?? 1),
        ),
    );
  });
  if (!canAdvance) return { state, completedQuestIds: [], duplicate: false };

  let next: StoryModeState = {
    ...state,
    processedQuestEventKeys: [...state.processedQuestEventKeys, event.eventKey],
  };
  const completedQuestIds: StoryQuestId[] = [];
  let changed = false;

  for (const definition of definitions) {
    const progress = next.questProgress[definition.id];
    if (!progress || progress.status !== "active") continue;

    const objectives = { ...progress.objectives };
    let touched = false;
    for (const objective of definition.objectives) {
      if (objective.type !== event.type || objective.targetId !== event.targetId) continue;
      const required = objective.requiredCount ?? 1;
      const current = objectiveCount(progress, objective.id);
      if (current >= required) continue;
      const add = Math.max(1, event.count ?? 1);
      objectives[objective.id] = Math.min(required, current + add);
      touched = true;
    }
    if (!touched) continue;
    changed = true;

    let updated: StoryQuestProgress = { status: progress.status, objectives };
    if (isQuestObjectivesComplete(definition, updated)) {
      updated = { ...updated, status: "completed" };
      completedQuestIds.push(definition.id);
    }
    next = withProgress(next, definition.id, updated);
  }

  if (!changed) {
    // Still record the processed key so a retried event stays a no-op.
    return { state: next, completedQuestIds, duplicate: false };
  }
  return { state: next, completedQuestIds, duplicate: false };
}

/** Current objective summary for the quest tracker. */
export function getCurrentObjective(
  definition: StoryQuestDefinition,
  progress: StoryQuestProgress | undefined,
): { objectiveId: string; description: string; current: number; required: number } | null {
  if (!progress) return null;
  for (const objective of definition.objectives) {
    const required = objective.requiredCount ?? 1;
    const current = progress.objectives[objective.id] ?? 0;
    if (current < required) {
      return { objectiveId: objective.id, description: objective.description, current, required };
    }
  }
  return null;
}
