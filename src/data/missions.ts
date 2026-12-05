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
  /**
   * Placeholder for the Phase 1 prototype. Live status is always read from
   * `gameStore.progression`; never render this field as authoritative.
   */
  status: MissionStatus;
  accent: string;
}

/** The six core missions, in strict progression order. */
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
    id: "clean-water-lessons",
    number: 3,
    title: "Clean Water Lessons",
    titleIndonesia: "Pelajaran Air Bersih",
    districtId: "education",
    tagline: "Kesadaran tumbuh dari ruang belajar.",
    summary:
      "Jadikan sekolah pusat belajar lingkungan: amati kelas hijau, pelajari pemantauan kualitas air, lalu pilih program pendidikan.",
    sdgTargets: ["SDG 4.7", "SDG 6.b"],
    status: "locked",
    accent: "#4d8b53",
  },
  {
    id: "grow-the-green",
    number: 4,
    title: "Grow the Green",
    titleIndonesia: "Tumbuhkan Kembali Hijau",
    districtId: "green",
    tagline: "Ruang hijau menghidupkan kota.",
    summary:
      "Pulihkan ruang hijau dan keanekaragaman hayati kota: pelajari pembibitan tanaman, lalu pilih program penghijauan.",
    sdgTargets: ["SDG 15.5", "SDG 11.7"],
    status: "locked",
    accent: "#4d8b53",
  },
  {
    id: "power-the-future",
    number: 5,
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
  {
    id: "circular-city",
    number: 6,
    title: "Circular City",
    titleIndonesia: "Kota Sirkular",
    districtId: "waste",
    tagline: "Tutup lingkaran, jadikan sampah sumber daya.",
    summary:
      "Babak puncak: telusuri rantai produksi material, pelajari daur ulang, lalu tutup lingkaran ekonomi sirkular kota.",
    sdgTargets: ["SDG 12.5", "SDG 9.4"],
    status: "locked",
    accent: "#8c5a3c",
  },
];

export function getMission(id: MissionId): MissionSummary | undefined {
  return MISSIONS.find((mission) => mission.id === id);
}
