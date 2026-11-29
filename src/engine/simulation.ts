import type {
  CityIndicators,
  CityState,
  DecisionDefinition,
  DecisionResult,
  PlayerState,
} from "@/domain/types";
import { adjustIndicators, canAfford, clampEcoCoins, normalizeIndicators } from "@/domain/invariants";

/**
 * Pure, deterministic simulation engine.
 *
 * Nothing here reads time, randomness, or global state: the same inputs always
 * produce the same DecisionResult. Every effect comes from the `DecisionDefinition`
 * data, so a decision can never apply a delta the designers did not write down.
 */

/** True when the decision has already been applied to this city. */
export function isDecisionApplied(city: CityState, decisionId: string): boolean {
  return city.appliedDecisionIds.includes(decisionId);
}

/** Budget guard. Never throws on malformed input. */
export function validateBudget(player: PlayerState, decision: DecisionDefinition): boolean {
  return canAfford(player.ecoCoins, decision.cost);
}

/** Computes the indicator set a decision would produce, without mutating input. */
export function calculateIndicatorChanges(
  current: CityIndicators,
  decision: DecisionDefinition,
): CityIndicators {
  return adjustIndicators(normalizeIndicators(current), decision.effects);
}

/** Human-readable explanation, prefixed with a failure reason when relevant. */
export function generateExplanation(decision: DecisionDefinition, reason?: string): string {
  if (reason) return `${reason} ${decision.explanation}`;
  return decision.explanation;
}

function failure(decision: DecisionDefinition, before: CityIndicators, reason: string): DecisionResult {
  return {
    ok: false,
    decisionId: decision.id,
    reason,
    explanation: generateExplanation(decision, reason),
    before,
    after: before,
    cost: 0,
  };
}

/**
 * Validates a decision against current state. Returns a full result including a
 * before/after snapshot. `ok: false` never mutates anything.
 */
export function validateDecision(
  city: CityState,
  player: PlayerState,
  decision: DecisionDefinition,
): DecisionResult {
  const before = normalizeIndicators(city.indicators);
  if (isDecisionApplied(city, decision.id)) {
    return failure(decision, before, "Keputusan ini sudah diterapkan.");
  }
  if (!validateBudget(player, decision)) {
    return failure(decision, before, "Eco Coins tidak cukup.");
  }
  return {
    ok: true,
    decisionId: decision.id,
    explanation: generateExplanation(decision),
    before,
    after: calculateIndicatorChanges(before, decision),
    cost: decision.cost,
  };
}

/** Result of applying a decision: the next city/player state plus the result. */
export interface ApplyDecisionOutcome {
  result: DecisionResult;
  city: CityState;
  player: PlayerState;
}

/**
 * Applies a decision atomically. On failure the incoming state is returned
 * unchanged, so callers can always assign the outcome without branching.
 */
export function applyDecision(
  city: CityState,
  player: PlayerState,
  decision: DecisionDefinition,
): ApplyDecisionOutcome {
  const result = validateDecision(city, player, decision);
  if (!result.ok) {
    return { result, city, player };
  }
  return {
    result,
    city: {
      indicators: result.after,
      appliedDecisionIds: [...city.appliedDecisionIds, decision.id],
    },
    player: { ecoCoins: clampEcoCoins(player.ecoCoins - result.cost) },
  };
}

/** Formats an indicator delta as a signed label, e.g. "+14" or "-4". */
export function formatDelta(value: number): string {
  const rounded = Math.round(value);
  return rounded >= 0 ? `+${rounded}` : `${rounded}`;
}
