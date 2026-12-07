import { STORY_REGION_MAPS, type StoryRegionMap } from "./regionMaps";
import { getStoryRegionProgression, forwardExitForRegion } from "./regionProgression";
import { makeTileWalkable } from "./storyMapCollision";
import { STORY_QUESTS } from "./questDefinitions";
import { createEmptyStoryModeState } from "@/domain/story-mode/storyTypes";
import { resolveObjectiveTarget } from "@/features/story-mode/storyNavigation";

/**
 * Runtime-reachable progression validator.
 *
 * `validateStoryContent` checks that ids line up; this checks that a player
 * starting at a region's spawn can actually *walk* to every mandatory
 * interactable, landmark and exit — no softlocked content, no exit sealed
 * behind trees, no mandatory target whose tile is impassable with no
 * neighbouring tile in interaction range.
 */

/** All tiles reachable on foot from the spawn tile (spawn snapped to walkable). */
export function reachableTiles(map: StoryRegionMap): Set<string> {
  const walkable = makeTileWalkable(map);
  const key = (x: number, y: number): string => `${x},${y}`;
  const start = walkable(map.spawn.tileX, map.spawn.tileY)
    ? { x: map.spawn.tileX, y: map.spawn.tileY }
    : nearestWalkable(map.spawn.tileX, map.spawn.tileY, 4, walkable);
  const seen = new Set<string>();
  if (!start) return seen;
  const queue: Array<{ x: number; y: number }> = [start];
  seen.add(key(start.x, start.y));
  while (queue.length > 0) {
    const { x, y } = queue.shift() as { x: number; y: number };
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const tx = x + dx;
      const ty = y + dy;
      const k = key(tx, ty);
      if (seen.has(k) || !walkable(tx, ty)) continue;
      seen.add(k);
      queue.push({ x: tx, y: ty });
    }
  }
  return seen;
}

function nearestWalkable(
  x: number,
  y: number,
  maxRadius: number,
  walkable: (x: number, y: number) => boolean,
): { x: number; y: number } | null {
  for (let r = 0; r <= maxRadius; r += 1) {
    for (let dy = -r; dy <= r; dy += 1) {
      for (let dx = -r; dx <= r; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        if (walkable(x + dx, y + dy)) return { x: x + dx, y: y + dy };
      }
    }
  }
  return null;
}

/** True when any walkable-and-reachable tile is within (radius tiles) of (tx,ty). */
function reachableNear(reachable: Set<string>, tx: number, ty: number, radiusTiles = 4): boolean {
  for (let dy = -radiusTiles; dy <= radiusTiles; dy += 1) {
    for (let dx = -radiusTiles; dx <= radiusTiles; dx += 1) {
      if (reachable.has(`${tx + dx},${ty + dy}`)) return true;
    }
  }
  return false;
}

/**
 * Validates walkability and the region-completion direction chain.
 * Returns human-readable problems; an empty array means every required
 * location is reachable and the campaign can progress end to end.
 */
export function validateStoryProgression(): string[] {
  const problems: string[] = [];
  const regionIds = new Set(STORY_REGION_MAPS.map((m) => m.regionId));

  for (const map of STORY_REGION_MAPS) {
    const reachable = reachableTiles(map);
    const tileOf = (px: number, py: number): { x: number; y: number } => ({
      x: Math.floor(px / map.tileSize),
      y: Math.floor(py / map.tileSize),
    });

    if (reachable.size === 0) {
      problems.push(`region ${map.regionId}: spawn tile is not walkable`);
    }

    // Mandatory campaign objectives must be reachable on foot from spawn.
    for (const quest of STORY_QUESTS.filter((item) => item.regionId === map.regionId && item.type === "main")) {
      for (const objective of quest.objectives) {
        if (objective.type === "choice") continue; // resolved in dialogue
        const target = resolveObjectiveTarget(
          objective,
          { map, state: createEmptyStoryModeState() },
        );
        if (!target) {
          problems.push(
            `region ${map.regionId}: objective ${quest.id}/${objective.id} targets unknown "${objective.targetId}"`,
          );
          continue;
        }
        const t = tileOf(target.x, target.y);
        if (!reachableNear(reachable, t.x, t.y)) {
          problems.push(
            `region ${map.regionId}: objective ${quest.id}/${objective.id} (${objective.description}) is unreachable from spawn`,
          );
        }
      }
    }

    for (const item of map.interactables) {
      const t = tileOf(item.x, item.y);
      if (!reachableNear(reachable, t.x, t.y)) {
        problems.push(
          `region ${map.regionId}: interactable ${item.id} (${item.label}) is unreachable from spawn`,
        );
      }
    }

    for (const landmark of map.landmarks) {
      if (!reachableNear(reachable, landmark.x, landmark.y)) {
        problems.push(`region ${map.regionId}: landmark ${landmark.id} (${landmark.label}) is unreachable from spawn`);
      }
    }

    for (const exit of map.exits) {
      const t = tileOf(exit.x, exit.y);
      if (!reachableNear(reachable, t.x, t.y, 3)) {
        problems.push(`region ${map.regionId}: exit ${exit.id} (${exit.label}) is unreachable from spawn`);
      }
      if (!regionIds.has(exit.toRegionId)) {
        problems.push(`region ${map.regionId}: exit ${exit.id} targets unknown region ${exit.toRegionId}`);
      }
    }

    // Forward progression: the next-region gate must exist and point onward.
    const progression = getStoryRegionProgression(map.regionId);
    if (progression?.forwardExitId) {
      const forward = forwardExitForRegion(map.regionId, map);
      if (!forward) {
        problems.push(`region ${map.regionId}: progression forward exit ${progression.forwardExitId} missing from map`);
      } else if (progression.nextRegionId && forward.toRegionId !== progression.nextRegionId) {
        problems.push(
          `region ${map.regionId}: forward exit targets ${forward.toRegionId}, expected ${progression.nextRegionId}`,
        );
      }
      // A main quest must own this region so completion can unlock the gate.
      const main = STORY_QUESTS.find((q) => q.regionId === map.regionId && q.type === "main");
      if (!main) problems.push(`region ${map.regionId}: has no main quest`);
    }

  }

  // The chain must terminate: the last region has no forward exit.
  const last = STORY_REGION_MAPS[STORY_REGION_MAPS.length - 1];
  if (last) {
    const p = getStoryRegionProgression(last.regionId);
    if (p?.forwardExitId) problems.push(`final region ${last.regionId} must not define a forward exit`);
  }

  return problems;
}
