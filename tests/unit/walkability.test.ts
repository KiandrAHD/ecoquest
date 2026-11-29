import { describe, expect, it } from "vitest";
import type { LevelMap } from "@/game/art/districtLayout";
import { nearestWalkableCell } from "@/game/systems/navigation/walkability";

/**
 * Minimal district map: only the geometry `nearestWalkableCell` reads. Keeping
 * the fixture here (instead of Phaser-backed builders) keeps the spawn/recovery
 * rule testable without a renderer.
 */
function makeMap(blocked: string[] = [], water: string[] = []): LevelMap {
  const cols = 12;
  const rows = 12;
  const waterCells = new Set(water);
  const tiles = Array.from({ length: rows }, (_, gy) =>
    Array.from({ length: cols }, (_, gx) => ({
      gx,
      gy,
      kind: waterCells.has(`${gx},${gy}`) ? "water" : "grass",
      height: 1,
    })),
  );
  const blockedCells = new Set(blocked);
  return {
    tiles,
    origin: { x: 0, y: 0 },
    grid: { cols, rows },
    size: { width: 200, height: 200 },
    blocked: blockedCells,
    project: (gx, gy) => ({ x: gx, y: gy }),
    groundAt: (gx, gy) => ({ x: gx, y: gy }),
    tileAt: (gx, gy) => tiles[Math.round(gy)]?.[Math.round(gx)],
    isWalkable: (gx, gy, border = 1) => {
      const x = Math.round(gx);
      const y = Math.round(gy);
      if (x < border || y < border || x > cols - 1 - border || y > rows - 1 - border) return false;
      const tile = tiles[y]?.[x];
      return Boolean(tile && tile.kind !== "water" && !blockedCells.has(`${x},${y}`));
    },
  };
}

describe("nearestWalkableCell", () => {
  it("memakai sel asal saat sel itu bisa dilalui", () => {
    expect(nearestWalkableCell(makeMap(), 5, 5)).toEqual({ x: 5, y: 5 });
  });

  it("memindahkan spawn dari footprint properti ke sel terdekat", () => {
    // Center blocked, its direct neighbours open.
    const safe = nearestWalkableCell(makeMap(["5,5"]), 5, 5);
    expect(safe).not.toBeNull();
    expect(Math.max(Math.abs(safe!.x - 5), Math.abs(safe!.y - 5))).toBe(1);
    // Deterministic: repeated calls agree.
    expect(nearestWalkableCell(makeMap(["5,5"]), 5, 5)).toEqual(safe);
  });

  it("tidak pernah mengembalikan sel air atau di luar peta", () => {
    const safe = nearestWalkableCell(makeMap(["5,5", "5,4", "4,5"], ["6,5", "5,6", "6,6"]), 5, 5);
    expect(safe).not.toBeNull();
    expect(safe!.x).toBeGreaterThanOrEqual(1);
    expect(safe!.y).toBeGreaterThanOrEqual(1);
    expect(safe!.x).toBeLessThanOrEqual(10);
    expect(safe!.y).toBeLessThanOrEqual(10);
  });

  it("menghormati minOpenNeighbours saat memilih spawn yang punya ruang gerak", () => {
    // (5,5) is open but every cardinal neighbour is blocked -> a bad spawn.
    const map = makeMap(["5,4", "5,6", "4,5", "6,5"]);
    const cramped = nearestWalkableCell(map, 5, 5, 8, 0);
    expect(cramped).toEqual({ x: 5, y: 5 });
    const roomy = nearestWalkableCell(map, 5, 5, 8, 2);
    expect(roomy).not.toEqual({ x: 5, y: 5 });
  });

  it("menerapkan validator tambahan (mis. footprint pemain)", () => {
    const safe = nearestWalkableCell(makeMap(), 5, 5, 8, 0, (x, y) => x === 5 && y === 5);
    expect(safe).toEqual({ x: 5, y: 5 });
    const rejected = nearestWalkableCell(makeMap(), 5, 5, 8, 0, () => false);
    expect(rejected).toBeNull();
  });

  it("mengembalikan null saat tidak ada sel aman dalam radius", () => {
    expect(nearestWalkableCell(makeMap(), 5, 5, 0, 0, () => false)).toBeNull();
  });
});