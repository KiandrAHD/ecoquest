import { describe, expect, it } from "vitest";
import {
  cameraZoomFor,
  canStandAt,
  depthFor,
  normalizeMoveInput,
} from "@/game/scenes/story/storyGeometry";

describe("2.5D story movement/facing", () => {
  it("maps 8-way input to a unit vector and the dominant cardinal facing", () => {
    expect(normalizeMoveInput(1, 0, "down")).toEqual({ x: 1, y: 0, facing: "right" });
    expect(normalizeMoveInput(-1, 0, "down")).toEqual({ x: -1, y: 0, facing: "left" });
    expect(normalizeMoveInput(0, 1, "up")).toEqual({ x: 0, y: 1, facing: "down" });
    expect(normalizeMoveInput(0, -1, "down")).toEqual({ x: 0, y: -1, facing: "up" });
  });

  it("maps diagonals to the dominant axis (nearest cardinal)", () => {
    // Shallow up-right: horizontal dominates.
    expect(normalizeMoveInput(1.5, -1, "down").facing).toBe("right");
    // Shallow up-left.
    expect(normalizeMoveInput(-1.5, -1, "down").facing).toBe("left");
    // Steep down-right: vertical dominates.
    expect(normalizeMoveInput(0.3, 1, "up").facing).toBe("down");
  });

  it("keeps a unit length for diagonals (equal speed on every axis)", () => {
    const move = normalizeMoveInput(1, 1, "down");
    expect(Math.hypot(move.x, move.y)).toBeCloseTo(1, 5);
  });

  it("returns zero with a null facing when there is no input", () => {
    expect(normalizeMoveInput(0, 0, "left")).toEqual({ x: 0, y: 0, facing: null });
  });

  it("keeps the previous facing when the implied facing is unchanged", () => {
    expect(normalizeMoveInput(1, 0, "right").facing).toBeNull();
  });
});

describe("2.5D depth + collision separation", () => {
  it("sorts actors by foot-point Y", () => {
    expect(depthFor(100)).toBeLessThan(depthFor(160));
    expect(depthFor(160)).toBeGreaterThan(depthFor(100));
  });

  it("blocks a footprint that overlaps a blocker box", () => {
    const blockers = [{ x: 32, y: 32, w: 32, h: 32 }];
    // Fully inside the blocker.
    expect(canStandAt(48, 40, { halfWidth: 8, halfHeight: 6 }, 200, 200, blockers)).toBe(false);
    // Clear of the blocker.
    expect(canStandAt(10, 10, { halfWidth: 8, halfHeight: 6 }, 200, 200, blockers)).toBe(true);
  });

  it("keeps the player inside the map bounds", () => {
    expect(canStandAt(2, 10, { halfWidth: 8, halfHeight: 6 }, 200, 200, [])).toBe(false);
    expect(canStandAt(198, 10, { halfWidth: 8, halfHeight: 6 }, 200, 200, [])).toBe(false);
    expect(canStandAt(100, 100, { halfWidth: 8, halfHeight: 6 }, 200, 200, [])).toBe(true);
  });
});

describe("2.5D camera", () => {
  it("clamps zoom within readable bounds across viewports", () => {
    const small = cameraZoomFor(360, 800);
    const large = cameraZoomFor(1920, 1080);
    expect(small).toBeGreaterThanOrEqual(0.72);
    expect(large).toBeLessThanOrEqual(1.25);
    for (const [w, h] of [
      [1920, 1080],
      [1366, 768],
      [768, 1024],
      [360, 800],
      [390, 844],
      [412, 915],
    ] as const) {
      const zoom = cameraZoomFor(w, h);
      expect(Number.isFinite(zoom)).toBe(true);
      expect(zoom).toBeGreaterThanOrEqual(0.72);
      expect(zoom).toBeLessThanOrEqual(1.25);
    }
  });
});
