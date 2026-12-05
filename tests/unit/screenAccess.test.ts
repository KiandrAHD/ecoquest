import { describe, expect, it } from "vitest";
import { allMissionsCompleted, isMissionAccessible, screenFallback } from "@/app/screenAccess";
import { createDefaultDomainState } from "@/services/storage/gameSave";
import { MISSION_DEFINITIONS } from "@/data/missionDefinitions";
import type { GameDomainState } from "@/domain/types";

function completeAllMissions(): GameDomainState {
  const base = createDefaultDomainState();
  const missions = { ...base.progression.missions };
  for (const definition of MISSION_DEFINITIONS) {
    missions[definition.id] = { ...missions[definition.id], status: "completed" };
  }
  return { ...base, progression: { missions } };
}

describe("screen access policy", () => {
  it("rejects a locked mission", () => {
    const state = createDefaultDomainState();
    expect(isMissionAccessible(state, "circular-city")).toBe(false);
    expect(isMissionAccessible(state, "save-our-river")).toBe(true);
    expect(isMissionAccessible(state, null)).toBe(false);
  });

  it("falls back to the world map when a locked mission is requested", () => {
    const state = createDefaultDomainState();
    expect(screenFallback("game-prototype", state, "power-the-future")).toBe("world-map");
    expect(screenFallback("game-prototype", state, "save-our-river")).toBe("game-prototype");
  });

  it("blocks the post-test until every mission is complete", () => {
    const initial = createDefaultDomainState();
    expect(allMissionsCompleted(initial)).toBe(false);
    expect(screenFallback("post-test", initial, null)).toBe("world-map");

    const finished = completeAllMissions();
    expect(allMissionsCompleted(finished)).toBe(true);
    expect(screenFallback("post-test", finished, null)).toBe("post-test");
  });

  it("never gates screens that carry no progression requirement", () => {
    const state = createDefaultDomainState();
    for (const screen of ["landing", "menu", "how-to-play", "world-map", "district-detail", "mission-select", "learning-report"] as const) {
      expect(screenFallback(screen, state, null)).toBe(screen);
    }
  });

  it("allows the district mission page for an accessible, matching mission", () => {
    const state = createDefaultDomainState();
    expect(screenFallback("district-mission", state, "save-our-river", "river")).toBe("district-mission");
  });

  it("rejects a district mission page when the mission is locked", () => {
    const state = createDefaultDomainState();
    expect(screenFallback("district-mission", state, "circular-city", "waste")).toBe("world-map");
  });

  it("rejects a district mission page when the mission belongs to another district", () => {
    const state = createDefaultDomainState();
    // River is unlocked, but its page must never host the market mission.
    expect(screenFallback("district-mission", state, "zero-waste-neighborhood", "river")).toBe("world-map");
    // A missing district selection is also a mismatch.
    expect(screenFallback("district-mission", state, "save-our-river", null)).toBe("world-map");
  });
});
