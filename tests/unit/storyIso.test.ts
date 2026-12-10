import { describe, expect, it } from "vitest";
import {
  STORY_ISO,
  createIsoProjection,
  gridToScreen,
  gridToWorldPosition,
  projectedBounds,
  screenDirectionToWorld,
  screenToGrid,
  screenToWorld,
  isoDepth,
  isoFacingForWorld,
  worldPositionToGrid,
  worldToScreen,
} from "@/game/scenes/story/storyIso";

const TILE = 32;
const proj = createIsoProjection(40, 30, TILE);

describe("storyIso projection — grid/world/screen transforms", () => {
  it("projects the grid origin to the projection origin", () => {
    const p = gridToScreen(proj, 0, 0);
    expect(p.x).toBeCloseTo(proj.originX);
    expect(p.y).toBeCloseTo(proj.originY);
  });

  it("uses the 2:1 diamond ratio for one grid step", () => {
    const p = gridToScreen(proj, 1, 0);
    expect(p.x - proj.originX).toBeCloseTo(STORY_ISO.tileW / 2);
    expect(p.y - proj.originY).toBeCloseTo(STORY_ISO.tileH / 2);
    const q = gridToScreen(proj, 0, 1);
    expect(q.x - proj.originX).toBeCloseTo(-STORY_ISO.tileW / 2);
    expect(q.y - proj.originY).toBeCloseTo(STORY_ISO.tileH / 2);
  });

  it("round-trips grid -> screen -> grid for positive, negative and boundary points", () => {
    const samples: Array<[number, number]> = [
      [0, 0],
      [1, 1],
      [39, 29],
      [-5, 7],
      [12.5, -3.25],
      [1000, -1000],
    ];
    for (const [gx, gy] of samples) {
      const s = gridToScreen(proj, gx, gy);
      const back = screenToGrid(proj, s.x, s.y);
      expect(back.gx).toBeCloseTo(gx, 6);
      expect(back.gy).toBeCloseTo(gy, 6);
    }
  });

  it("round-trips world pixels -> screen -> world pixels", () => {
    const samples: Array<[number, number]> = [
      [0, 0],
      [320, 320],
      [1280, 960],
      [-64, 128],
      [17.5, 999.9],
    ];
    for (const [wx, wy] of samples) {
      const s = worldToScreen(proj, wx, wy);
      const back = screenToWorld(proj, s.x, s.y);
      expect(back.x).toBeCloseTo(wx, 6);
      expect(back.y).toBeCloseTo(wy, 6);
    }
  });

  it("maps world pixels to grid tiles with the map tile size", () => {
    expect(worldPositionToGrid(TILE, 160, 96)).toEqual({ gx: 5, gy: 3 });
    expect(gridToWorldPosition(TILE, 5, 3)).toEqual({ x: 160, y: 96 });
    // world px at a tile centre → half-tile grid coordinate
    const centre = worldPositionToGrid(TILE, 160 + TILE / 2, 96 + TILE / 2);
    expect(centre).toEqual({ gx: 5.5, gy: 3.5 });
  });

  it("treats elevation as a pure vertical offset", () => {
    const flat = worldToScreen(proj, 320, 320);
    const raised = worldToScreen(proj, 320, 320, 30);
    expect(raised.x).toBeCloseTo(flat.x);
    expect(raised.y).toBeCloseTo(flat.y - 30);
  });

  it("produces a positive-sized bounds box that contains the whole diamond", () => {
    const bounds = projectedBounds(proj, 40, 30);
    expect(bounds.width).toBeGreaterThan(0);
    expect(bounds.height).toBeGreaterThan(0);
    for (const [gx, gy] of [
      [0, 0],
      [40, 0],
      [0, 30],
      [40, 30],
    ] as const) {
      const s = gridToScreen(proj, gx, gy);
      expect(s.x).toBeGreaterThanOrEqual(bounds.x);
      expect(s.x).toBeLessThanOrEqual(bounds.x + bounds.width);
      expect(s.y).toBeGreaterThanOrEqual(bounds.y);
      expect(s.y).toBeLessThanOrEqual(bounds.y + bounds.height);
    }
  });

  it("uses the projected baseline as depth, monotonic in gx+gy", () => {
    expect(isoDepth(proj, 0, 0)).toBeLessThan(isoDepth(proj, TILE, 0));
    expect(isoDepth(proj, TILE, 0)).toBeLessThan(isoDepth(proj, TILE, TILE));
  });
});

describe("storyIso — screen-relative input", () => {
  it("maps screen-up to a world up-left diagonal (up the screen)", () => {
    const dir = screenDirectionToWorld(0, -1);
    expect(Math.hypot(dir.x, dir.y)).toBeCloseTo(1);
    expect(dir.x).toBeLessThan(0);
    expect(dir.y).toBeLessThan(0);
    expect(dir.x).toBeCloseTo(dir.y);
  });

  it("maps screen-down to a world down-right diagonal", () => {
    const dir = screenDirectionToWorld(0, 1);
    expect(dir.x).toBeGreaterThan(0);
    expect(dir.y).toBeGreaterThan(0);
    expect(dir.x).toBeCloseTo(dir.y);
  });

  it("maps screen-right to a world (+x,-y) diagonal (straight right)", () => {
    const dir = screenDirectionToWorld(1, 0);
    expect(dir.x).toBeGreaterThan(0);
    expect(dir.y).toBeLessThan(0);
    expect(dir.x).toBeCloseTo(-dir.y, 6);
  });

  it("keeps every diagonal unit-length (no speed boost)", () => {
    for (const [x, y] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ] as const) {
      expect(Math.hypot(...Object.values(screenDirectionToWorld(x, y)))).toBeCloseTo(1, 6);
    }
  });

  it("returns zero for zero and non-finite input", () => {
    expect(screenDirectionToWorld(0, 0)).toEqual({ x: 0, y: 0 });
    expect(screenDirectionToWorld(Number.NaN, Number.POSITIVE_INFINITY)).toEqual({ x: 0, y: 0 });
  });

  it("derives a cardinal facing from a world direction", () => {
    expect(isoFacingForWorld(1, 0)).toBe("right");
    expect(isoFacingForWorld(-1, 0)).toBe("left");
    expect(isoFacingForWorld(0, 1)).toBe("down");
    expect(isoFacingForWorld(0, -1)).toBe("up");
    // Screen-up (world diagonal) reads as facing up.
    const up = screenDirectionToWorld(0, -1);
    expect(isoFacingForWorld(up.x, up.y)).toBe("up");
    // Perfect diagonal ties resolve to vertical for four-direction art.
    const right = screenDirectionToWorld(1, 0);
    expect(isoFacingForWorld(right.x, right.y)).toBe("up");
  });
});
