import type { StoryEffect } from "@/domain/story-mode/storyConditions";
import type { StoryQuestDomainEvent } from "@/domain/story-mode/questTypes";
import type { DialogueChoice, DialogueNode } from "@/domain/story-mode/dialogueTypes";
import type {
  StoryFacing,
  StoryModeState,
  StoryRegionId,
} from "@/domain/story-mode/storyTypes";
import { applyStoryEffects, type StoryEffectContext } from "@/engine/story-mode/storyEffectExecutor";
import { applyQuestEvent } from "@/engine/story-mode/questEngine";
import { evaluateStoryEnding } from "@/engine/story-mode/storyEndingEvaluator";
import { useGameStore } from "@/stores/gameStore";
import {
  STORY_COLLECTIBLE_MAP,
  getStoryCollectible,
} from "@/data/story-mode/collectibleDefinitions";
import { STORY_QUEST_MAP, getStoryQuest } from "@/data/story-mode/questDefinitions";
import { STORY_QUESTS } from "@/data/story-mode/questDefinitions";
import { STORY_ENDING_RULES } from "@/data/story-mode/endingDefinitions";
import { getStoryDialogue } from "@/data/story-mode/dialogueDefinitions";
import { STORY_EPISODES } from "@/data/story-mode/regionDefinitions";
import { evaluateStoryConditions } from "@/engine/story-mode/storyConditionEvaluator";

function effectContext(dialogueId?: string, now = new Date().toISOString()): StoryEffectContext {
  return {
    questDefinitions: STORY_QUEST_MAP,
    collectibleIds: new Set(STORY_COLLECTIBLE_MAP.keys()),
    now,
    dialogueId,
  };
}

/** Marks an episode completed (and unlocks the next) once its main quest is done. */
function settleEpisodes(state: StoryModeState): StoryModeState {
  let next = state;
  for (const episode of STORY_EPISODES) {
    if (next.completedEpisodeIds.includes(episode.id)) continue;
    const mainQuests = STORY_QUESTS.filter(
      (quest) => quest.episodeId === episode.id && quest.type === "main",
    );
    if (mainQuests.length === 0) continue;
    const allDone = mainQuests.every(
      (quest) => next.questProgress[quest.id]?.status === "completed",
    );
    if (!allDone) continue;
    next = {
      ...next,
      completedEpisodeIds: [...next.completedEpisodeIds, episode.id],
      activeEpisodeId: next.activeEpisodeId === episode.id ? null : next.activeEpisodeId,
    };
    // Unlock the following episode (and its region) if prerequisites pass.
    const index = STORY_EPISODES.findIndex((item) => item.id === episode.id);
    const following = STORY_EPISODES[index + 1];
    if (following && !next.unlockedEpisodeIds.includes(following.id)) {
      if (evaluateStoryConditions(next, following.prerequisites)) {
        next = { ...next, unlockedEpisodeIds: [...next.unlockedEpisodeIds, following.id] };
      }
    }
  }
  return next;
}

/**
 * Single transaction entry point: applies effects then quest events on top of
 * the current Story Mode state and commits the result. The updater is pure, so
 * duplicate delivery of the same effects/events is idempotent.
 */
export function commitStoryTransaction(
  mutate: (state: StoryModeState) => StoryModeState,
): void {
  useGameStore.getState().commitStoryMode((state) => settleEpisodes(mutate(state)));
}

export interface StoryEventInput {
  effects?: StoryEffect[];
  questEvents?: StoryQuestDomainEvent[];
  dialogueId?: string;
}

/** Applies effects and quest events in authored order within one transaction. */
export function applyStoryEvent(input: StoryEventInput): void {
  if ((!input.effects || input.effects.length === 0) && (!input.questEvents || input.questEvents.length === 0)) {
    return;
  }
  commitStoryTransaction((state) => {
    let next = state;
    if (input.effects && input.effects.length > 0) {
      next = applyStoryEffects(next, input.effects, effectContext(input.dialogueId)).state;
    }
    for (const event of input.questEvents ?? []) {
      const result = applyQuestEvent(next, STORY_QUESTS, event);
      next = result.state;
      for (const questId of result.completedQuestIds) {
        const definition = getStoryQuest(questId);
        if (definition?.onCompleteEffects) {
          next = applyStoryEffects(next, definition.onCompleteEffects, effectContext(input.dialogueId)).state;
        }
      }
    }
    return next;
  });
}

// --- verified domain events from gameplay ---------------------------------

/**
 * Records a verified interaction with a world object. Talk events key on the
 * character id and interact events on the object id, so repeat interactions stay
 * idempotent without depending on the dialogue id.
 */
export function recordInteraction(input: {
  dialogueId?: string;
  characterId?: string;
  objectId: string;
}): void {
  const questEvents: StoryQuestDomainEvent[] = [];
  if (input.characterId) {
    questEvents.push({ type: "talk", targetId: input.characterId, eventKey: `talk:${input.characterId}` });
  }
  questEvents.push({ type: "interact", targetId: input.objectId, eventKey: `interact:${input.objectId}` });
  applyStoryEvent({ questEvents, dialogueId: input.dialogueId });
}

export function recordDialogueEvent(dialogueId: string, characterId?: string, dialogueObjectId?: string): void {
  recordInteraction({ dialogueId, characterId, objectId: dialogueObjectId ?? dialogueId });
}

export function recordChoiceEvent(choiceId: string, optionId: string): void {
  applyStoryEvent({
    questEvents: [{ type: "choice", targetId: choiceId, eventKey: `choice:${choiceId}:${optionId}` }],
  });
}

