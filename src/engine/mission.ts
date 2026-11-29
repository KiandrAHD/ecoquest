import type {
  MissionDefinition,
  MissionLifecycle,
  MissionProgress,
  ObjectiveLifecycle,
  ProgressionState,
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

/** True when every required objective is completed (decisions are optional). */
export function isMissionComplete(mission: MissionProgress, definition: MissionDefinition): boolean {
  return definition.objectives
    .filter((objective) => objective.required)
    .every((objective) => mission.objectives[objective.id] === "completed");
}

/** Completes a mission and unlocks the next one in the GDD chain. */
export function finalizeMission(
  progression: ProgressionState,
  missionId: MissionId,
  definitions: MissionDefinition[] = MISSION_DEFINITIONS,
): ProgressionState {
  const current = progression.missions[missionId];
  if (!current || current.status === "completed") return progression;
  const definition = definitions.find((m) => m.id === missionId);
  if (!definition || !isMissionComplete(current, definition)) return progression;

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
