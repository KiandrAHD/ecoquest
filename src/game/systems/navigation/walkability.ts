import type { LevelMap } from "@/game/art/districtLayout";
import { findGridPath, type GridPoint } from "@/game/systems/navigation/gridAStar";

/** Minimal walkability surface needed by route planning helpers. */
export interface WalkableGrid {
  isWalkable: (x: number, y: number) => boolean;
}

/**
 * Deterministic nearest safe cell.
 *
 * Collision, spawn validation, and stuck recovery must all agree on this rule,
 * so recovery never points at a tile the player cannot stand on. `radius`
 * expands chebyshev rings; `minOpenNeighbours` rejects dead-end/squeezed cells
 * (used for spawns, where the player needs room to move out).
 */
export function nearestWalkableCell(
  map: LevelMap,
  gx: number,
  gy: number,
  radius = 8,
  minOpenNeighbours = 0,
  accept?: (x: number, y: number) => boolean,
): { x: number; y: number } | null {
  const startX = Math.round(gx);
  const startY = Math.round(gy);
  const openNeighbours = (x: number, y: number): number =>
    ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).filter(([dx, dy]) => map.isWalkable(x + dx, y + dy)).length;

  for (let ring = 0; ring <= radius; ring += 1) {
    const candidates: Array<{ x: number; y: number; distance: number }> = [];
    for (let y = startY - ring; y <= startY + ring; y += 1) {
      for (let x = startX - ring; x <= startX + ring; x += 1) {
        if (Math.max(Math.abs(x - startX), Math.abs(y - startY)) !== ring) continue;
        if (!map.isWalkable(x, y)) continue;
        if (openNeighbours(x, y) < minOpenNeighbours) continue;
        if (accept && !accept(x, y)) continue;
        candidates.push({ x, y, distance: (x - gx) ** 2 + (y - gy) ** 2 });
      }
    }
    if (candidates.length > 0) {
      candidates.sort((a, b) => a.distance - b.distance || a.y - b.y || a.x - b.x);
      return { x: candidates[0].x, y: candidates[0].y };
    }
  }
  return null;
}

/**
 * Plans a tap-to-move route on the shared A* grid.
 *
 * Returns the waypoints to walk (excluding the start cell), or `null` when no
 * route exists. This is the exact same pathfinding the hotspot auto-walk uses,
 * so tap-to-move never drifts onto a second movement system. A tap on the
 * player's own cell yields an empty array (already there).
 */
export function planTapRoute(
  grid: WalkableGrid,
  start: GridPoint,
  goal: GridPoint,
  width: number,
  height: number,
): GridPoint[] | null {
  const path = findGridPath(start, goal, {
    width,
    height,
    allowDiagonal: false,
    isWalkable: (point) => grid.isWalkable(point.x, point.y),
  });
  if (!path) return null;
  if (path.length <= 1) return [];
  const waypoints = path.slice(1);
  // Every waypoint must be walkable end to end; otherwise the tap is ignored.
  return waypoints.every((point) => grid.isWalkable(point.x, point.y)) ? waypoints : null;
}
