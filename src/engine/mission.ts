import type {
  GameDomainState,
  LearningProgress,
  MissionDefinition,
  MissionLifecycle,
  MissionProgress,
  ObjectiveLifecycle,
  ProgressionState,
  ReflectionEntry,
} from "@/domain/types";
import type { MissionId } from "@/types";
import { MISSION_DEFINITIONS } from "@/data/missionDefinitions";

/** Ordered lifecycles. Transitions move one step forward, never backward. */
export const MISSION_ORDER: readonly MissionLifecycle[] = ["locked", "available", "in-progress", "completed"];
export const OBJECTIVE_ORDER: readonly ObjectiveLifecycle[] = [
  "not-started",
  "available",
  "in-progress",
  "completed",
];

export function missionRank(status: MissionLifecycle): number {
  return MISSION_ORDER.indexOf(status);
}
export function objectiveRank(status: ObjectiveLifecycle): number {
  return OBJECTIVE_ORDER.indexOf(status);
}

/** Missions may only move forward, one step at a time. */
export function canTransitionMission(from: MissionLifecycle, to: MissionLifecycle): boolean {
  return missionRank(to) === missionRank(from) + 1;
}

/** Objectives may only move forward, one step at a time. */
export function canTransitionObjective(from: ObjectiveLifecycle, to: ObjectiveLifecycle): boolean {
  return objectiveRank(to) === objectiveRank(from) + 1;
}

/** Builds an empty progression: Mission 01 available, everything else locked. */
export function createInitialProgression(definitions: MissionDefinition[] = MISSION_DEFINITIONS): ProgressionState {
  const missions = {} as Record<MissionId, MissionProgress>;
  definitions.forEach((mission, index) => {
    missions[mission.id] = {
      missionId: mission.id,
      status: index === 0 ? "available" : "locked",
      objectives: Object.fromEntries(mission.objectives.map((o) => [o.id, "not-started" as ObjectiveLifecycle])),
      appliedDecisionIds: [],
    };
  });
  return { missions };
}

/** Freshly loaded/saved progression projects onto the current definition set. */
export function createMissionProgress(mission: MissionDefinition, status: MissionLifecycle): MissionProgress {
  return {
    missionId: mission.id,
    status,
    objectives: Object.fromEntries(mission.objectives.map((o) => [o.id, "not-started" as ObjectiveLifecycle])),
    appliedDecisionIds: [],
  };
}

export function getMissionProgress(progression: ProgressionState, missionId: MissionId): MissionProgress | undefined {
  return progression.missions[missionId];
}

/** Moves a mission one valid step forward. Returns the same object when invalid. */
export function transitionMission(mission: MissionProgress, to: MissionLifecycle): MissionProgress {
  if (!canTransitionMission(mission.status, to)) return mission;
  return { ...mission, status: to };
}

export function startMission(mission: MissionProgress): MissionProgress {
  if (mission.status === "available") {
    return {
      ...mission,
      status: "in-progress",
      objectives: Object.fromEntries(
        Object.entries(mission.objectives).map(([id, status]) =>
          [id, status === "not-started" ? ("available" as ObjectiveLifecycle) : status],
        ),
      ),
    };
  }
  return mission;
}

/** Moves an objective one valid step forward. Never regresses on invalid input. */
export function transitionObjective(mission: MissionProgress, objectiveId: string, to: ObjectiveLifecycle): MissionProgress {
  const current = mission.objectives[objectiveId];
  if (!current || !canTransitionObjective(current, to)) return mission;
  return { ...mission, objectives: { ...mission.objectives, [objectiveId]: to } };
}

/**
 * Records a discovery for an objective. Objectives without a learning gate
 * complete outright; learning-gated ones stop at "in-progress" until the lesson
 * is finished. Idempotent: re-discovering never double-advances.
 */
export function recordObjectiveDiscovery(mission: MissionProgress, objectiveId: string): MissionProgress {
  const current = mission.objectives[objectiveId];
  if (!current || current === "completed") return mission;
  let next = mission;
  if (next.objectives[objectiveId] === "not-started") {
    next = transitionObjective(next, objectiveId, "available");
  }
  if (next.objectives[objectiveId] === "available") {
    next = transitionObjective(next, objectiveId, "in-progress");
  }
  return next;
}

