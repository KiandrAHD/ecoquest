import { describe, expect, it } from "vitest";
import {
  blockCoversTile,
  makeTileWalkable,
  nearestWalkableTile,
  propCollisionBoxes,
  storyCollisionBlocks,
  storyTileWalkable,
} from "@/data/story-mode/storyMapCollision";
import { getStoryRegionMap } from "@/data/story-mode/regionMaps";
import { canStandAt } from "@/game/scenes/story/storyGeometry";
import { storyCollisionPixels } from "@/data/story-mode/storyMapCollision";

const FOOT = { halfWidth: 10, halfHeight: 7 };

describe("storyMapCollision authoritative model", () => {
  it("house prop blocks its base footprint", () => {
    const boxes = propCollisionBoxes({ kind: "house-small", x: 10, y: 10, w: 3, h: 3 });
    expect(boxes).toHaveLength(1);
    expect(blockCoversTile(boxes, 10, 9)).toBe(true);
    expect(blockCoversTile(boxes, 11, 9)).toBe(true);
    expect(blockCoversTile(boxes, 10, 7)).toBe(false); // roof overhang does not collide
  });

  it("tree trunk blocks at base row only, canopy does not huge-block", () => {
    const boxes = propCollisionBoxes({ kind: "tree-large", x: 20, y: 20 });
    expect(boxes).toEqual([{ x: 20, y: 20, w: 1, h: 1, kind: "tree" }]);
  });

  it("flowers and garden beds never block; crate/barrel/bench/lamp/sign/board do", () => {
    expect(propCollisionBoxes({ kind: "flowers", x: 5, y: 5 })).toEqual([]);
    expect(propCollisionBoxes({ kind: "garden-bed", x: 5, y: 5, w: 3, h: 2 })).toEqual([]);
    expect(propCollisionBoxes({ kind: "crate", x: 5, y: 5 })).toHaveLength(1);
    expect(propCollisionBoxes({ kind: "barrel", x: 5, y: 5 })).toHaveLength(1);
    expect(propCollisionBoxes({ kind: "bench", x: 5, y: 5 })).toHaveLength(1);
    expect(propCollisionBoxes({ kind: "lamp", x: 5, y: 5 })).toHaveLength(1);
    expect(propCollisionBoxes({ kind: "sign", x: 5, y: 5 })).toHaveLength(1);
    expect(propCollisionBoxes({ kind: "board", x: 5, y: 5 })).toHaveLength(1);
  });

  it("fence blocks, closed gate blocks, open gate (collide:false) does not", () => {
    expect(propCollisionBoxes({ kind: "fence", x: 7, y: 7 })).toHaveLength(1);
    expect(propCollisionBoxes({ kind: "gate", x: 8, y: 7 })).toHaveLength(1);
    expect(propCollisionBoxes({ kind: "gate", x: 8, y: 7, collide: false })).toEqual([]);
    expect(propCollisionBoxes({ kind: "gate", x: 8, y: 7, collide: true })).toHaveLength(1);
  });

  it("stall, well, rock-cluster, solar panel block their bases", () => {
    expect(propCollisionBoxes({ kind: "stall", x: 3, y: 6, w: 2, h: 2 })[0]).toMatchObject({ w: 2, h: 2 });
    expect(propCollisionBoxes({ kind: "well", x: 3, y: 6, w: 2, h: 2 })[0]).toMatchObject({ w: 2, h: 2 });
    expect(propCollisionBoxes({ kind: "rock-cluster", x: 3, y: 6 })[0].kind).toBe("rock");
    expect(propCollisionBoxes({ kind: "solar-panel", x: 3, y: 6, w: 4, h: 2 })[0]).toMatchObject({ w: 4, h: 2 });
  });

  it("authored tree blocks shrink to trunk tile", () => {
    const map = getStoryRegionMap("greenhaven-village")!;
    const blocks = storyCollisionBlocks(map);
    const treeTiles = blocks.filter((b) => b.kind === "tree");
    // Greenhaven authored tree blockers collapse to single trunk tiles.
    expect(treeTiles.every((t) => t.w === 1 && t.h === 1)).toBe(true);
  });

  it("water blocks, bridge permits, navigation and pixels agree (smoke)", () => {
    const map = getStoryRegionMap("greenhaven-village")!;
    const walkable = makeTileWalkable(map);
    // Water band rows 24..27, bridge at x19..21 y23..27.
    expect(storyTileWalkable(map, 10, 25)).toBe(false);
    expect(walkable(20, 25)).toBe(true);
    // pixel movement agrees: foot box over water-only tile is blocked via pixels? water not in pixel colliders
    const pixels = storyCollisionPixels(map);
    // inside a building prop area is blocked
    const arunaPixels = 3 * 32;
    const arunaY = 7 * 32;
    const inside = pixels.some((p) => arunaPixels >= p.x && arunaPixels < p.x + p.w && arunaY >= p.y && arunaY < p.y + p.h);
    expect(inside).toBe(true);
    expect(canStandAt(arunaPixels + 16, arunaY + 16, FOOT, map.cols * 32, map.rows * 32, pixels)).toBe(false);
  });

  it("nearestWalkableTile resolves a solid target to a nearby walkable tile", () => {
    const map = getStoryRegionMap("greenhaven-village")!;
    const found = nearestWalkableTile(map, 34, 13, 4);
    expect(found).not.toBeNull();
    expect(storyTileWalkable(map, found!.x, found!.y)).toBe(true);
  });
});

describe("collision corner / narrow gaps", () => {
  it("axis-separated sliding is provided by canStandAt contract", () => {
    const blockers = [
      { x: 96, y: 96, w: 32, h: 32 },
    ];
    // Diagonal corner: x-only move would clip, so scene applies per-axis.
    expect(canStandAt(96, 96, FOOT, 640, 480, blockers)).toBe(false);
    expect(canStandAt(80, 116, FOOT, 640, 480, blockers)).toBe(true);
  });
});