/** Applies a dialogue node's entry effects exactly once (idempotent effects). */
export function enterDialogueNode(dialogueId: string, node: DialogueNode): void {
  if (!node.effects || node.effects.length === 0) return;
  applyStoryEvent({ effects: node.effects, dialogueId });
}

/**
 * Commits a dialogue choice: applies its effects and derives a `choice` quest
 * event from any `record-choice` effect so quest objectives keyed on the choice
 * id advance without duplicating authored data.
 */
export function chooseDialogueOption(dialogueId: string, choice: DialogueChoice): void {
  const effects = choice.effects ?? [];
  const committedChoice = effects.find((effect) => effect.type === "record-choice");
  if (
    committedChoice &&
    useGameStore.getState().storyMode.choices.some((record) => record.choiceId === committedChoice.choiceId)
  ) {
    return;
  }
  const questEvents: StoryQuestDomainEvent[] = [];
  for (const effect of effects) {
    if (effect.type === "record-choice") {
      questEvents.push({
        type: "choice",
        targetId: effect.choiceId,
        eventKey: `choice:${effect.choiceId}:${effect.optionId}`,
      });
    }
  }
  applyStoryEvent({ effects, questEvents, dialogueId });
}

/** Marks a one-time dialogue as watched so it does not replay. */
export function completeStoryDialogue(dialogueId: string): void {
  const definition = getStoryDialogue(dialogueId);
  if (definition?.repeatable) return;
  markDialogueCompleted(dialogueId);
}

/**
 * Collection outcomes are distinct so the UI can tell a real pickup from a
 * repeat: `invalid` = unknown id, `duplicate` = already in the journal (no
 * effects re-applied), `new` = first pickup committed.
 */
export type StoryCollectOutcome = "invalid" | "new" | "duplicate";

export function collectStoryItem(itemId: string): StoryCollectOutcome {
  const collectible = getStoryCollectible(itemId);
  if (!collectible) return "invalid";
  if (useGameStore.getState().storyMode.collectedItemIds.includes(itemId)) return "duplicate";
  applyStoryEvent({
    effects: [{ type: "add-collectible", itemId }],
    questEvents: [{ type: "collect", targetId: itemId, eventKey: `collect:${itemId}` }],
  });
  return "new";
}

export function discoverStoryLocation(locationId: string, label?: string): void {
  commitStoryTransaction((state) => {
    const discovered = state.discoveredLocationIds.includes(locationId)
      ? state.discoveredLocationIds
      : [...state.discoveredLocationIds, locationId];
    let next: StoryModeState = { ...state, discoveredLocationIds: discovered };
    const result = applyQuestEvent(next, STORY_QUESTS, {
      type: "discover",
      targetId: locationId,
      eventKey: `discover:${locationId}`,
    });
    next = result.state;
    for (const questId of result.completedQuestIds) {
      const definition = getStoryQuest(questId);
      if (definition?.onCompleteEffects) {
        next = applyStoryEffects(next, definition.onCompleteEffects, effectContext()).state;
      }
    }
    void label;
    return next;
  });
}

export function reachStoryTarget(targetId: string): void {
  applyStoryEvent({ questEvents: [{ type: "reach", targetId, eventKey: `reach:${targetId}` }] });
}

export function markDialogueCompleted(dialogueId: string): void {
  commitStoryTransaction((state) =>
    state.completedDialogueIds.includes(dialogueId)
      ? state
      : { ...state, completedDialogueIds: [...state.completedDialogueIds, dialogueId] },
  );
}

// --- region / checkpoint / lifecycle --------------------------------------

export function enterStoryRegion(regionId: StoryRegionId, episodeId: string): void {
  commitStoryTransaction((state) => {
    let next: StoryModeState = {
      ...state,
      status: state.status === "not-started" ? "in-progress" : state.status,
      activeRegionId: regionId,
      activeEpisodeId: episodeId,
      unlockedRegionIds: state.unlockedRegionIds.includes(regionId)
        ? state.unlockedRegionIds
        : [...state.unlockedRegionIds, regionId],
    };
    // Start the region's main quest on arrival, before player can interact.
    // This prevents the entry conversation from being consumed before quest activation.
    const mainQuest = STORY_QUESTS.find((quest) => quest.regionId === regionId && quest.type === "main");
    if (mainQuest) {
      next = applyStoryEffects(next, [{ type: "start-quest", questId: mainQuest.id }], effectContext()).state;
    }
    return next;
  });
}

export function saveStoryCheckpoint(
  regionId: StoryRegionId,
  episodeId: string,
  position: { x: number; y: number; facing: StoryFacing },
): void {
  commitStoryTransaction((state) => ({
    ...state,
    checkpoint: {
      id: `${regionId}-checkpoint`,
      regionId,
      episodeId,
      playerPosition: position,
      savedAt: new Date().toISOString(),
    },
  }));
}

export function startNewStoryAdventure(): void {
  useGameStore.getState().resetStoryMode();
}

export function resetStoryAdventure(): void {
  useGameStore.getState().resetStoryMode();
}

// --- endings --------------------------------------------------------------

export function evaluateAndRecordEnding(): string {
  let endingId = "ending-a-fragile-balance";
  commitStoryTransaction((state) => {
    if (state.endingId) {
      endingId = state.endingId;
      return state;
    }
    const evaluation = evaluateStoryEnding(state, STORY_ENDING_RULES);
    endingId = evaluation.endingId;
    return {
      ...state,
      status: "completed",
      endingId: evaluation.endingId,
      endingCompletedAt: new Date().toISOString(),
      endingTrace: evaluation.trace,
    };
  });
  return endingId;
}
