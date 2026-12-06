import type { MissionId } from "@/types";
import type { StoryModeState } from "@/domain/story-mode/storyTypes";

/**
 * Six city simulation indicator keys. Range 0-100, clamped at every boundary.
 * Each maps to a named sustainability dimension of Nusantara Valley and is
 * moved only by player decisions/actions, never randomly.
 */
export type IndicatorKey =
  | "waterQuality"
  | "wasteManagement"
  | "environmentalAwareness"
  | "biodiversity"
  | "energyEfficiency"
  | "circularEconomy";

/** Mission lifecycle: locked -> available -> in-progress -> completed. */
export type MissionLifecycle = "locked" | "available" | "in-progress" | "completed";

/** Objective lifecycle: not-started -> available -> in-progress -> completed. */
export type ObjectiveLifecycle = "not-started" | "available" | "in-progress" | "completed";

/** City-wide simulation indicators. Every value is 0-100. */
export interface CityIndicators {
  waterQuality: number;
  wasteManagement: number;
  environmentalAwareness: number;
  biodiversity: number;
  energyEfficiency: number;
  circularEconomy: number;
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

/** Titik jangkar stabil untuk menempatkan konsekuensi di dunia. */
export interface CollisionAnchor {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export type WorldEffectKind = "structure" | "cleanup" | "vegetation" | "signage" | "npc-reaction";

/** Definisi efek dunia yang deklaratif dan dapat dihidrasi ulang. */
export interface WorldEffectDefinition {
  id: string;
  kind: WorldEffectKind;
  anchorId: string;
  assetKey?: string;
  permanent?: boolean;
  collisionAnchor?: CollisionAnchor;
  npcReactionIds?: string[];
}

export interface WorldState {
  appliedEffectIds: string[];
  permanentEffectIds: string[];
}

export interface NpcReactionDefinition {
  id: string;
  npcId: string;
  decisionId: string;
  text: string;
  mood?: "positive" | "concerned" | "neutral";
}

/** Teks panduan per objective. Semua copy pemain berasal dari data misi. */
export interface ObjectiveGuidance {
  /** Instruksi saat objective ini aktif. */
  hint: string;
  /** Alasan edukatif: mengapa pemain melakukan ini. */
  why: string;
  /** Label tujuan dunia, misalnya "SALURAN AIR LIMBAH". */
  targetLabel: string;
  /** Instruksi langkah berikutnya setelah objective ini selesai. */
  nextInstruction: string;
}

/** One objective inside a mission. `required` gates mission completion. */
export interface MissionObjective {
  id: string;
  title: string;
  required: boolean;
  /** Learning content that must be completed before the objective can close. */
  learningId?: string;
  /** Panduan pemain untuk objective ini. */
  guidance?: ObjectiveGuidance;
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
  /** Konsekuensi dunia yang diterapkan setelah keputusan berhasil. */
  worldEffects?: WorldEffectDefinition[];
  npcReactions?: NpcReactionDefinition[];
  /** Story flags set once this decision is applied (narrative consequences). */
  storyFlags?: string[];
}

/** Declarative gates that must all be met before a mission can complete. */
export interface MissionCompletionRequirements {
  learningIds?: string[];
  decisionIds?: string[];
  miniGame?: boolean;
  reflection?: boolean;
}

/** Briefing sebelum misi dimulai, ditulis penuh per misi. */
export interface MissionBriefingData {
  /** Latar belakang masalah. */
  background: string;
  /** Tujuan pemain dalam misi. */
  goal: string;
  /** Hasil pembelajaran yang diharapkan. */
  outcomes: string[];
  /** Karakter NPC yang terlibat. */
  npc: Array<{ name: string; role: string }>;
  /** Langkah-langkah misi. */
  steps: string[];
  /** Pemetaan SDG. */
  sdg: string[];
}

/** Copy untuk satu tahap flow yang bukan objective. */
export interface StageGuidance {
  title: string;
  instructions: string;
  /** Alasan edukatif opsional. */
  why?: string;
}

/** Panduan flow milik data misi (briefing sampai completion). */
export interface MissionGuidance {
  briefing: MissionBriefingData;
  learning: StageGuidance;
  decision: StageGuidance;
  consequence: StageGuidance;
  reflection: StageGuidance;
  completion: StageGuidance;
}

/** Persistent outcome of the mission mini-game assessment. */
export interface MiniGameProgress {
  attempts: number;
  bestScore: number;
  passed: boolean;
}

export const EMPTY_MINI_GAME: MiniGameProgress = { attempts: 0, bestScore: 0, passed: false };

/**
 * Persisted pre-test or post-test attempt. `answers` stores the player's actual
 * selections; `score` is always recomputed from the answer key by the engine, so
 * a corrupted score cannot inflate a learning report.
 */
export interface AssessmentAttempt {
  id: string;
  phase: "pre" | "post";
  answers: Record<string, string>;
  correct: number;
  total: number;
  score: number;
  completedAt: string;
}

/** Knowledge assessment progress: at most one active attempt per phase. */
export interface AssessmentProgress {
  pre: AssessmentAttempt | null;
  post: AssessmentAttempt | null;
}

export function createEmptyAssessmentProgress(): AssessmentProgress {
  return { pre: null, post: null };
}

/** One answer choice inside a mini-game question. */
export interface MiniGameOption {
  id: string;
  label: string;
}

/** Declarative, deterministic matching question (data-owned answers). */
export interface MiniGameQuestion {
  id: string;
  prompt: string;
  options: MiniGameOption[];
  correctOptionId: string;
  explanation: string;
}

/** A mission's authored mini-game assessment. */
export interface MiniGameDefinition {
  id: string;
  missionId: MissionId;
  title: string;
  instructions: string;
  /** Minimum score (0-100) required to pass. */
  passThreshold: number;
  questions: MiniGameQuestion[];
}

/** Static, testable definition of a mission. Stable IDs. */
export interface MissionDefinition {
  id: MissionId;
  number: number;
  objectives: MissionObjective[];
  decisions: DecisionDefinition[];
  /** Extra learning, decision, and reflection gates for mission completion. */
  completionRequirements?: MissionCompletionRequirements;
  /** Panduan pemain: briefing, tahap keputusan, konsekuensi, refleksi, completion. */
  guidance?: MissionGuidance;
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

/**
 * Narrative story state. Flags are stable ids set by player choices, decisions,
 * and moment-to-moment actions. The story layer only reads flags; it never
 * invents new ones at render time, so every consequence is reproducible.
 */
export interface StoryState {
  /** Stable story flag ids that have been set. */
  flags: string[];
  /** Stable story decision ids the player committed to. */
  committedDecisionIds: string[];
}

/** One authored story event, tied to a chapter/mission and gated by flags. */
export interface StoryEventDefinition {
  id: string;
  chapter: number;
  missionId: MissionId;
  title: string;
  body: string;
  /** Every flag here must be set for the event to surface. */
  requiresFlags?: string[];
  /** Flags the event sets once acknowledged. */
  setsFlags?: string[];
}

/** A named chapter of the journey (one per mission). */
export interface StoryChapter {
  number: number;
  missionId: MissionId;
  title: string;
  logline: string;
}

/**
 * Declarative ending condition. Evaluated in priority order; the first ending
 * whose condition is fully satisfied wins. A final ending with no thresholds is
 * the guaranteed fallback, so exactly one ending always resolves.
 */
export interface EndingDefinition {
  id: EndingId;
  title: string;
  summary: string;
  /** Lower priority is evaluated first. */
  priority: number;
  /** Average of all six indicators must be at least this (when set). */
  minAverage?: number;
  /** At least `minStrongCount` indicators must be at least `strongIndicator`. */
  strongIndicator?: number;
  minStrongCount?: number;
  /** Missions that must be completed (defaults to every mission). */
  minCompletedMissions?: number;
  accent: string;
}

export type EndingId = "sustainable-city" | "balanced-city" | "recovering-city";

/** The resolved ending plus the numbers that produced it (fully testable). */
export interface EndingEvaluation {
  ending: EndingDefinition;
  indicators: CityIndicators;
  average: number;
  strongCount: number;
  completedMissions: number;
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
export interface MissionCompletionRecord {
  missionId: MissionId;
  completedAt: string;
  rewardGranted: boolean;
}

export interface GameDomainState {
  player: PlayerState;
  city: CityState;
  progression: ProgressionState;
  learning: LearningProgress;
  miniGames: Partial<Record<MissionId, MiniGameProgress>>;
  /** Pre-test/post-test attempts; scores are recomputed from answers. */
  assessments: AssessmentProgress;
  /** Misi yang briefing-nya sudah ditutup pemain (agar tidak tampil ulang). */
  briefingsSeen: MissionId[];
  reflections: ReflectionEntry[];
  decisionHistory: DecisionHistoryEntry[];
  missionCompletions: MissionCompletionRecord[];
  /** Konsekuensi lingkungan yang sudah diterapkan di dunia. */
  worldState: WorldState;
  /** Narrative flags and committed story decisions. */
  story: StoryState;
  /** Independent Story Mode progression. Never reuse `story` for this domain. */
  storyMode: StoryModeState;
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
