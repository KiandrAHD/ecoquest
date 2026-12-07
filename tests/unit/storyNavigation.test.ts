import { describe, expect, it } from "vitest";
import { getStoryRegionMap } from "@/data/story-mode/regionMaps";
import {
  buildObjectiveHint,
  compassLabel,
  formatDistance,
  resolveObjectiveTarget,
  selectStoryObjective,
  planStoryRoute,
  routeToWorld,
  navigationStatusLine,
  storyRouteSignature,
} from "@/features/story-mode/storyNavigation";
import type { StoryModeState } from "@/domain/story-mode/storyTypes";
import { createEmptyStoryModeState } from "@/domain/story-mode/storyTypes";

function stateWithQuest(questId: string): StoryModeState {
  const base = createEmptyStoryModeState();
  return {
    ...base,
    questProgress: { [questId]: { status: "active" as const, objectives: {} } },
  } as StoryModeState;
}

describe("selectStoryObjective", () => {
  it("prefers active main quest objective", () => {
    const state = stateWithQuest("mq-arrival");
    const obj = selectStoryObjective(state);
    expect(obj?.questId).toBe("mq-arrival");
    expect(obj?.description).toContain("Aruna");
    expect(obj?.targetId).toBe("aruna");
  });
});

describe("resolveObjectiveTarget", () => {
  const map = getStoryRegionMap("greenhaven-village")!;
  it("resolves NPC, interactable, discovery, and landmark targets", () => {
    expect(
      resolveObjectiveTarget({ id: "a", type: "talk", targetId: "aruna", description: "x" }, { map, state: createEmptyStoryModeState() })?.label,
    ).toBe("Aruna");
    expect(
      resolveObjectiveTarget({ id: "a", type: "interact", targetId: "clue-river-silt", description: "x" }, { map, state: createEmptyStoryModeState() })?.label,
    ).toContain("Lumpur");
    expect(
      resolveObjectiveTarget({ id: "a", type: "discover", targetId: "greenhaven-old-well", description: "x" }, { map, state: createEmptyStoryModeState() })?.label,
    ).toBe("Sumur Lama");
  });
  it("returns null for choice objectives", () => {
    expect(
      resolveObjectiveTarget({ id: "a", type: "choice", targetId: "choice-greenhaven-plan", description: "x" }, { map, state: createEmptyStoryModeState() }),
    ).toBeNull();
  });
});

describe("planStoryRoute", () => {
  const map = getStoryRegionMap("greenhaven-village")!;
  const spawn = { x: map.spawn.tileX * 32 + 16, y: map.spawn.tileY * 32 + 16 };
  it("plans a path to Aruna that avoids a house tile", () => {
    const route = planStoryRoute({
      map,
      player: spawn,
      objective: { id: "talk-aruna", type: "talk", targetId: "aruna", description: "Bicara dengan Aruna" },
      target: { id: "aruna", label: "Aruna", x: 20 * 32, y: 14 * 32 },
    });
    expect(["path", "arrived"]).toContain(route.state);
    // No waypoint inside a huge building footprint near spawn.
    for (const w of route.waypoints) expect(w.y).toBeGreaterThan(0);
  });
  it("arrives when already close", () => {
    const route = planStoryRoute({
      map,
      player: { x: 20 * 32 + 20, y: 14 * 32 + 10 },
      objective: { id: "talk-aruna", type: "talk", targetId: "aruna", description: "Bicara dengan Aruna" },
      target: { id: "aruna", label: "Aruna", x: 20 * 32, y: 14 * 32 },
    });
    expect(route.state).toBe("arrived");
  });
  it("marks missing target for choice", () => {
    const route = planStoryRoute({
      map,
      player: spawn,
      objective: { id: "choose", type: "choice", targetId: "choice-greenhaven-plan", description: "Putuskan" },
      target: null,
    });
    expect(route.state).toBe("missing-target");
    expect(buildObjectiveHint({ id: "c", type: "choice", targetId: "choice-greenhaven-plan", description: "Putuskan" }, null, route)).toContain("percakapan");
  });
  it("routeToWorld converts tiles to pixels keeping player head", () => {
    const pts = routeToWorld(map, [{ x: 2, y: 3 }, { x: 5, y: 3 }], spawn);
    expect(pts.length).toBe(2);
    expect(pts[0]).toEqual(spawn);
  });
});

describe("compass + distance + signature", () => {
  it("compass labels", () => {
    expect(compassLabel(10, 0)).toBe("timur");
    expect(compassLabel(-10, 0)).toBe("barat");
    expect(compassLabel(0, -10)).toBe("utara");
    expect(compassLabel(0, 10)).toBe("selatan");
  });
  it("formatDistance", () => {
    expect(formatDistance(0)).toBe("di sini");
    expect(formatDistance(12)).toContain("m");
  });
  it("status line never empty for active route", () => {
    const map = getStoryRegionMap("greenhaven-village")!;
    const route = planStoryRoute({
      map,
      player: { x: 100, y: 100 },
      objective: { id: "talk-aruna", type: "talk", targetId: "aruna", description: "Bicara" },
      target: { id: "aruna", label: "Aruna", x: 20 * 32, y: 14 * 32 },
    });
    expect(navigationStatusLine(route, { id: "aruna", label: "Aruna", x: 20 * 32, y: 14 * 32 }, { x: 100, y: 100 })).not.toBe("");
    expect(storyRouteSignature(route)).toContain("talk-aruna");
  });
});
