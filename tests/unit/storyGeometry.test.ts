import { describe, expect, it } from "vitest";
import {
  cameraZoomFor,
  canStandAt,
  depthFor,
  footprintAt,
  normalizeMoveInput,
} from "@/game/scenes/story/storyGeometry";

const FOOT = { halfWidth: 10, halfHeight: 7 };
const MAP = { width: 640, height: 480 };

describe("Story Mode geometry helpers", () => {
  it("normalizes diagonal input to unit length and reports facing", () => {
    const diagonal = normalizeMoveInput(1, 1, "up");
    expect(Math.hypot(diagonal.x, diagonal.y)).toBeCloseTo(1);
    expect(diagonal.facing).toBe("down");

    const rightward = normalizeMoveInput(1, 0.2, "down");
    expect(rightward.facing).toBe("right");
    expect(Math.hypot(rightward.x, rightward.y)).toBeCloseTo(1);
  });

  it("keeps facing when input is idle and ignores non-finite values", () => {
    expect(normalizeMoveInput(0, 0, "left")).toEqual({ x: 0, y: 0, facing: null });
    expect(normalizeMoveInput(Number.NaN, Number.POSITIVE_INFINITY, "left").facing).toBeNull();
  });

  it("builds a centered foot box", () => {
    expect(footprintAt(100, 50, 10, 7)).toEqual({ x: 90, y: 43, w: 20, h: 14 });
  });

  it("blocks out-of-bounds movement on every edge", () => {
    expect(canStandAt(5, 50, FOOT, MAP.width, MAP.height, [])).toBe(false);
    expect(canStandAt(MAP.width - 5, 50, FOOT, MAP.width, MAP.height, [])).toBe(false);
    expect(canStandAt(50, 5, FOOT, MAP.width, MAP.height, [])).toBe(false);
    expect(canStandAt(50, MAP.height - 5, FOOT, MAP.width, MAP.height, [])).toBe(false);
    expect(canStandAt(50, 50, FOOT, MAP.width, MAP.height, [])).toBe(true);
  });

  it("blocks overlap with a solid and allows standing beside it", () => {
    const blockers = [{ x: 100, y: 100, w: 32, h: 32 }];
    expect(canStandAt(116, 116, FOOT, MAP.width, MAP.height, blockers)).toBe(false);
    expect(canStandAt(116, 140, FOOT, MAP.width, MAP.height, blockers)).toBe(true);
    expect(canStandAt(80, 116, FOOT, MAP.width, MAP.height, blockers)).toBe(true);
  });

  it("uses the foot point for depth ordering", () => {
    expect(depthFor(120)).toBe(120);
    expect(depthFor(120)).toBeLessThan(depthFor(140));
  });

  it("clamps camera zoom to a usable range", () => {
    expect(cameraZoomFor(360, 800)).toBeGreaterThanOrEqual(0.72);
    expect(cameraZoomFor(1920, 1080)).toBeLessThanOrEqual(1.25);
    expect(cameraZoomFor(Number.NaN, 1080)).toBe(1);
  });
});