import { describe, expect, it } from "vitest";
import {
  DISTRICTS,
  canOpenDistrictMission,
  getDistrictById,
  getDistrictStatus,
  missionBelongsToDistrict,
} from "@/data/districts";
import { MISSIONS, getMission } from "@/data/missions";
import { MISSION_DEFINITIONS, getMissionDefinition } from "@/data/missionDefinitions";
import { DISTRICT_PAGE_CONFIG } from "@/features/districts/districtPageConfig";
import { allMissionWorlds, getMissionWorld } from "@/game/config/missionWorldRegistry";
import { createDefaultDomainState } from "@/services/storage/gameSave";
import { startMission } from "@/engine/mission";
import type { MissionId } from "@/types";

describe("six district mission registry", () => {
  it("has exactly six districts with exactly one primary mission each", () => {
    expect(DISTRICTS).toHaveLength(6);
    const missionIds = DISTRICTS.map((district) => district.missionId);
    expect(missionIds).not.toContain(null);
    expect(new Set(missionIds).size).toBe(6);
  });

  it("links every district to its own mission, both ways", () => {
    for (const district of DISTRICTS) {
      const missionId = district.missionId as MissionId;
      expect(missionBelongsToDistrict(district.id, missionId)).toBe(true);
      expect(getMission(missionId)?.districtId).toBe(district.id);
      expect(getMissionWorld(missionId).districtId).toBe(district.id);
      expect(DISTRICT_PAGE_CONFIG[district.id].missionId).toBe(missionId);
    }
  });

  it("keeps one summary and one definition per mission", () => {
    expect(MISSIONS).toHaveLength(6);
    expect(MISSION_DEFINITIONS).toHaveLength(6);
    for (const district of DISTRICTS) {
      const matches = MISSION_DEFINITIONS.filter((definition) => definition.id === district.missionId);
      expect(matches).toHaveLength(1);
    }
  });

  it("routes every mission to its own distinct world entry", () => {
    const worlds = allMissionWorlds();
    expect(worlds).toHaveLength(6);
    // Distinct worlds: unique grid sizes + unique level builders per mission.
    expect(new Set(worlds.map((world) => `${world.grid.cols}x${world.grid.rows}`)).size).toBe(6);
    expect(new Set(worlds.map((world) => world.buildLevel)).size).toBe(6);
    expect(new Set(worlds.map((world) => world.buildMap)).size).toBe(6);
  });

  it("keeps gameplay hotspot ids aligned with mission objective ids", () => {
    for (const district of DISTRICTS) {
      const missionId = district.missionId as MissionId;
      const definition = getMissionDefinition(missionId)!;
      const hotspotIds = getMissionWorld(missionId).objectiveIds;
      expect([...hotspotIds].sort()).toEqual(definition.objectives.map((objective) => objective.id).sort());
    }
  });

  it("rejects a district/mission mismatch", () => {
    expect(missionBelongsToDistrict("river", "circular-city")).toBe(false);
    expect(missionBelongsToDistrict("river", null)).toBe(false);
    expect(missionBelongsToDistrict(null, "save-our-river")).toBe(false);
    // Unknown mission ids never resolve to a district.
    expect(getMissionWorld("not-a-mission").missionId).toBe("save-our-river");
  });

  it("locks districts after the first and opens them one by one", () => {
    const state = createDefaultDomainState();
    expect(getDistrictStatus(getDistrictById("river")!, state.progression)).toBe("available");
    for (const id of ["market", "education", "green", "energy", "waste"] as const) {
      const status = getDistrictStatus(getDistrictById(id)!, state.progression);
      expect(status).toBe("locked");
      expect(canOpenDistrictMission(status)).toBe(false);
    }
  });

  it("updates district status when a mission completes", () => {
    const base = createDefaultDomainState();
    const inProgress = {
      ...base.progression,
      missions: { ...base.progression.missions, "save-our-river": startMission(base.progression.missions["save-our-river"]) },
    };
    expect(getDistrictStatus(getDistrictById("river")!, inProgress)).toBe("active");

    const completed = {
      ...inProgress,
      missions: {
        ...inProgress.missions,
        "save-our-river": { ...inProgress.missions["save-our-river"], status: "completed" as const },
      },
    };
    expect(getDistrictStatus(getDistrictById("river")!, completed)).toBe("completed");
  });

  it("authors page content for every district", () => {
    for (const district of DISTRICTS) {
      const config = DISTRICT_PAGE_CONFIG[district.id];
      expect(config.chapter).toMatch(/^0[1-6]$/);
      expect(config.story.length).toBeGreaterThan(20);
      expect(config.npc.name.length).toBeGreaterThan(0);
      expect(config.challenge.length).toBeGreaterThan(10);
      expect(config.learningPreview.length).toBeGreaterThan(10);
      expect(config.decisionPreview.length).toBeGreaterThan(10);
    }
    // Chapters are unique and sequential 01..06.
    expect(DISTRICTS.map((district) => DISTRICT_PAGE_CONFIG[district.id].chapter)).toEqual([
      "01", "02", "03", "04", "05", "06",
    ]);
  });

  it("provides a briefing with story, outcomes, npc, and steps for each mission", () => {
    for (const district of DISTRICTS) {
      const definition = getMissionDefinition(district.missionId as MissionId)!;
      const briefing = definition.guidance?.briefing;
      expect(briefing, `${district.id} briefing`).toBeTruthy();
      expect(briefing!.background.length).toBeGreaterThan(20);
      expect(briefing!.goal.length).toBeGreaterThan(10);
      expect(briefing!.outcomes.length).toBeGreaterThan(0);
      expect(briefing!.steps.length).toBeGreaterThan(0);
      expect(briefing!.npc.length).toBeGreaterThan(0);
      expect(definition.decisions.length).toBeGreaterThan(0);
    }
  });
});
