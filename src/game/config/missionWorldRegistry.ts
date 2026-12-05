import type Phaser from "phaser";
import type { DistrictId, MissionId } from "@/types";
import {
  VILLAGE_GRID,
  VILLAGE_ORIGIN,
  VILLAGE_SIZE,
  RIVER_OBJECTIVE_IDS,
  buildVillage as buildRiverLevel,
  buildVillageMap as buildRiverMap,
  paintVillageTerrain,
} from "@/game/art/riverVillage";
import { MARKET_GRID, MARKET_OBJECTIVE_IDS, MARKET_ORIGIN, MARKET_SIZE, buildMarket, buildMarketMap, paintMarketTerrain } from "@/game/art/marketDistrict";
import { EDUCATION_GRID, EDUCATION_OBJECTIVE_IDS, EDUCATION_ORIGIN, EDUCATION_SIZE, buildEducation, buildEducationMap, paintEducationTerrain } from "@/game/art/educationDistrict";
import { GREEN_GRID, GREEN_OBJECTIVE_IDS, GREEN_ORIGIN, GREEN_SIZE, buildGreen, buildGreenMap, paintGreenTerrain } from "@/game/art/greenDistrict";
import { ENERGY_GRID, ENERGY_OBJECTIVE_IDS, ENERGY_ORIGIN, ENERGY_SIZE, buildEnergy, buildEnergyMap, paintEnergyTerrain } from "@/game/art/energyDistrict";
import { WASTE_GRID, WASTE_OBJECTIVE_IDS, WASTE_ORIGIN, WASTE_SIZE, buildWaste, buildWasteMap, paintWasteTerrain } from "@/game/art/wasteDistrict";
import type { LevelBuild, LevelMap } from "@/game/art/districtLayout";

/** Mission → district → playable level builders. Single source of runtime world routing. */
export interface MissionWorldEntry {
  missionId: MissionId;
  districtId: DistrictId;
  sceneKey: "WorldScene";
  label: string;
  /** Hotspot ids emitted by the level, aligned with mission objectives. */
  objectiveIds: readonly string[];
  buildLevel: (scene: Phaser.Scene, map: LevelMap) => LevelBuild;
  buildMap: () => LevelMap;
  paintTerrain: (g: Phaser.GameObjects.Graphics, map: LevelMap) => void;
  grid: { cols: number; rows: number };
  origin: { x: number; y: number };
  size: { width: number; height: number };
}

const REGISTRY: Record<MissionId, MissionWorldEntry> = {
  "save-our-river": {
    missionId: "save-our-river", districtId: "river", sceneKey: "WorldScene", label: "Distrik Sungai (Misi 01)",
    objectiveIds: RIVER_OBJECTIVE_IDS,
    buildLevel: buildRiverLevel, buildMap: buildRiverMap, paintTerrain: paintVillageTerrain,
    grid: VILLAGE_GRID, origin: VILLAGE_ORIGIN, size: VILLAGE_SIZE,
  },
  "zero-waste-neighborhood": {
    missionId: "zero-waste-neighborhood", districtId: "market", sceneKey: "WorldScene", label: "Distrik Pasar (Misi 02)",
    objectiveIds: MARKET_OBJECTIVE_IDS,
    buildLevel: buildMarket, buildMap: buildMarketMap, paintTerrain: paintMarketTerrain,
    grid: MARKET_GRID, origin: MARKET_ORIGIN, size: MARKET_SIZE,
  },
  "clean-water-lessons": {
    missionId: "clean-water-lessons", districtId: "education", sceneKey: "WorldScene", label: "Distrik Pendidikan (Misi 03)",
    objectiveIds: EDUCATION_OBJECTIVE_IDS,
    buildLevel: buildEducation, buildMap: buildEducationMap, paintTerrain: paintEducationTerrain,
    grid: EDUCATION_GRID, origin: EDUCATION_ORIGIN, size: EDUCATION_SIZE,
  },
  "grow-the-green": {
    missionId: "grow-the-green", districtId: "green", sceneKey: "WorldScene", label: "Distrik Hijau (Misi 04)",
    objectiveIds: GREEN_OBJECTIVE_IDS,
    buildLevel: buildGreen, buildMap: buildGreenMap, paintTerrain: paintGreenTerrain,
    grid: GREEN_GRID, origin: GREEN_ORIGIN, size: GREEN_SIZE,
  },
  "power-the-future": {
    missionId: "power-the-future", districtId: "energy", sceneKey: "WorldScene", label: "Distrik Energi (Misi 05)",
    objectiveIds: ENERGY_OBJECTIVE_IDS,
    buildLevel: buildEnergy, buildMap: buildEnergyMap, paintTerrain: paintEnergyTerrain,
    grid: ENERGY_GRID, origin: ENERGY_ORIGIN, size: ENERGY_SIZE,
  },
  "circular-city": {
    missionId: "circular-city", districtId: "waste", sceneKey: "WorldScene", label: "Distrik Sampah (Misi 06)",
    objectiveIds: WASTE_OBJECTIVE_IDS,
    buildLevel: buildWaste, buildMap: buildWasteMap, paintTerrain: paintWasteTerrain,
    grid: WASTE_GRID, origin: WASTE_ORIGIN, size: WASTE_SIZE,
  },
};

export const ALL_MISSION_IDS = Object.keys(REGISTRY) as MissionId[];
export const DEFAULT_MISSION_ID: MissionId = "save-our-river";
let activeMissionId: MissionId = DEFAULT_MISSION_ID;

/** React config calls this before Phaser boots. WorldScene can also accept init data. */
export function setActiveMissionId(missionId: MissionId): void { activeMissionId = missionId; }
export function getActiveMissionId(): MissionId { return activeMissionId; }
export function isMissionId(value: string): value is MissionId { return Object.prototype.hasOwnProperty.call(REGISTRY, value); }
/** Unknown/stale ids load first mission instead of blanking canvas. */
export function getMissionWorld(missionId: MissionId | null | undefined): MissionWorldEntry {
  return missionId && REGISTRY[missionId] ? REGISTRY[missionId] : REGISTRY[DEFAULT_MISSION_ID];
}
export function allMissionWorlds(): MissionWorldEntry[] { return ALL_MISSION_IDS.map((id) => REGISTRY[id]); }
/** Pure map build: usable in unit tests without booting Phaser. */
export function buildMissionMap(missionId: MissionId | null | undefined): LevelMap { return getMissionWorld(missionId).buildMap(); }
