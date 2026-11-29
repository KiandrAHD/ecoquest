import { describe, expect, it } from "vitest";
import { getMissionDefinition } from "@/data/missionDefinitions";
import { createInitialProgression, startMission } from "@/engine/mission";
import { planQuestRoute, routeSignature, simplifyPath } from "@/game/systems/navigation/QuestNavigator";
import { findGridPath } from "@/game/systems/navigation/gridAStar";
import type { QuestNavigationInput } from "@/game/systems/navigation/navigationTypes";

const definition = getMissionDefinition("save-our-river")!;
const active = startMission(createInitialProgression([definition]).missions[definition.id]);

/** Grid 8x8 terbuka, hotspot "clue-drain" di (4,4) yang menempati tile terblokir. */
function makeInput(overrides: Partial<QuestNavigationInput> = {}): QuestNavigationInput {
  const blocked = new Set(["4,4"]);
  const walk = (point: { x: number; y: number }): boolean => {
    if (point.x < 0 || point.y < 0 || point.x > 7 || point.y > 7) return false;
    return !blocked.has(`${point.x},${point.y}`);
  };
  return {
    definition,
    progress: active,
    hotspots: [{ id: "clue-drain", label: "Saluran air", x: 256, y: 128 }],
    start: { x: 1, y: 1 },
    findPath: (start, goal) => findGridPath(start, goal, { width: 8, height: 8, isWalkable: walk }),
    toScreen: (point) => ({ x: point.x * 64, y: point.y * 32 }),
    toGrid: (x, y) => ({ x: Math.round(x / 64), y: Math.round(y / 32) }),
    isWalkable: walk,
    bounds: { cols: 8, rows: 8 },
    ...overrides,
  };
}

describe("planQuestRoute", () => {
  it("membuat rute menuju objective aktif", () => {
    const route = planQuestRoute(makeInput());
    expect(route?.objectiveId).toBe("clue-drain");
    expect(route?.state).toBe("path");
    expect(route?.waypoints.length).toBeGreaterThan(0);
    expect(route?.target).toEqual({ x: 256, y: 128 });
    expect(route?.distanceTiles).toBeGreaterThan(0);
  });

  it("mengarah ke tile tetangga saat hotspot menempati tile terblokir", () => {
    const route = planQuestRoute(makeInput());
    const last = route!.waypoints.at(-1)!;
    const lastGrid = { x: Math.round(last.x / 64), y: Math.round(last.y / 32) };
    expect(lastGrid).not.toEqual({ x: 4, y: 4 });
    expect(Math.abs(lastGrid.x - 4) + Math.abs(lastGrid.y - 4)).toBeLessThanOrEqual(2);
  });

  it("menandai rute tidak terjangkau tanpa membuat jalur palsu", () => {
    const input = makeInput({
      isWalkable: (point) => point.x < 3 && point.y < 8 && point.x >= 0 && point.y >= 0,
      findPath: (start, goal) => findGridPath(start, goal, {
        width: 8,
        height: 8,
        isWalkable: (point) => point.x < 3 && point.y < 8 && point.x >= 0 && point.y >= 0,
      }),
    });
    const route = planQuestRoute(input);
    expect(route?.state).toBe("unreachable");
    expect(route?.waypoints).toEqual([]);
    expect(route?.reason).toBeTruthy();
  });

  it("menandai hotspot yang tidak ada di distrik", () => {
    const route = planQuestRoute(makeInput({ hotspots: [] }));
    expect(route?.state).toBe("missing-hotspot");
    expect(route?.hotspotId).toBeNull();
  });

  it("mengembalikan null saat tidak ada objective aktif", () => {
    const route = planQuestRoute(makeInput({ progress: { ...active, status: "completed" } }));
    expect(route).toBeNull();
  });

  it("routeSignature stabil untuk rute yang sama", () => {
    const a = planQuestRoute(makeInput());
    const b = planQuestRoute(makeInput());
    expect(routeSignature(a)).toBe(routeSignature(b));
  });
});

describe("simplifyPath", () => {
  it("membuang titik segaris tetapi mempertahankan ujung", () => {
    const simplified = simplifyPath([
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 2, y: 0 },
      { x: 2, y: 1 },
    ]);
    expect(simplified).toEqual([
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      { x: 2, y: 1 },
    ]);
  });
});
