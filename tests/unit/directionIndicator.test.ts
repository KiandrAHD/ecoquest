import { describe, expect, it } from "vitest";
import { computeDirectionIndicator, isWithinView } from "@/game/systems/navigation/directionIndicator";

const view = { x: 100, y: 200, width: 800, height: 500 };

describe("quest direction indicator", () => {
  it("does not draw off-screen indicator while target is visible", () => {
    expect(isWithinView({ x: 500, y: 450 }, view)).toBe(true);
    expect(computeDirectionIndicator({ x: 500, y: 450 }, view)).toBeNull();
  });

  it("pins an off-screen target to viewport edge and points right", () => {
    const indicator = computeDirectionIndicator({ x: 1300, y: 450 }, view)!;
    expect(indicator.x).toBe(844);
    expect(indicator.y).toBe(450);
    expect(indicator.angle).toBeCloseTo(0);
  });

  it("keeps correct direction after camera movement", () => {
    const target = { x: 1300, y: 900 };
    const initial = computeDirectionIndicator(target, view)!;
    const movedView = { ...view, x: 500, y: 500 };
    const moved = computeDirectionIndicator(target, movedView)!;

    expect(initial.angle).toBeGreaterThan(0);
    expect(moved.angle).toBeGreaterThan(0);
    expect(moved.x).toBeGreaterThan(movedView.x + movedView.width / 2);
    expect(moved.y).toBeGreaterThan(movedView.y + movedView.height / 2);
  });

  it("shows a marker once in view and an edge arrow (same angle) when zoomed out", () => {
    const target = { x: 1200, y: 325 };
    const zoomedOut = computeDirectionIndicator(target, { ...view, width: 1200, height: 750 });
    const zoomedIn = computeDirectionIndicator(target, { ...view, width: 400, height: 250 });
    expect(zoomedOut).toBeNull();
    expect(zoomedIn?.angle).toBeCloseTo(0);
    expect(zoomedIn?.x).toBe(444);
  });
});
