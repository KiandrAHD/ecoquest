import type { DistrictId, MissionId, MissionStatus } from "@/types";

export interface District {
  id: DistrictId;
  name: string;
  role: string;
  description: string;
  sdg: number[];
  status: MissionStatus;
  missionId: MissionId | null;
  /** Position on the map as a percentage of the map container. */
  position: { x: number; y: number };
  accent: string;
}

/**
 * Five districts of Nusantara Valley. Three host the core missions; Education
 * and Green are supporting hubs (never presented as extra missions).
 */
export const DISTRICTS: District[] = [
  {
    id: "river",
    name: "Distrik Sungai",
    role: "Area masalah air",
    description:
      "Sungai, saluran air, dan permukiman warga. Di sinilah masalah pencemaran air menjadi fokus.",
    sdg: [6, 11, 12],
    status: "available",
    missionId: "save-our-river",
    position: { x: 22, y: 38 },
    accent: "#079ac4",
  },
  {
    id: "market",
    name: "Distrik Pasar",
    role: "Area masalah sampah",
    description:
      "Pasar dan area warga dengan tumpukan sampah organik serta kemasan yang bercampur.",
    sdg: [11, 12],
    status: "locked",
    missionId: "zero-waste-neighborhood",
    position: { x: 62, y: 30 },
    accent: "#bc8617",
  },
  {
    id: "education",
    name: "Distrik Pendidikan",
    role: "Pusat pembelajaran",
    description:
      "Sekolah dan pusat pengetahuan. Menjadi hub pendukung, bukan misi tambahan.",
    sdg: [4],
    status: "supporting",
    missionId: null,
    position: { x: 42, y: 66 },
    accent: "#4d8b53",
  },
  {
    id: "green",
    name: "Distrik Hijau",
    role: "Pusat refleksi dan ruang publik",
    description:
      "Taman dan ruang hijau untuk refleksi, jurnal, dan rencana aksi. Hub pendukung.",
    sdg: [11, 13],
    status: "supporting",
    missionId: null,
    position: { x: 80, y: 60 },
    accent: "#4d8b53",
  },
  {
    id: "energy",
    name: "Distrik Energi",
    role: "Area masalah energi",
    description:
      "Fasilitas listrik dan bangunan dengan kebutuhan energi tinggi.",
    sdg: [7, 13],
    status: "locked",
    missionId: "power-the-future",
    position: { x: 14, y: 74 },
    accent: "#b78000",
  },
];
