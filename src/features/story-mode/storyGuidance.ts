import type { StoryQuestObjective } from "@/domain/story-mode/questTypes";
import type { StoryModeState } from "@/domain/story-mode/storyTypes";
import type { StoryRegionMap } from "@/data/story-mode/regionMaps";
import { getStoryObjectiveGuidance } from "@/data/story-mode/objectiveGuidance";
import {
  buildObjectiveHint,
  resolveObjectiveTarget,
  type StoryRoute,
  type StoryWorldTarget,
} from "./storyNavigation";

/**
 * Resolves the physical world destination for an objective, including the
 * dialogue/choice fallback: a choice objective has no direct world target, but
 * the NPC or object the player must return to does. This keeps the route real
 * (never a fake marker) while still guiding a conversation-only step.
 */
export function resolveObjectiveWorldTarget(
  objective: StoryQuestObjective,
  map: StoryRegionMap,
  state: StoryModeState,
): StoryWorldTarget | null {
  const direct = resolveObjectiveTarget(objective, { map, state });
  if (direct) return direct;
  const guidance = getStoryObjectiveGuidance(objective.id);
  if (!guidance?.talkToTargetId) return null;
  return resolveObjectiveTarget(
    {
      id: `${objective.id}-talk`,
      type: "talk",
      targetId: guidance.talkToTargetId,
      description: guidance.title,
    },
    { map, state },
  );
}

export interface ObjectiveGuidanceView {
  /** Actionable instruction for the objective. */
  instruction: string;
  /** Contextual hint for the "Apa yang harus saya lakukan?" button. */
  hint: string;
  /** Actionable arrival message when standing on the target, else null. */
  arrivalMessage: string | null;
}

/**
 * Builds the player-facing instruction/hint/arrival for the active objective.
 * Falls back to the generic hint only for unknown objective ids (e.g. legacy
 * payloads) — validated content never relies on that path.
 */
export function resolveObjectiveGuidanceView(
  objective: StoryQuestObjective,
  target: StoryWorldTarget | null,
  route: StoryRoute | null,
): ObjectiveGuidanceView {
  const guidance = getStoryObjectiveGuidance(objective.id);
  const fallbackHint = buildObjectiveHint(objective, target, route);
  if (!guidance) {
    return {
      instruction: objective.description,
      hint: fallbackHint,
      arrivalMessage: route?.state === "arrived" ? fallbackHint : null,
    };
  }

  const name = target?.label ?? objective.description;
  let hint = guidance.hint;
  if (route?.state === "arrived") {
    hint = guidance.arrivalInstruction ?? `Kamu sudah dekat ${name}. Tekan E untuk berinteraksi.`;
  } else if (route?.state === "unreachable") {
    hint =
      guidance.recoveryHint ??
      `Jalur ke ${name} terhalang. Coba lewati jalan lain atau jembatan terdekat.`;
  }

  return {
    instruction: guidance.instruction,
    hint,
    arrivalMessage: route?.state === "arrived" ? (guidance.arrivalInstruction ?? hint) : null,
  };
}