/**
 * Replays a mission: objectives return to "available" and the mission is active
 * again. A completed mission is left untouched so replays never erase history.
 */
export function resetMissionProgress(mission: MissionProgress): MissionProgress {
  if (mission.status === "completed") return mission;
  return {
    ...mission,
    status: "in-progress",
    objectives: Object.fromEntries(Object.keys(mission.objectives).map((id) => [id, "available" as ObjectiveLifecycle])),
  };
}

/** Moves an objective from in-progress to completed. No-op when not adjacent. */
export function completeObjective(mission: MissionProgress, objectiveId: string): MissionProgress {
  return transitionObjective(mission, objectiveId, "completed");
}

/** True when every required objective is completed (decision/reflection separate). */
export function isMissionComplete(mission: MissionProgress, definition: MissionDefinition): boolean {
  return definition.objectives
    .filter((objective) => objective.required)
    .every((objective) => mission.objectives[objective.id] === "completed");
}

export interface MissionCompletionEvaluation {
  completed: boolean;
  /** Alasan ramah pemain yang menjelaskan syarat yang belum dipenuhi. */
  missingRequirements: string[];
  /** Mission setelah misi ini, atau null untuk misi terakhir. */
  nextMissionId: MissionId | null;
}

function labelOfObjective(definition: MissionDefinition, objectiveId: string): string {
  return definition.objectives.find((objective) => objective.id === objectiveId)?.title ?? objectiveId;
}

/**
 * Evaluasi komplet misi sesuai GDD: objective wajib, learning wajib, minimal
 * satu keputusan valid, dan refleksi. Fungsi murni — tidak memutasi store.
 * Objective opsional tidak pernah menghalangi.
 */
export function evaluateMissionCompletion(
  mission: MissionProgress,
  definition: MissionDefinition,
  learning: LearningProgress,
  reflections: ReflectionEntry[],
  miniGames?: GameDomainState["miniGames"],
): MissionCompletionEvaluation {
  const missingRequirements: string[] = [];
  const learningDone = new Set(learning.completedIds);

  const incompleteObjectives = definition.objectives.filter(
    (objective) => objective.required && mission.objectives[objective.id] !== "completed",
  );
  if (incompleteObjectives.length > 0) {
    missingRequirements.push(
      `Selesaikan investigasi: ${incompleteObjectives.map((objective) => objective.title).join(", ")}.`,
    );
  }

  const requiredLearning = definition.completionRequirements?.learningIds ?? [];
  const missingLearning = requiredLearning.filter((id) => !learningDone.has(id));
  if (missingLearning.length > 0) {
    missingRequirements.push(
      `Selesaikan materi: ${missingLearning.map((id) => labelOfObjective(definition, id)).join(", ")}.`,
    );
  }

  const requiredDecisions = definition.completionRequirements?.decisionIds ?? [];
  const hasDecision =
    requiredDecisions.length === 0 || requiredDecisions.some((id) => mission.appliedDecisionIds.includes(id));
  if (!hasDecision) {
    missingRequirements.push("Terapkan setidaknya satu keputusan kota yang valid.");
  }

  const needsMiniGame = definition.completionRequirements?.miniGame === true;
  if (needsMiniGame && miniGames && miniGames[mission.missionId]?.passed !== true) {
    missingRequirements.push("Selesaikan mini-game pembelajaran misi ini.");
  }

  const needsReflection = definition.completionRequirements?.reflection !== false;
  const hasReflection = !needsReflection || reflections.some((entry) => entry.missionId === mission.missionId);
  if (!hasReflection) {
    missingRequirements.push("Isi refleksi misi (Decision Journal).");
  }

  return {
    completed: missingRequirements.length === 0,
    missingRequirements,
    nextMissionId: definition.unlocks ?? null,
  };
}

export interface MissionFinalizationContext {
  learning: LearningProgress;
  reflections: ReflectionEntry[];
  miniGames?: GameDomainState["miniGames"];
}

