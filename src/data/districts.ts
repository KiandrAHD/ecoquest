import type { DistrictId, MissionId, MissionStatus } from "@/types";
import type { MissionLifecycle, ProgressionState } from "@/domain/types";

export interface District {
  id: DistrictId;
  name: string;
  role: string;
  description: string;
  sdg: number[];
  /**
   * Mission hosted in this district, or `null` for a supporting hub. District
   * status is never stored here: it is always derived from the authoritative
   * mission progression so the map can never show a stale/hardcoded status.
   */
  missionId: MissionId | null;
  /** Position on the map as a percentage of the map container. */
  position: { x: number; y: number };
  accent: string;
}

/**
 * Six districts of Nusantara Valley, one per mission. Status is never stored
 * here: it is always derived from the authoritative mission progression so the
 * map can never show a stale/hardcoded status.
 */
export const DISTRICTS: District[] = [
  {
    id: "river",
    name: "Distrik Sungai",
    role: "Misi 01 · Air Bersih",
    description:
      "Sungai, saluran air, dan permukiman warga. Di sinilah masalah pencemaran air menjadi fokus.",
    sdg: [6, 11, 12],
    missionId: "save-our-river",
    position: { x: 22, y: 38 },
    accent: "#079ac4",
  },
  {
    id: "market",
    name: "Distrik Pasar",
    role: "Misi 02 · Sampah",
    description:
      "Pasar dan area warga dengan tumpukan sampah organik serta kemasan yang bercampur.",
    sdg: [11, 12],
    missionId: "zero-waste-neighborhood",
    position: { x: 64, y: 30 },
    accent: "#bc8617",
  },
  {
    id: "education",
    name: "Distrik Pendidikan",
    role: "Misi 03 · Kesadaran",
    description:
      "Sekolah dan pusat pengetahuan yang menumbuhkan kesadaran lingkungan warga.",
    sdg: [4],
    missionId: "clean-water-lessons",
    position: { x: 40, y: 66 },
    accent: "#4d8b53",
  },
  {
    id: "green",
    name: "Distrik Hijau",
    role: "Misi 04 · Keanekaragaman Hayati",
    description:
      "Taman, hutan kota, dan ruang hijau yang menghidupkan kembali keanekaragaman hayati.",
    sdg: [11, 13, 15],
    missionId: "grow-the-green",
    position: { x: 82, y: 56 },
    accent: "#6aa84f",
  },
  {
    id: "energy",
    name: "Distrik Energi",
    role: "Misi 05 · Energi Bersih",
    description:
      "Fasilitas listrik dan bangunan dengan kebutuhan energi tinggi menuju transisi bersih.",
    sdg: [7, 13],
    missionId: "power-the-future",
    position: { x: 14, y: 72 },
    accent: "#b78000",
  },
  {
    id: "waste",
    name: "Distrik Waste",
    role: "Misi 06 · Ekonomi Sirkular",
    description:
      "Fasilitas daur ulang dan pemulihan material yang menutup lingkaran ekonomi sirkular kota.",
    sdg: [9, 11, 12],
    missionId: "circular-city",
    position: { x: 52, y: 86 },
    accent: "#8c5a3c",
  },
];

/**
 * The single mapping between a mission lifecycle and the district status the UI
 * understands. `in-progress` is presented as `active` ("Sedang berjalan").
 */
const MISSION_LIFECYCLE_TO_STATUS: Record<MissionLifecycle, MissionStatus> = {
  locked: "locked",
  available: "available",
  "in-progress": "active",
  completed: "completed",
};

/**
 * Derives one district's status from authoritative progression. Mission
 * districts mirror their mission; supporting hubs always report `supporting`;
 * a mission missing from the progression is treated as `locked` (never open).
 */
export function getDistrictStatus(
  district: District,
  progression: ProgressionState,
): MissionStatus {
  if (!district.missionId) return "supporting";
  const mission = progression.missions[district.missionId];
  if (!mission) return "locked";
  return MISSION_LIFECYCLE_TO_STATUS[mission.status] ?? "locked";
}

/** Status for every district, keyed by id, for the map scene and lists. */
export function getDistrictStatusMap(
  progression: ProgressionState,
): Record<DistrictId, MissionStatus> {
  return Object.fromEntries(
    DISTRICTS.map((district) => [district.id, getDistrictStatus(district, progression)]),
  ) as Record<DistrictId, MissionStatus>;
}

export function getDistrictById(id: DistrictId): District | undefined {
  return DISTRICTS.find((district) => district.id === id);
}

/** Maps a mission to the district that hosts it. */
export function getDistrictByMissionId(
  missionId: MissionId | null | undefined,
): District | undefined {
  if (!missionId) return undefined;
  return DISTRICTS.find((district) => district.missionId === missionId);
}

/** True when the district hosts a mission the player can currently open. */
export function canOpenDistrictMission(status: MissionStatus): boolean {
  return status !== "locked" && status !== "supporting";
}

/**
 * True only when `missionId` is the mission authored for `districtId`.
 *
 * This is the single consistency rule for the "World Map → District Detail →
 * Mission Detail → Gameplay" flow: a mission can never be opened from a district
 * page that does not host it, so a stale `selectedMissionId` cannot leak another
 * district's world, objectives, or NPCs into the active page.
 */
export function missionBelongsToDistrict(
  districtId: DistrictId | null | undefined,
  missionId: MissionId | null | undefined,
): boolean {
  if (!districtId || !missionId) return false;
  const district = getDistrictById(districtId);
  return district?.missionId === missionId;
}
