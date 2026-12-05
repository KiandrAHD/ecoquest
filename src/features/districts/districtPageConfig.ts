import type { DistrictId, MissionId } from "@/types";

export interface DistrictPageConfig {
  districtId: DistrictId;
  missionId: MissionId;
  chapter: string;
  environment: string;
  heroLabel: string;
  story: string;
  npc: { name: string; role: string; introduction: string };
  challenge: string;
  gameplay: string;
  learningPreview: string;
  decisionPreview: string;
  reflectionPrompt: string;
}

/** Authored district identity for shared detail and mission page layouts. */
export const DISTRICT_PAGE_CONFIG: Record<DistrictId, DistrictPageConfig> = {
  river: {
    districtId: "river", missionId: "save-our-river", chapter: "01", environment: "Sungai, saluran air, dan permukiman warga", heroLabel: "Investigasi kualitas air",
    story: "Sungai Nusantara Valley mulai keruh. Warga melihat limbah rumah tangga dan sampah mengikuti aliran air menuju permukiman.",
    npc: { name: "Bu Sari", role: "Warga tepi sungai", introduction: "Bu Sari mengajakmu mendengar dampak pencemaran sebelum memilih solusi." },
    challenge: "Telusuri sumber pencemaran dan kumpulkan bukti dari saluran, tepi sungai, papan ECO, serta warga.",
    gameplay: "Gameplay investigasi sungai dan mini-game bukti pencemaran.",
    learningPreview: "Pencemaran air, pengolahan limbah, dan pencegahan dari sumber.",
    decisionPreview: "Pilih pengolahan limbah, aksi bersih sungai, atau pemilahan sampah; hasilnya mengubah kualitas air dan reaksi warga.",
    reflectionPrompt: "Apa tindakan paling kuat untuk menjaga sungai tetap bersih?",
  },
  market: {
    districtId: "market", missionId: "zero-waste-neighborhood", chapter: "02", environment: "Pasar, kios warga, dan stasiun pemilahan", heroLabel: "Pemilahan dari sumber",
    story: "Sampah organik dan kemasan bercampur di Pasar Nusantara Valley. Kebiasaan pasar perlu diubah sebelum residu menumpuk.",
    npc: { name: "Pak Budi", role: "Pedagang pasar", introduction: "Pak Budi menunjukkan tantangan pedagang saat sampah bercampur sejak pagi." },
    challenge: "Amati stasiun sortir, pelajari sampah organik, lalu dengarkan kebutuhan pedagang.",
    gameplay: "Gameplay pemilahan sampah dan mini-game sortir material.",
    learningPreview: "Sampah organik, pengomposan, pengurangan kemasan, dan pemilahan.",
    decisionPreview: "Pilih pusat kompos atau kampanye pengurangan kemasan; dampaknya terlihat di pasar dan indikator sampah.",
    reflectionPrompt: "Bagaimana pasar dapat mengurangi sampah sebelum menjadi residu?",
  },
  education: {
    districtId: "education", missionId: "clean-water-lessons", chapter: "03", environment: "Akademi lingkungan, kelas hijau, dan laboratorium air", heroLabel: "Belajar dari bukti",
    story: "Akademi lingkungan ingin mengubah sekolah menjadi pusat kesadaran, tetapi programnya belum terarah dan bukti perlu dikumpulkan.",
    npc: { name: "Bu Guru", role: "Guru sekolah lingkungan", introduction: "Bu Guru memperkenalkan kelas hijau dan eksperimen air untuk menumbuhkan kesadaran." },
    challenge: "Amati kelas hijau, lakukan eksperimen laboratorium air, dan pecahkan evidence puzzle bersama sekolah.",
    gameplay: "Gameplay eksperimen dan evidence puzzle pembelajaran lingkungan.",
    learningPreview: "Pendidikan lingkungan, indikator air bersih, dan asesmen pembelajaran.",
    decisionPreview: "Pilih fasilitas dan program pendidikan yang memperluas dampak ke siswa serta warga.",
    reflectionPrompt: "Bagaimana bukti dan pendidikan dapat mengubah kebiasaan kota?",
  },
  green: {
    districtId: "green", missionId: "grow-the-green", chapter: "04", environment: "Taman kota, pembibitan, dan koridor hijau", heroLabel: "Rancang ruang hidup",
    story: "Ruang hijau kota menyusut. Pepohonan berkurang dan satwa kehilangan tempat hidup di antara bangunan.",
    npc: { name: "Perawat Taman", role: "Pengelola ruang hijau", introduction: "Perawat Taman menunjukkan tanaman lokal dan ruang yang perlu dipulihkan." },
    challenge: "Petakan tajuk pohon, pelajari bibit lokal, lalu rancang penempatan pohon yang aman bagi biodiversitas.",
    gameplay: "Spatial puzzle penempatan pohon dan perencanaan ruang hijau.",
    learningPreview: "Biodiversitas, tanaman lokal, tajuk pohon, dan koridor hijau.",
    decisionPreview: "Pilih hutan kota atau kebun komunitas; dampaknya memperbaiki biodiversitas dan kualitas air.",
    reflectionPrompt: "Ruang hijau seperti apa yang paling tahan lama untuk warga dan satwa?",
  },
  energy: {
    districtId: "energy", missionId: "power-the-future", chapter: "05", environment: "Jaringan listrik, bangunan, dan panel surya", heroLabel: "Seimbangkan energi kota",
    story: "Kebutuhan listrik meningkat sementara sebagian jaringan masih bergantung pada sumber beremisi tinggi.",
    npc: { name: "Petugas Energi", role: "Pengelola jaringan listrik", introduction: "Petugas Energi mengajakmu melihat kebutuhan daya kota dan peluang energi bersih." },
    challenge: "Periksa jaringan, bandingkan sumber energi, dan atur distribusi daya tanpa memboroskan sumber daya.",
    gameplay: "Power distribution puzzle dan manajemen sumber energi.",
    learningPreview: "Energi terbarukan, efisiensi bangunan, dan distribusi listrik.",
    decisionPreview: "Pilih ladang surya atau audit efisiensi; keputusan mengubah efisiensi energi dan dunia distrik.",
    reflectionPrompt: "Bagaimana kota dapat memakai energi lebih bersih tanpa mengabaikan kebutuhan warga?",
  },
  waste: {
    districtId: "waste", missionId: "circular-city", chapter: "06", environment: "Industri, lini daur ulang, dan fasilitas pemulihan", heroLabel: "Tutup lingkaran material",
    story: "Bab terakhir dimulai di kawasan industri. Material masih mengalir dari produksi ke residu, padahal dapat kembali menjadi sumber daya.",
    npc: { name: "Pekerja Daur Ulang", role: "Operator fasilitas pemulihan", introduction: "Pekerja Daur Ulang menunjukkan rantai produksi dan titik saat material masih dapat diselamatkan." },
    challenge: "Telusuri rantai produksi, pulihkan material, dan pilih strategi yang menghubungkan industri serta pekerja.",
    gameplay: "Circular economy puzzle dan manajemen industri.",
    learningPreview: "Rantai produksi, daur ulang, pemulihan material, dan ekonomi sirkular.",
    decisionPreview: "Pilih pusat ekonomi sirkular atau simbiosis industri sebagai keputusan akhir kota.",
    reflectionPrompt: "Bagaimana kota dapat menjaga material tetap berguna lebih lama? Laporan akhir kota menutup perjalanan.",
  },
};

export function getDistrictPageConfig(districtId: DistrictId | null | undefined): DistrictPageConfig | undefined {
  return districtId ? DISTRICT_PAGE_CONFIG[districtId] : undefined;
}
