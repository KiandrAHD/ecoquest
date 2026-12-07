import type { StoryQuestDefinition } from "@/domain/story-mode/questTypes";
import type { StoryEffect } from "@/domain/story-mode/storyConditions";
import type { StoryModeState } from "@/domain/story-mode/storyTypes";
import { STORY_EFFECT_TYPES } from "@/domain/story-mode/storyConditions";
import { deriveQuestLists } from "./questEngine";
import { evaluateStoryConditions } from "./storyConditionEvaluator";
import { deriveRegionStatesFromChoices, deriveRegionStatesFromFlags } from "./worldEffectMapping";

export interface StoryEffectContext {
  questDefinitions: ReadonlyMap<string, StoryQuestDefinition>;
  collectibleIds: ReadonlySet<string>;
  /** ISO timestamp used for choice records. Injectable for deterministic tests. */
  now: string;
  /** Origin dialogue/cutscene id stamped onto choice records. */
  dialogueId?: string;
}

export interface StoryEffectResult {
  state: StoryModeState;
  /** Human-readable trace of effects that actually changed state. */
  appliedTrace: string[];
}

function withQuestProgress(
  state: StoryModeState,
  questId: string,
  progress: StoryModeState["questProgress"][string],
): StoryModeState {
  const questProgress = { ...state.questProgress, [questId]: progress };
  return { ...state, questProgress, ...deriveQuestLists(questProgress) };
}

function completeQuest(
  state: StoryModeState,
  questId: string,
  context: StoryEffectContext,
  trace: string[],
  queue: StoryEffect[],
): StoryModeState {
  const definition = context.questDefinitions.get(questId);
  const existing = state.questProgress[questId];
  if (existing?.status === "completed") return state;
  if (!definition) {
    trace.push(`rejected-unknown-quest:${questId}`);
    return state;
  }

  const objectives: Record<string, number> = { ...(existing?.objectives ?? {}) };
  for (const objective of definition.objectives) {
    objectives[objective.id] = objective.requiredCount ?? 1;
  }
  const next = withQuestProgress(state, questId, { status: "completed", objectives });
  // Completion effects fire exactly once, at the transition into completed.
  if (definition.onCompleteEffects) queue.push(...definition.onCompleteEffects);
  trace.push(`complete-quest:${questId}`);
  return next;
}

/**
 * Deterministic effect pipeline. Effects are applied in authored order;
 * completion side-effects are queued and applied once. Every effect is
 * idempotent, so re-delivering the same effect list never double-applies.
 * Unknown effect types are rejected (traced as rejected, state unchanged).
 */
export function applyStoryEffects(
  initial: StoryModeState,
  effects: readonly StoryEffect[],
  context: StoryEffectContext,
): StoryEffectResult {
  let state = initial;
  const trace: string[] = [];
  const queue: StoryEffect[] = [...effects];

  while (queue.length > 0) {
    const effect = queue.shift() as StoryEffect;
    if (!(STORY_EFFECT_TYPES as readonly string[]).includes(effect.type)) {
      trace.push(`rejected-unknown-effect:${String((effect as { type?: unknown }).type)}`);
      continue;
    }

    switch (effect.type) {
      case "set-flag": {
        if (!state.flags.includes(effect.flag)) {
          state = { ...state, flags: [...state.flags, effect.flag] };
          trace.push(`set-flag:${effect.flag}`);
        }
        break;
      }
      case "remove-flag": {
        if (state.flags.includes(effect.flag)) {
          state = { ...state, flags: state.flags.filter((flag) => flag !== effect.flag) };
          trace.push(`remove-flag:${effect.flag}`);
        }
        break;
      }
      case "start-quest": {
        const definition = context.questDefinitions.get(effect.questId);
        if (!definition) {
          trace.push(`rejected-unknown-quest:${effect.questId}`);
          break;
        }
        if (state.questProgress[effect.questId]) break;
        if (!evaluateStoryConditions(state, definition.prerequisites)) {
          trace.push(`rejected-prerequisites:${effect.questId}`);
          break;
        }
        state = withQuestProgress(state, effect.questId, { status: "active", objectives: {} });
        trace.push(`start-quest:${effect.questId}`);
        break;
      }
      case "complete-quest": {
        state = completeQuest(state, effect.questId, context, trace, queue);
        break;
      }
      case "unlock-region": {
        if (!state.unlockedRegionIds.includes(effect.regionId)) {
          state = { ...state, unlockedRegionIds: [...state.unlockedRegionIds, effect.regionId] };
          trace.push(`unlock-region:${effect.regionId}`);
        }
        break;
      }
      case "add-collectible": {
        if (!context.collectibleIds.has(effect.itemId)) {
          trace.push(`rejected-unknown-collectible:${effect.itemId}`);
          break;
        }
        if (!state.collectedItemIds.includes(effect.itemId)) {
          state = { ...state, collectedItemIds: [...state.collectedItemIds, effect.itemId] };
          trace.push(`add-collectible:${effect.itemId}`);
        }
        break;
      }
      case "change-relationship": {
        const current = state.relationships[effect.characterId] ?? 0;
        const next = current + effect.delta;
        state = {
          ...state,
          relationships: { ...state.relationships, [effect.characterId]: next },
        };
        trace.push(`change-relationship:${effect.characterId}:${effect.delta > 0 ? "+" : ""}${effect.delta}`);
        break;
      }
      case "record-choice": {
        const committed = state.choices.find((record) => record.choiceId === effect.choiceId);
        if (committed) {
          if (committed.optionId !== effect.optionId) {
            trace.push(`rejected-choice-already-committed:${effect.choiceId}=${committed.optionId}`);
          }
          break;
        }
        state = {
          ...state,
          choices: [
            ...state.choices,
            {
              choiceId: effect.choiceId,
              optionId: effect.optionId,
              dialogueId: context.dialogueId ?? "",
              recordedAt: context.now,
            },
          ],
        };
        trace.push(`record-choice:${effect.choiceId}=${effect.optionId}`);
        break;
      }
      case "update-region-state": {
        if (state.regionStates[effect.regionId] !== effect.state) {
          state = {
            ...state,
            regionStates: { ...state.regionStates, [effect.regionId]: effect.state },
          };
          trace.push(`update-region-state:${effect.regionId}=${effect.state}`);
        }
        break;
      }
    }
  }

  // Derive persistent world variants from the canonical committed records
  // (choices first-class, flags as legacy fallback). Idempotent: the same
  // transaction produces the same regionStates map.
  const regionStates = deriveRegionStatesFromChoices(
    state.choices,
    deriveRegionStatesFromFlags(state.flags, state.regionStates),
  );
  state = { ...state, regionStates };
  return { state, appliedTrace: trace };
}
