import type { StoryEffect } from "@/domain/story-mode/storyConditions";
import type { StoryQuestDomainEvent } from "@/domain/story-mode/questTypes";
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

export function recordDialogueEvent(dialogueId: string, characterId?: string, dialogueObjectId?: string): void {
  const questEvents: StoryQuestDomainEvent[] = [];
  if (characterId) {
    questEvents.push({ type: "talk", targetId: characterId, eventKey: `talk:${characterId}:${dialogueId}` });
  }
  if (dialogueObjectId) {
    questEvents.push({ type: "interact", targetId: dialogueObjectId, eventKey: `interact:${dialogueObjectId}` });
  }
  applyStoryEvent({ questEvents, dialogueId });
}

export function recordChoiceEvent(choiceId: string, optionId: string): void {
  applyStoryEvent({
    questEvents: [{ type: "choice", targetId: choiceId, eventKey: `choice:${choiceId}:${optionId}` }],
  });
}

export function collectStoryItem(itemId: string): boolean {
  const collectible = getStoryCollectible(itemId);
  if (!collectible) return false;
  applyStoryEvent({
    effects: [{ type: "add-collectible", itemId }],
    questEvents: [{ type: "collect", targetId: itemId, eventKey: `collect:${itemId}` }],
  });
  return true;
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
  commitStoryTransaction((state) => ({
    ...state,
    status: state.status === "not-started" ? "in-progress" : state.status,
    activeRegionId: regionId,
    activeEpisodeId: episodeId,
    unlockedRegionIds: state.unlockedRegionIds.includes(regionId)
      ? state.unlockedRegionIds
      : [...state.unlockedRegionIds, regionId],
  }));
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