/** Completes a mission and unlocks the next one in the GDD chain. */
export function finalizeMission(
  progression: ProgressionState,
  missionId: MissionId,
  context?: MissionFinalizationContext,
  definitions: MissionDefinition[] = MISSION_DEFINITIONS,
): ProgressionState {
  const current = progression.missions[missionId];
  if (!current || current.status === "completed") return progression;
  const definition = definitions.find((m) => m.id === missionId);
  if (!definition) return progression;
  // Backward-compatible direct callers may omit context; legacy objective-only
  // finalization remains available for tests and old integrations.
  if (!context) {
    if (!isMissionComplete(current, definition)) return progression;
    const missions: Record<MissionId, MissionProgress> = { ...progression.missions };
    missions[missionId] = { ...current, status: "completed" };
    if (definition.unlocks && missions[definition.unlocks]?.status === "locked") {
      missions[definition.unlocks] = { ...missions[definition.unlocks], status: "available" };
    }
    return { missions };
  }
  const evaluation = evaluateMissionCompletion(
    current,
    definition,
    context.learning,
    context.reflections,
    context.miniGames,
  );
  if (!evaluation.completed) return progression;

  const missions: Record<MissionId, MissionProgress> = { ...progression.missions };
  missions[missionId] = { ...current, status: "completed" };

  if (definition.unlocks) {
    const next = missions[definition.unlocks];
    if (next && next.status === "locked") {
      missions[definition.unlocks] = { ...next, status: "available" };
    }
  }
  return { missions };
}

/** Objective summary for UI: how many objectives are done out of the total. */
export function summarizeObjectives(mission: MissionProgress): { completed: number; total: number } {
  const values = Object.values(mission.objectives);
  return {
    completed: values.filter((status) => status === "completed").length,
    total: values.length,
  };
}

/**
 * Single authoritative inspection summary.
 *
 * `inspected` counts objectives that moved past "available" (discovery happened).
 * `completed` counts objectives whose learning/work is actually finished. The UI
 * must read these instead of mixing journal discoveries with objective state.
 */
export function summarizeInspection(mission: MissionProgress): { inspected: number; completed: number; total: number } {
  const values = Object.values(mission.objectives);
  return {
    inspected: values.filter((status) => status === "in-progress" || status === "completed").length,
    completed: values.filter((status) => status === "completed").length,
    total: values.length,
  };
}

/**
 * Reconciles a loaded progression against the current mission chain.
 *
 * The six-mission campaign reordered chapters: `power-the-future` moved from
 * position 03 to 05, and `clean-water-lessons` / `grow-the-green` were inserted
 * before it. A legacy save can therefore be in a state that is impossible today:
 *
 *   - `power-the-future` completed while `clean-water-lessons` is still locked
 *     (the old build treated energy as the final chapter).
 *   - `zero-waste-neighborhood` completed while `clean-water-lessons` is locked.
 *
 * The repair rule is: the district map must never skip a chapter, and must never
 * unlock more than one chapter ahead. Walking the missions in order, the first
 * mission that is *not* completed ends the completed prefix; if that mission is
 * still locked it becomes `available`. Every later mission that is not completed
 * is locked again, so a corrupt or legacy save cannot retain out-of-order access
 * past the frontier (e.g. mission 03 `available` while 02 is unfinished).
 * Historically completed later missions are preserved as completed — erasing
 * them would destroy ledger/history — but they never widen the frontier. No
 * objective, coin, indicator, or ledger is ever touched.
 *
 * This is deliberately *not* a cascade: an "available" mission is not treated as
 * completed, so a save that completed missions 01 and 02 opens only 03.
 *
 * Idempotent and pure; runs on every save load.
 */
export function reconcileProgression(
  progression: ProgressionState,
  definitions: MissionDefinition[] = MISSION_DEFINITIONS,
): ProgressionState {
  const missions = { ...progression.missions };
  let changed = false;
  let frontierFound = false;

  for (const definition of definitions) {
    const current = missions[definition.id];
    if (!current) continue;

    if (!frontierFound) {
      if (current.status === "completed") continue;
      // First non-completed mission: it ends the completed prefix and is the
      // only chapter the player may be on. Promote a still-locked frontier.
      frontierFound = true;
      if (current.status === "locked") {
        missions[definition.id] = { ...current, status: "available" };
        changed = true;
      }
      continue;
    }

    // Beyond the frontier: no unfinished chapter may stay accessible.
    // Completed chapters are historical record and are preserved untouched.
    if (current.status !== "completed" && current.status !== "locked") {
      missions[definition.id] = { ...current, status: "locked" };
      changed = true;
    }
  }

  return changed ? { missions } : progression;
}
