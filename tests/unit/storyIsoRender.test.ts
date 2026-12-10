import { describe, expect, it } from "vitest";
import {
  STORY_ISO,
  createIsoProjection,
  screenDirectionToWorld,
  worldDirectionScreenScale,
  worldToScreen,
} from "@/game/scenes/story/storyIso";
import {
  drawStoryProp,
  storyBlockFoot,
  storyPropFoot,
  storyTileKindAt,
  storyTileScreen,
} from "@/game/scenes/story/storyIsoRender";
import { getStoryRegionMap, STORY_REGION_MAPS } from "@/data/story-mode/regionMaps";
import { isWaterTile, makeTileWalkable, storyCollisionPixels } from "@/data/story-mode/storyMapCollision";

/** Minimal Graphics recorder: only the calls the iso painter uses. */
function recorder(): { calls: string[]; g: never } {
  const calls: string[] = [];
  const handler: ProxyHandler<Record<string, unknown>> = {
    get: (_target, prop: string) => {
      if (prop === "then") return undefined;
      return (..._args: unknown[]) => {
        calls.push(prop);
        return proxy;
      };
    },
  };
  const proxy = new Proxy({}, handler) as never;
  return { calls, g: proxy };
}

const TILE = 32;

describe("story iso render — tile classification", () => {
  const greenhaven = getStoryRegionMap("greenhaven-village")!;

  it("classifies water, bridge, path and wall tiles from the logical map", () => {
    // Greenhaven river band spans y 24..27, x 2..37; the bridge cuts 19..21.
    expect(storyTileKindAt(greenhaven, 10, 25)).toBe("water");
    expect(storyTileKindAt(greenhaven, 20, 25)).toBe("bridge");
    expect(storyTileKindAt(greenhaven, 0, 5)).toBe("wall");
    // Authored dirt path (tiles): rect(2, 11, 36, 1) and rect(8, 15, 24, 1).
    expect(storyTileKindAt(greenhaven, 3, 11)).toBe("path");
    expect(storyTileKindAt(greenhaven, 10, 15)).toBe("path");
    expect(storyTileKindAt(greenhaven, 33, 4)).toBe("grass");
  });

  it("never reports water on a tile the collision model says is walkable", () => {
    const walkable = makeTileWalkable(greenhaven);
    for (let y = 0; y < greenhaven.rows; y += 1) {
      for (let x = 0; x < greenhaven.cols; x += 1) {
        if (storyTileKindAt(greenhaven, x, y) !== "water") continue;
        expect(isWaterTile(greenhaven, x, y), `${x},${y}`).toBe(true);
        expect(walkable(x, y), `${x},${y}`).toBe(false);
      }
    }
  });
});

describe("story iso render — anchors", () => {
  const proj = createIsoProjection(40, 30, TILE);

  it("puts a tile centre on the projected diamond centre", () => {
    const centre = storyTileScreen(proj, 0, 0);
    const origin = worldToScreen(proj, TILE / 2, TILE / 2);
    expect(centre.x).toBeCloseTo(origin.x);
    expect(centre.y).toBeCloseTo(origin.y);
  });

  it("anchors a prop foot at the bottom vertex of its footprint", () => {
    const prop = { kind: "tree-large" as const, x: 4, y: 6, w: 2, h: 2 };
    const foot = storyPropFoot(proj, prop);
    const expected = worldToScreen(proj, (prop.x + 1) * TILE, (prop.y + 1) * TILE);
    expect(foot.x).toBeCloseTo(expected.x);
    expect(foot.y).toBeCloseTo(expected.y);
  });

  it("keeps the footprint bottom monotonic in gx+gy for depth sorting", () => {
    const a = storyBlockFoot(proj, { x: 0, y: 0, w: 1, h: 1, kind: "tree" });
    const b = storyBlockFoot(proj, { x: 1, y: 0, w: 1, h: 1, kind: "tree" });
    const c = storyBlockFoot(proj, { x: 1, y: 1, w: 1, h: 1, kind: "tree" });
    expect(a.y).toBeLessThan(b.y);
    expect(b.y).toBeLessThan(c.y);
  });
});

describe("story iso render — props draw without throwing", () => {
  const proj = createIsoProjection(40, 30, TILE);

  it("draws every authored prop kind used by the six regions", () => {
    const kinds = new Set<string>();
    for (const map of STORY_REGION_MAPS) for (const prop of map.props) kinds.add(prop.kind);
    expect(kinds.size).toBeGreaterThan(20);
    for (const map of STORY_REGION_MAPS) {
      for (const prop of map.props) {
        const { calls, g } = recorder();
        expect(() => drawStoryProp(g, prop, proj, map.palette.accent), prop.kind).not.toThrow();
        expect(calls.length, prop.kind).toBeGreaterThan(0);
      }
    }
  });

  it("reuses Campaign tile metrics", () => {
    expect(STORY_ISO.tileW).toBe(64);
    expect(STORY_ISO.tileH).toBe(32);
    expect(proj.tileW).toBe(64);
    expect(proj.tileH).toBe(32);
  });
});

describe("story iso — screen-constant walking speed", () => {
  const projectedLength = (world: { x: number; y: number }): number =>
    Math.hypot(world.x - world.y, (world.x + world.y) / 2);

  it("normalizes the projected length of a unit world direction", () => {
    for (const [sx, sy] of [
      [0, -1],
      [0, 1],
      [1, 0],
      [-1, 0],
      [1, 1],
      [-1, 1],
    ] as const) {
      const world = screenDirectionToWorld(sx, sy);
      const scale = worldDirectionScreenScale(world.x, world.y);
      // Dividing the world step by `scale` cancels the projection stretch.
      expect(projectedLength(world) / scale).toBeCloseTo(1, 6);
    }
  });

  it("gives every screen direction the same on-screen speed", () => {
    const speeds = [
      [0, -1],
      [0, 1],
      [1, 0],
      [-1, 0],
      [1, 1],
      [-1, 1],
    ].map(([sx, sy]) => {
      const world = screenDirectionToWorld(sx, sy);
      return projectedLength(world) / worldDirectionScreenScale(world.x, world.y);
    });
    for (const speed of speeds) expect(speed).toBeCloseTo(speeds[0], 6);
  });

  it("returns 0 for a zero direction so callers can guard the divide", () => {
    expect(worldDirectionScreenScale(0, 0)).toBe(0);
  });
});

describe("story iso render — collision stays authoritative", () => {
  it("does not change the collision pixel set for any region", () => {
    for (const map of STORY_REGION_MAPS) {
      const before = storyCollisionPixels(map).length;
      for (const prop of map.props) {
        const { g } = recorder();
        drawStoryProp(g, prop, createIsoProjection(map.cols, map.rows, map.tileSize), map.palette.accent);
      }
      expect(storyCollisionPixels(map).length, map.regionId).toBe(before);
    }
  });
});
