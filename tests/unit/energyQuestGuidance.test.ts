import { describe, expect, it } from "vitest";
import { buildMissionMap, getMissionWorld } from "@/game/config/missionWorldRegistry";
import { getMissionDefinition } from "@/data/missionDefinitions";
import { createInitialProgression, startMission, transitionObjective } from "@/engine/mission";
import { ISO, isoToScreen } from "@/game/art/iso";
import { findGridPath } from "@/game/systems/navigation/gridAStar";
import { planQuestRoute } from "@/game/systems/navigation/QuestNavigator";
import { nearestWalkableCell } from "@/game/systems/navigation/walkability";
import type Phaser from "phaser";

function fakeGraphics(): unknown {
  const values: Record<string, unknown> = {};
  const proxy: unknown = new Proxy(values, {
    get(target, prop) {
      if (prop in target) return target[prop];
      const chain = () => proxy;
      target[prop as string] = chain;
      return chain;
    },
    set(target, prop, value) { target[prop as string] = value; return true; },
  });
  return proxy;
}

function fakeScene(): Phaser.Scene {
  return { add: { graphics: () => fakeGraphics(), text: () => fakeGraphics() } } as unknown as Phaser.Scene;
}

function energyNavigation() {
  const missionId = "power-the-future" as const;
  const entry = getMissionWorld(missionId);
  const map = buildMissionMap(missionId);
  const level = entry.buildLevel(fakeScene(), map);
  const definition = getMissionDefinition(missionId)!;
  const spawnGrid = screenToGrid(level.spawn.x, level.spawn.y, entry.origin);
  const start = nearestWalkableCell(map, spawnGrid.gx, spawnGrid.gy, 8, 2)!;

  const routeFor = (progress: ReturnType<typeof startMission>) =>
    planQuestRoute({
      definition,
      progress,
      hotspots: level.hotspots.map((hotspot) => ({
        id: hotspot.id,
        label: hotspot.label,
        x: hotspot.x,
        y: hotspot.y,
        radius: hotspot.radius,
      })),
      start,
      findPath: (from, to) => findGridPath(from, to, {
        width: entry.grid.cols,
        height: entry.grid.rows,
        allowDiagonal: false,
        isWalkable: (point) => map.isWalkable(point.x, point.y),
      }),
      toScreen: (point) => isoToScreen(point.x, point.y, entry.origin),
      toGrid: (x, y) => {
        const point = screenToGrid(x, y, entry.origin);
        return { x: Math.round(point.gx), y: Math.round(point.gy) };
      },
      isWalkable: (point) => map.isWalkable(point.x, point.y),
      bounds: entry.grid,
    });

  return { definition, level, start, routeFor };
}

function screenToGrid(x: number, y: number, origin: { x: number; y: number }) {
  const a = (x - origin.x) / (ISO.tileW / 2);
  const b = (y - origin.y + ISO.elevationStep) / (ISO.tileH / 2);
  return { gx: (a + b) / 2, gy: (b - a) / 2 };
}

function complete(progress: ReturnType<typeof startMission>, objectiveId: string) {
  return transitionObjective(transitionObjective(progress, objectiveId, "in-progress"), objectiveId, "completed");
}

describe("Mission 05 quest guidance", () => {
  it("maps each Energy objective to one matching hotspot", () => {
    const { definition, level } = energyNavigation();
    expect(definition.objectives.map((objective) => objective.id)).toEqual([
      "energy-grid",
      "energy-solar",
      "energy-household",
    ]);
    expect(level.hotspots.map((hotspot) => hotspot.id)).toEqual(definition.objectives.map((objective) => objective.id));

    const [grid, solar, household] = level.hotspots;
    expect(grid).toMatchObject({ id: "energy-grid", type: "clue", label: "Jaringan listrik" });
    expect(solar).toMatchObject({ id: "energy-solar", type: "knowledge", label: "Panel energi terbarukan" });
    expect(household).toMatchObject({ id: "energy-household", type: "npc", label: "Bu Ratna (warga Distrik Energi)" });
    expect(new Set(level.hotspots.map((hotspot) => `${hotspot.x},${hotspot.y}`)).size).toBe(3);
  });

  it("creates walkable paths and moves waypoint after every completion", () => {
    const { definition, start, routeFor } = energyNavigation();
    expect(start).toEqual({ x: 16, y: 18 });

    let progress = startMission(createInitialProgression([definition]).missions[definition.id]);
    const grid = routeFor(progress);
    expect(grid).toMatchObject({ objectiveId: "energy-grid", hotspotId: "energy-grid", state: "path" });
    expect(grid?.waypoints.length).toBeGreaterThan(1);

    progress = complete(progress, "energy-grid");
    const solar = routeFor(progress);
    expect(solar).toMatchObject({ objectiveId: "energy-solar", hotspotId: "energy-solar", state: "path" });
    expect(solar?.target).not.toEqual(grid?.target);

    progress = complete(progress, "energy-solar");
    const household = routeFor(progress);
    expect(household).toMatchObject({ objectiveId: "energy-household", hotspotId: "energy-household", state: "path" });
    expect(household?.target).not.toEqual(solar?.target);

    progress = complete(progress, "energy-household");
    expect(routeFor(progress)).toBeNull();
  });

  it("never routes to an already completed Energy objective after reload state", () => {
    const { definition, routeFor } = energyNavigation();
    let resumed = startMission(createInitialProgression([definition]).missions[definition.id]);
    resumed = complete(resumed, "energy-grid");

    const route = routeFor(resumed);
    expect(route?.objectiveId).toBe("energy-solar");
    expect(route?.hotspotId).not.toBe("energy-grid");
  });
});
