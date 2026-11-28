import type { DistrictId, MissionId, MissionStatus } from "@/types";

export interface MissionSummary {
  id: MissionId;
  number: number;
  title: string;
  titleIndonesia: string;
  districtId: DistrictId;
  tagline: string;
  summary: string;
  sdgTargets: string[];
  status: MissionStatus;
  accent: string;
}

/** The three core missions. Status is placeholder data for the Phase 1 prototype. */
export const MISSIONS: MissionSummary[] = [
  {
    id: "save-our-river",
    number: 1,
    title: "Save Our River",
    titleIndonesia: "Selamatkan Sungai Kita",
    districtId: "river",
    tagline: "Sungai adalah tanggung jawab kita bersama.",
    summary:
      "Cari sumber pencemaran sungai di permukiman warga, pelajari mengapa pengolahan limbah penting, lalu pilih solusi.",
    sdgTargets: ["SDG 6.3", "SDG 6.b"],
    status: "available",
    accent: "#079ac4",
  },
  {
    id: "zero-waste-neighborhood",
    number: 2,
    title: "Zero Waste Neighborhood",
    titleIndonesia: "Kampung Minim Sampah",
    districtId: "market",
    tagline: "Tindakan kecil, lingkungan lebih bersih.",
    summary:
      "Pelajari cara memilah dan mengurangi sampah dari sumbernya di kawasan pasar, lalu pilih program pengelolaan.",
    sdgTargets: ["SDG 12.5", "SDG 11.6"],
    status: "locked",
    accent: "#bc8617",
  },
  {
    id: "power-the-future",
    number: 3,
    title: "Power the Future",
    titleIndonesia: "Energi untuk Masa Depan",
    districtId: "energy",
    tagline: "Pilih energi dengan bijak.",
    summary:
      "Kenali energi terbarukan dan efisiensi energi, lalu rencanakan transisi energi yang bersih untuk kota.",
    sdgTargets: ["SDG 7.2", "SDG 7.3"],
    status: "locked",
    accent: "#b78000",
  },
];

export function getMission(id: MissionId): MissionSummary | undefined {
  return MISSIONS.find((mission) => mission.id === id);
}
