import type { CityIndicators, EndingDefinition, EndingEvaluation, GameDomainState } from "@/domain/types";
import { INDICATOR_KEYS } from "@/domain/invariants";
import { ENDINGS } from "@/data/endings";
import { MISSION_DEFINITIONS } from "@/data/missionDefinitions";

/** Mean of the six indicators, rounded to one decimal for stable display. */
export function indicatorAverage(indicators: CityIndicators): number {
  const sum = INDICATOR_KEYS.reduce((total, key) => total + indicators[key], 0);
  return Math.round((sum / INDICATOR_KEYS.length) * 10) / 10;
}

/** How many indicators are at or above `threshold`. */
export function strongIndicatorCount(indicators: CityIndicators, threshold: number): number {
  return INDICATOR_KEYS.filter((key) => indicators[key] >= threshold).length;
}

/** Number of missions whose lifecycle is `completed`. */
export function completedMissionCount(state: GameDomainState): number {
  return MISSION_DEFINITIONS.filter(
    (definition) => state.progression.missions[definition.id]?.status === "completed",
  ).length;
}

function matches(
  ending: EndingDefinition,
  indicators: CityIndicators,
  average: number,
  completedMissions: number,
): boolean {
  if (ending.minCompletedMissions !== undefined && completedMissions < ending.minCompletedMissions) {
    return false;
  }
  if (ending.minAverage !== undefined && average < ending.minAverage) return false;
  if (ending.strongIndicator !== undefined && ending.minStrongCount !== undefined) {
    if (strongIndicatorCount(indicators, ending.strongIndicator) < ending.minStrongCount) return false;
  }
  return true;
}

/**
 * Resolves the ending deterministically from persisted state. Endings are
 * evaluated in priority order; the first whose condition is fully satisfied
 * wins. The data guarantees a threshold-free fallback, so this never returns
 * `null` for a normal save. Pure and fully testable.
 */
export function evaluateEnding(
  state: GameDomainState,
  endings: EndingDefinition[] = ENDINGS,
): EndingEvaluation {
  const indicators = state.city.indicators;
  const average = indicatorAverage(indicators);
  const completedMissions = completedMissionCount(state);

  const ordered = [...endings].sort((a, b) => a.priority - b.priority);
  const match =
    ordered.find((ending) => matches(ending, indicators, average, completedMissions)) ??
    ordered[ordered.length - 1];
  return {
    ending: match,
    indicators,
    average,
    strongCount: strongIndicatorCount(indicators, match.strongIndicator ?? 72),
    completedMissions,
  };
}
