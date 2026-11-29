import type { MissionId } from "@/types";

/** Simulation indicator keys. Range 0-100, clamped at every boundary. */
export type IndicatorKey = "environment" | "community" | "economy" | "resourceEfficiency";

/** Mission lifecycle: locked -> available -> in-progress -> completed. */
export type MissionLifecycle = "locked" | "available" | "in-progress" | "completed";

/** Objective lifecycle: not-started -> available -> in-progress -> completed. */
export type ObjectiveLifecycle = "not-started" | "available" | "in-progress" | "completed";

/** City-wide simulation indicators. Every value is 0-100. */
export interface CityIndicators {
  environment: number;
  community: number;
  economy: number;
  resourceEfficiency: number;
}

/** Player-owned economy state. ecoCoins is never negative. */
export interface PlayerState {
  ecoCoins: number;
}

/** City simulation state plus the decisions already applied to it. */
export interface CityState {
  indicators: CityIndicators;
  appliedDecisionIds: string[];
}

/** One objective inside a mission. `required` gates mission completion. */
export interface MissionObjective {
  id: string;
  title: string;
  required: boolean;
  /** Learning content that must be completed before the objective can close. */
  learningId?: string;
}

/** A decision the player can spend Eco Coins on. Effects come from data only. */
export interface DecisionDefinition {
  id: string;
  title: string;
  cost: number;
  effects: Partial<Record<IndicatorKey, number>>;
  explanation: string;
  /** Mission objectives that must be completed before this decision is valid. */
  requiredObjectives?: string[];
  /** Educational rationale shown in the detail view. */
  rationale?: string;
  /** Honest trade-off copy shown before confirmation. */
  tradeoffs?: string;
}

/** Static, testable definition of a mission. Stable IDs. */
export interface MissionDefinition {
  id: MissionId;
  number: number;
  objectives: MissionObjective[];
  decisions: DecisionDefinition[];
  /** Mission unlocked once this mission completes. */
  unlocks?: MissionId;
}

/** Runtime progress for one mission. */
export interface MissionProgress {
  missionId: MissionId;
  status: MissionLifecycle;
  objectives: Record<string, ObjectiveLifecycle>;
  appliedDecisionIds: string[];
}

/** Progression across all missions, keyed by stable mission id. */
export interface ProgressionState {
  missions: Record<MissionId, MissionProgress>;
}

/** Learning completion, keyed by stable learning content id. */
export interface LearningProgress {
  completedIds: string[];
}

/** A player reflection journal entry. */
export interface ReflectionEntry {
  id: string;
  missionId: MissionId | null;
  text: string;
  createdAt: string;
}

/** Immutable audit entry for every successfully applied one-time decision. */
export interface DecisionHistoryEntry {
  id: string;
  decisionId: string;
  title: string;
  appliedAt: string;
  cost: number;
  before: CityIndicators;
  after: CityIndicators;
  explanation: string;
  summary: string;
}

/** Complete authoritative domain state. React and Phaser never duplicate it. */
export interface GameDomainState {
  player: PlayerState;
  city: CityState;
  progression: ProgressionState;
  learning: LearningProgress;
  reflections: ReflectionEntry[];
  decisionHistory: DecisionHistoryEntry[];
}

/** Result of validating/applying a decision. Includes before/after snapshot. */
export interface DecisionResult {
  ok: boolean;
  decisionId: string;
  reason?: string;
  explanation: string;
  before: CityIndicators;
  after: CityIndicators;
  cost: number;
}
