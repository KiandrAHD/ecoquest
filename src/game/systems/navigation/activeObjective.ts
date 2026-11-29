import type { MissionDefinition, MissionObjective, MissionProgress, ObjectiveLifecycle } from "@/domain/types";

export interface ActiveObjective extends MissionObjective {
  status: Extract<ObjectiveLifecycle, "available" | "in-progress">;
}

const ACTIVE_STATUS_RANK: Record<ObjectiveLifecycle, number> = {
  "in-progress": 0,
  available: 1,
  "not-started": 2,
  completed: 3,
};

/**
 * Memilih objective yang perlu dikerjakan tanpa mengubah state misi.
 * Objective in-progress didahulukan, lalu objective available sesuai urutan definisi.
 */
export function selectActiveObjective(
  definition: MissionDefinition,
  progress: MissionProgress | undefined,
): ActiveObjective | null {
  if (!progress || progress.missionId !== definition.id || progress.status !== "in-progress") return null;

  let selected: ActiveObjective | null = null;
  let selectedRank = Number.POSITIVE_INFINITY;

  for (const objective of definition.objectives) {
    const status = progress.objectives[objective.id];
    if (status !== "available" && status !== "in-progress") continue;

    const rank = ACTIVE_STATUS_RANK[status];
    if (rank < selectedRank) {
      selected = { ...objective, status };
      selectedRank = rank;
    }
  }

  return selected;
}
