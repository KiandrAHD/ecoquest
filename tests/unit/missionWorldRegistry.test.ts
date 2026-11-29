import { describe, expect, it } from "vitest";
import { MISSION_DEFINITIONS } from "@/data/missionDefinitions";
import { MISSIONS } from "@/data/missions";
import { DISTRICTS } from "@/data/districts";
import {
  ALL_MISSION_IDS,
  DEFAULT_MISSION_ID,
  allMissionWorlds,
  buildMissionMap,
  getActiveMissionId,
  getMissionWorld,
  isMissionId,
  setActiveMissionId,
} from "@/game/config/missionWorldRegistry";

describe("missionWorldRegistry — Feature E", () => {
  it("mendaftarkan setiap misi tepat satu kali", () => {
    const defined = MISSION_DEFINITIONS.map((mission) => mission.id).sort();
    expect([...ALL_MISSION_IDS].sort()).toEqual(defined);
    expect(new Set(ALL_MISSION_IDS).size).toBe(ALL_MISSION_IDS.length);
  });

  it("memetakan misi → distrik → scene key", () => {
    for (const definition of MISSION_DEFINITIONS) {
      const entry = getMissionWorld(definition.id);
      const summary = MISSIONS.find((mission) => mission.id === definition.id);
      const district = DISTRICTS.find((item) => item.id === entry.districtId);

      expect(entry.missionId).toBe(definition.id);
      expect(entry.districtId).toBe(summary?.districtId);
      expect(district?.missionId).toBe(definition.id);
      expect(entry.sceneKey).toBe("WorldScene");
    }
  });

  it("id hotspot level sama persis dengan objective missionDefinitions", () => {
    for (const definition of MISSION_DEFINITIONS) {
      const entry = getMissionWorld(definition.id);
      expect([...entry.objectiveIds]).toEqual(definition.objectives.map((objective) => objective.id));
    }
  });

  it("membangun peta berbeda per distrik dengan grid, origin, dan collision", () => {
    const maps = MISSION_DEFINITIONS.map((mission) => buildMissionMap(mission.id));
    for (const map of maps) {
      expect(map.grid.cols).toBeGreaterThan(4);
      expect(map.grid.rows).toBeGreaterThan(4);
      expect(map.tiles.length).toBe(map.grid.rows);
      expect(map.tiles[0].length).toBe(map.grid.cols);
      expect(map.size.width).toBeGreaterThan(0);
      expect(map.size.height).toBeGreaterThan(0);
      // Setiap distrik punya area terlarang (air/kolam) agar collision aktif.
      expect(map.blocked.size).toBeGreaterThan(0);
    }

    // Tiga distrik tidak boleh berbagi grid yang sama.
    const shapes = maps.map((map) => `${map.grid.cols}x${map.grid.rows}`);
    expect(new Set(shapes).size).toBe(shapes.length);
    MISSION_DEFINITIONS.forEach((mission, index) => {
      const entry = getMissionWorld(mission.id);
      expect(maps[index].origin).toEqual(entry.origin);
    });
  });

  it("memproyeksikan tile ke layar dan membaca kembali tile-nya", () => {
    const map = buildMissionMap("zero-waste-neighborhood");
    const point = map.project(4, 4);
    expect(Number.isFinite(point.x)).toBe(true);
    expect(Number.isFinite(point.y)).toBe(true);
    expect(map.tileAt(4, 4)?.kind).toBeDefined();
  });

  it("jatuh ke misi default untuk id tak dikenal", () => {
    expect(isMissionId("does-not-exist")).toBe(false);
    expect(getMissionWorld("does-not-exist" as never).missionId).toBe(DEFAULT_MISSION_ID);
    expect(buildMissionMap(null).grid.cols).toBe(getMissionWorld(DEFAULT_MISSION_ID).grid.cols);
  });

  it("menyimpan misi aktif sebelum Phaser boot", () => {
    setActiveMissionId("power-the-future");
    expect(getActiveMissionId()).toBe("power-the-future");
    setActiveMissionId(DEFAULT_MISSION_ID);
    expect(allMissionWorlds()).toHaveLength(MISSION_DEFINITIONS.length);
  });
});