import { describe, expect, it } from "vitest";
import { nearestWalkableCell, planTapRoute } from "@/game/systems/navigation/walkability";

/** Builds a grid from an array of strings: '.' walkable, '#' blocked. */
function grid(rows: string[]) {
  return {
    isWalkable: (x: number, y: number): boolean => {
      const row = rows[y];
      return row !== undefined && row[x] === ".";
    },
  };
}

describe("tap-to-move route planning (Phase 8)", () => {
  it("routes around a blocked cell using the shared A* grid", () => {
    const map = grid([
      ".....",
      ".###.",
      ".....",
    ]);
    const route = planTapRoute(map, { x: 0, y: 1 }, { x: 4, y: 1 }, 5, 3);
    expect(route).not.toBeNull();
    expect(route!.length).toBeGreaterThan(0);
    expect(route![route!.length - 1]).toEqual({ x: 4, y: 1 });
    for (const point of route!) expect(map.isWalkable(point.x, point.y)).toBe(true);
  });

  it("returns an empty route when the player already stands on the target cell", () => {
    const map = grid(["..."]);
    expect(planTapRoute(map, { x: 1, y: 0 }, { x: 1, y: 0 }, 3, 1)).toEqual([]);
  });

  it("returns null when the target is walled off", () => {
    const map = grid([
      ".#.",
      ".#.",
      ".#.",
    ]);
    expect(planTapRoute(map, { x: 0, y: 1 }, { x: 2, y: 1 }, 3, 3)).toBeNull();
  });

  it("returns null when the goal cell itself is blocked", () => {
    const map = grid([".#."]);
    expect(planTapRoute(map, { x: 0, y: 0 }, { x: 1, y: 0 }, 3, 1)).toBeNull();
  });

  it("resolves an unreachable tap to the nearest walkable cell", () => {
    const map = grid([
      ".#.",
      "...",
      ".#.",
    ]);
    // Tapping the blocked center column resolves to a nearby open cell.
    const safe = nearestWalkableCell(map as never, 1, 0, 2);
    expect(safe).not.toBeNull();
    expect(map.isWalkable(safe!.x, safe!.y)).toBe(true);
  });
});
