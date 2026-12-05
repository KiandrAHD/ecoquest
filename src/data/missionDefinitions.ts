import type { DecisionDefinition, MissionDefinition, MissionObjective, ProgressionState } from "@/domain/types";
import type { MissionId } from "@/types";

const defineDecisions = (decisions: DecisionDefinition[], requiredObjectives: string[]): DecisionDefinition[] =>
  decisions.map((decision) => ({ ...decision, requiredObjectives }));

/**
 * Static, testable mission data for the six-chapter campaign.
 *
 * Every objective id is stable and matches the world hotspot id emitted by
 * Phaser, so a discovery maps to progress without any fuzzy matching. Every
 * decision effect lives here as plain data: the simulation engine never invents
 * a delta, it only sums what the data declares.
 *
 * Campaign order (strictly linear, encoded by the `unlocks` chain):
 *   01 save-our-river            (River)
 *   02 zero-waste-neighborhood   (Market)
 *   03 clean-water-lessons      (Education)
 *   04 grow-the-green           (Green)
 *   05 power-the-future         (Energy)
 *   06 circular-city            (Waste)
 *
 * Note: `power-the-future` keeps its historical id so an old save that already
 * completed it never loses energy progress; only its position moved to 05.
 */

// ============================================================
// Mission 01 — Save Our River (River District)
// ============================================================

const RIVER_OBJECTIVES: MissionObjective[] = [
  {
    id: "clue-drain",
    title: "Periksa saluran air limbah",
    required: true,
    learningId: "clue-drain",
    guidance: {
      hint: "Dekati saluran air limbah di tepi jalan, lalu periksa untuk melihat ke mana air buangan mengalir.",
      why: "Air limbah rumah tangga bisa membawa pencemar ke sungai. Menemukan sumbernya membantu warga memilih solusi yang tepat.",
      targetLabel: "SALURAN AIR LIMBAH",
      nextInstruction: "Bagus! Sekarang catat sampah yang menumpuk di tepi sungai.",
    },
  },
  {
    id: "clue-waste",
    title: "Catat sampah di tepi sungai",
    required: true,
    learningId: "clue-waste",
    guidance: {
      hint: "Telusuri tepi sungai dan catat tumpukan sampah yang mengganggu aliran air.",
      why: "Sampah yang terbawa hujan menyumbat saluran dan mencemari sungai.",
      targetLabel: "TEPI SUNGAI",
      nextInstruction: "Bagus! Selanjutnya baca papan pengetahuan ECO untuk memahami hubungan limbah dan air bersih.",
    },
  },
  {
    id: "knowledge-eco",
    title: "Baca papan pengetahuan ECO",
    required: true,
    learningId: "knowledge-eco",
    guidance: {
      hint: "Temui papan pengetahuan ECO dan baca penjelasannya.",
      why: "Belajar dulu membantu memilih solusi yang benar, bukan sekadar membersihkan akibat.",
      targetLabel: "PAPAN PENGETAHUAN ECO",
      nextInstruction: "Bagus! Sekarang temui Bu Sari untuk mendengar cerita warga.",
    },
  },
  {
    id: "npc-bu-sari",
    title: "Bicara dengan Bu Sari",
    required: true,
    guidance: {
      hint: "Cari Bu Sari di permukiman dan dengarkan pengalamannya tentang sungai.",
      why: "Suara warga menunjukkan dampak nyata pencemaran pada kehidupan sehari-hari.",
      targetLabel: "BU SARI",
      nextInstruction: "Bagus! Kunjungi posko aksi warga untuk melihat kesiapan komunitas.",
    },
  },
  {
    id: "community-cleanup",
    title: "Kunjungi posko aksi warga",
    required: true,
    guidance: {
      hint: "Datangi posko aksi warga dan cari tahu rencana mereka.",
      why: "Perubahan bertahan lama bila warga ikut merawat sungai bersama.",
      targetLabel: "POSKO AKSI WARGA",
      nextInstruction: "Investigasi selesai! Sekarang saatnya memilih program yang paling sesuai untuk sungai.",
    },
  },
  {
    id: "eco-companion",
    title: "Dengarkan petunjuk ECO",
    required: false,
    learningId: "eco-companion",
    guidance: {
      hint: "Dengarkan petunjuk ECO kapan saja untuk memahami hubungan antar petunjuk.",
      why: "ECO membantu menghubungkan temuan menjadi pemahaman utuh.",
      targetLabel: "PETUNJUK ECO",
      nextInstruction: "Petunjuk ECO tersimpan. Lanjutkan investigasi.",
    },
  },
];

const RIVER_REQUIRED = ["clue-drain", "clue-waste", "knowledge-eco", "npc-bu-sari", "community-cleanup"];

const RIVER_DECISIONS: DecisionDefinition[] = defineDecisions([
  {
    id: "river-waste-treatment",
    title: "Bangun pengolahan limbah rumah tangga",
    cost: 30,
    effects: { waterQuality: 16, circularEconomy: 4 },
    explanation:
      "Pengolahan limbah menurunkan pencemaran di sumbernya sehingga kualitas air naik; bahan yang terolah sebagian bisa dimanfaatkan kembali.",
    worldEffects: [
      { id: "fx-river-treatment", kind: "structure" as const, anchorId: "river-treatment-site", assetKey: "treatment-plant", permanent: true },
    ],
    npcReactions: [
      { id: "react-river-treatment", npcId: "bu-sari", decisionId: "river-waste-treatment", text: "Akhirnya limbah diolah di sumbernya, sungai kami bisa pulih.", mood: "positive" as const },
    ],
    storyFlags: ["river-source-fixed"],
  },
  {
    id: "river-community-drive",
    title: "Gerakan bersih sungai bersama warga",
    cost: 15,
    effects: { environmentalAwareness: 10, waterQuality: 6 },
    explanation:
      "Aksi warga memperkuat kesadaran bersama dan langsung mengurangi sampah di sungai.",
    worldEffects: [
      { id: "fx-river-cleanup", kind: "cleanup" as const, anchorId: "river-cleanup-site", assetKey: "cleanup-crew" },
    ],
    npcReactions: [
      { id: "react-river-cleanup", npcId: "bu-sari", decisionId: "river-community-drive", text: "Warga bergotong royong membersihkan sungai hari ini.", mood: "positive" as const },
    ],
    storyFlags: ["community-mobilised"],
  },
  {
    id: "river-sorting-program",
    title: "Program pemilahan sampah desa",
    cost: 20,
    effects: { wasteManagement: 10, waterQuality: 6, environmentalAwareness: 4 },
    explanation:
      "Pemilahan dari sumber meningkatkan pengelolaan sampah dan membantu menjaga air tetap bersih.",
    worldEffects: [
      { id: "fx-river-sorting", kind: "signage" as const, anchorId: "river-sorting-site", assetKey: "sorting-sign" },
    ],
    npcReactions: [
      { id: "react-river-sorting", npcId: "bu-sari", decisionId: "river-sorting-program", text: "Sekarang kami memilah sampah sebelum dibuang.", mood: "positive" as const },
    ],
    storyFlags: ["sorting-started"],
  },
], RIVER_REQUIRED);

// ============================================================
// Mission 02 — Zero Waste Neighborhood (Market District)
// ============================================================

const MARKET_OBJECTIVES: MissionObjective[] = [
  {
    id: "market-sorting",
    title: "Amati tempat pemilahan sampah",
    required: true,
    learningId: "market-sorting",
    guidance: {
      hint: "Datangi area pemilahan sampah pasar dan amati bagaimana sampah dipisahkan.",
      why: "Pemilahan dari sumber membuat sampah lebih mudah diolah dan mengurangi volume ke TPA.",
      targetLabel: "AREA PEMILAHAN SAMPAH",
      nextInstruction: "Bagus! Sekarang pelajari sampah organik di sekitar pasar.",
    },
  },
  {
    id: "market-organic",
    title: "Pelajari sampah organik pasar",
    required: true,
    learningId: "market-organic",
    guidance: {
      hint: "Temui area sampah organik dan pelajari bagaimana sisa sayur dan buah bisa diolah.",
      why: "Sampah organik pasar bisa menjadi kompos, bukan beban lingkungan.",
      targetLabel: "AREA PENGOLAHAN ORGANIK",
      nextInstruction: "Bagus! Sekarang temui Pak Budi dan cari tahu permasalahan pedagang.",
    },
  },
  {
    id: "market-vendor",
    title: "Bicara dengan pedagang",
    required: true,
    guidance: {
      hint: "Cari Pak Budi di pasar dan dengarkan masalah sampah dari sudut pandang pedagang.",
      why: "Pedagang adalah pihak yang paling merasakan dan dapat mengubah kebiasaan pasar.",
      targetLabel: "PAK BUDI (PEDAGANG)",
      nextInstruction: "Investigasi selesai! Sekarang bantu warga pasar menentukan solusi pengelolaan sampah.",
    },
  },
];

const MARKET_REQUIRED = ["market-sorting", "market-organic", "market-vendor"];

const MARKET_DECISIONS: DecisionDefinition[] = defineDecisions([
  {
    id: "market-compost",
    title: "Bangun pusat kompos pasar",
    cost: 25,
    effects: { wasteManagement: 12, circularEconomy: 8, environmentalAwareness: 3 },
    explanation:
      "Kompos mengubah sampah organik menjadi sumber daya baru sehingga pengelolaan sampah dan ekonomi sirkular naik.",
    worldEffects: [
      { id: "fx-market-compost", kind: "structure" as const, anchorId: "market-compost-site", assetKey: "compost-hub", permanent: true },
    ],
    npcReactions: [
      { id: "react-market-compost", npcId: "pak-tani", decisionId: "market-compost", text: "Sampah organik pasar kini jadi kompos untuk kebun.", mood: "positive" as const },
    ],
    storyFlags: ["compost-hub-built"],
  },
  {
    id: "market-reduce-packaging",
    title: "Kampanye kurangi kemasan sekali pakai",
    cost: 18,
    effects: { environmentalAwareness: 8, wasteManagement: 6, circularEconomy: 5 },
    explanation: "Mengurangi kemasan dari sumber menurunkan volume sampah dan menggerakkan kebiasaan warga.",
    worldEffects: [
      { id: "fx-market-packaging", kind: "signage" as const, anchorId: "market-packaging-site", assetKey: "refill-sign" },
    ],
    npcReactions: [
      { id: "react-market-packaging", npcId: "pak-tani", decisionId: "market-reduce-packaging", text: "Pembeli mulai membawa wadah sendiri ke pasar.", mood: "positive" as const },
    ],
    storyFlags: ["reduce-reuse-culture"],
  },
], MARKET_REQUIRED);

// ============================================================
// Mission 03 — Clean Water Lessons (Education District)
// ============================================================

const EDUCATION_OBJECTIVES: MissionObjective[] = [
  {
    id: "education-classroom",
    title: "Amati kelas hijau sekolah",
    required: true,
    learningId: "edu-awareness",
    guidance: {
      hint: "Masuki kelas hijau dan amati bagaimana kesadaran lingkungan diajarkan sejak dini.",
      why: "Kesadaran lingkungan tumbuh dari kebiasaan belajar, bukan dari satu kampanye sesaat.",
      targetLabel: "KELAS HIJAU",
      nextInstruction: "Bagus! Sekarang pelajari cara memantau kualitas air di laboratorium sekolah.",
    },
  },
  {
    id: "education-lab",
    title: "Pelajari pemantauan kualitas air",
    required: true,
    learningId: "edu-water",
    guidance: {
      hint: "Kunjungi laboratorium air sekolah dan pelajari indikator air bersih yang sederhana.",
      why: "Data sederhana yang rutin dicatat membantu warga tahu apakah sunggai membaik atau memburuk.",
      targetLabel: "LABORATORIUM AIR",
      nextInstruction: "Bagus! Sekarang bicara dengan Bu Guru tentang program siswa.",
    },
  },
  {
    id: "education-teacher",
    title: "Bicara dengan Bu Guru",
    required: true,
    guidance: {
      hint: "Temui Bu Guru dan dengarkan rencana menjadikan sekolah pusat belajar lingkungan.",
      why: "Sekolah yang terlibat mengubah siswa menjadi penggerak perubahan di rumah masing-masing.",
      targetLabel: "BU GURU",
      nextInstruction: "Investigasi selesai! Sekarang pilih program pendidikan lingkungan untuk kota.",
    },
  },
];

const EDUCATION_REQUIRED = ["education-classroom", "education-lab", "education-teacher"];

const EDUCATION_DECISIONS: DecisionDefinition[] = defineDecisions([
  {
    id: "edu-curriculum",
    title: "Jadikan sekolah pusat belajar lingkungan",
    cost: 24,
    effects: { environmentalAwareness: 14, waterQuality: 4, circularEconomy: 2 },
    explanation:
      "Kurikulum lingkungan membangun kesadaran lintas generasi sehingga banyak keputusan kota jadi lebih mudah diterima.",
    worldEffects: [
      { id: "fx-edu-curriculum", kind: "structure" as const, anchorId: "edu-curriculum-site", assetKey: "eco-school", permanent: true },
    ],
    npcReactions: [
      { id: "react-edu-curriculum", npcId: "bu-guru", decisionId: "edu-curriculum", text: "Siswa kini belajar mengukur dan menjaga lingkungan setiap minggu.", mood: "positive" as const },
    ],
    storyFlags: ["citizens-educated"],
  },
  {
    id: "edu-water-monitoring",
    title: "Program pemantauan air warga sekolah",
    cost: 18,
    effects: { waterQuality: 12, environmentalAwareness: 6 },
    explanation:
      "Pemantauan rutin memberi data nyata sehingga masalah air bisa dicegah lebih awal.",
    worldEffects: [
      { id: "fx-edu-monitoring", kind: "signage" as const, anchorId: "edu-monitoring-site", assetKey: "monitor-station" },
    ],
    npcReactions: [
      { id: "react-edu-monitoring", npcId: "bu-guru", decisionId: "edu-water-monitoring", text: "Hasil pemantauan air dipasang di papan sekolah.", mood: "positive" as const },
    ],
    storyFlags: ["water-monitored"],
  },
], EDUCATION_REQUIRED);

// ============================================================
// Mission 04 — Grow the Green (Green District)
// ============================================================

const GREEN_OBJECTIVES: MissionObjective[] = [
  {
    id: "green-canopy",
    title: "Amati tajuk pohon kota",
    required: true,
    learningId: "green-biodiversity",
    guidance: {
      hint: "Telusuri taman dan amati tutupan pepohonan yang tersisa di kota.",
      why: "Pohon menahan panas, menyerap air, dan menjadi rumah bagi banyak makhluk hidup.",
      targetLabel: "TAJUK POHON KOTA",
      nextInstruction: "Bagus! Sekarang kunjungi pembibitan tanaman kota.",
    },
  },
  {
    id: "green-nursery",
    title: "Pelajari pembibitan tanaman",
    required: true,
    learningId: "green-nursery",
    guidance: {
      hint: "Kunjungi pembibitan dan pelajari tanaman apa yang cocok untuk ruang hijau kota.",
      why: "Tanaman asli lokal lebih kuat dan mendukung serangga serta burung setempat.",
      targetLabel: "PEMBIBITAN TANAMAN",
      nextInstruction: "Bagus! Sekarang bicara dengan perawat taman tentang kondisi ruang hijau.",
    },
  },
  {
    id: "green-ranger",
    title: "Bicara dengan perawat taman",
    required: true,
    guidance: {
      hint: "Temui perawat taman dan dengarkan bagaimana ruang hijau dirawat warga.",
      why: "Ruang hijau bertahan bila warga merasa memiliki dan merawatnya.",
      targetLabel: "PERAWAT TAMAN",
      nextInstruction: "Investigasi selesai! Sekarang pilih program penghijauan untuk kota.",
    },
  },
];

const GREEN_REQUIRED = ["green-canopy", "green-nursery", "green-ranger"];

const GREEN_DECISIONS: DecisionDefinition[] = defineDecisions([
  {
    id: "green-urban-forest",
    title: "Tanam hutan kota dan koridor hijau",
    cost: 32,
    effects: { biodiversity: 16, waterQuality: 6, environmentalAwareness: 4 },
    explanation:
      "Hutan kota memulihkan keanekaragaman hayati, menahan air hujan, dan menurunkan suhu lingkungan.",
    worldEffects: [
      { id: "fx-green-forest", kind: "vegetation" as const, anchorId: "green-forest-site", assetKey: "urban-forest", permanent: true },
    ],
    npcReactions: [
      { id: "react-green-forest", npcId: "perawat-taman", decisionId: "green-urban-forest", text: "Burung dan kupu-kupu kembali ke koridor hijau baru.", mood: "positive" as const },
    ],
    storyFlags: ["green-restored"],
  },
  {
    id: "green-community-garden",
    title: "Kebun komunitas warga",
    cost: 20,
    effects: { biodiversity: 10, environmentalAwareness: 6, circularEconomy: 4 },
    explanation:
      "Kebun komunitas menghijaukan kota sekaligus menjadi ruang belajar warga dan tempat kompos kembali ke tanah.",
    worldEffects: [
      { id: "fx-green-garden", kind: "vegetation" as const, anchorId: "green-garden-site", assetKey: "community-garden", permanent: true },
    ],
    npcReactions: [
      { id: "react-green-garden", npcId: "perawat-taman", decisionId: "green-community-garden", text: "Kebun komunitas menumbuhkan sayur sekaligus kebersamaan.", mood: "positive" as const },
    ],
    storyFlags: ["community-garden"],
  },
], GREEN_REQUIRED);

// ============================================================
// Mission 05 — Power the Future (Energy District, historical id)
// ============================================================

const ENERGY_OBJECTIVES: MissionObjective[] = [
  {
    id: "energy-grid",
    title: "Periksa jaringan listrik",
    required: true,
    learningId: "energy-grid",
    guidance: {
      hint: "Periksa jaringan listrik di distrik energi dan amati sumber energinya.",
      why: "Sebagian besar listrik kota masih berasal dari sumber yang menghasilkan emisi.",
      targetLabel: "JARINGAN LISTRIK",
      nextInstruction: "Bagus! Sekarang pelajari panel energi terbarukan.",
    },
  },
  {
    id: "energy-solar",
    title: "Pelajari panel energi terbarukan",
    required: true,
    learningId: "energy-solar",
    guidance: {
      hint: "Temui panel energi terbarukan dan pelajari cara kerjanya.",
      why: "Energi terbarukan mengurangi emisi tanpa menghabiskan sumber daya alam.",
      targetLabel: "PANEL ENERGI TERBARUKAN",
      nextInstruction: "Bagus! Sekarang bicara dengan warga tentang hemat energi.",
    },
  },
  {
    id: "energy-household",
    title: "Bicara dengan warga tentang hemat energi",
    required: true,
    guidance: {
      hint: "Temui warga dan cari tahu bagaimana mereka menggunakan energi setiap hari.",
      why: "Efisiensi energi dimulai dari kebiasaan rumah tangga.",
      targetLabel: "WARGA DISTRIK ENERGI",
      nextInstruction: "Investigasi selesai! Sekarang rencanakan transisi energi yang bersih.",
    },
  },
];

const ENERGY_REQUIRED = ["energy-grid", "energy-solar", "energy-household"];

const ENERGY_DECISIONS: DecisionDefinition[] = defineDecisions([
  {
    id: "energy-solar-farm",
    title: "Bangun ladang surya komunitas",
    cost: 35,
    effects: { energyEfficiency: 12, environmentalAwareness: 8, biodiversity: 4 },
    explanation:
      "Energi terbarukan menaikkan efisiensi energi kota dan menurunkan emisi yang merusak ekosistem.",
    worldEffects: [
      { id: "fx-energy-solar", kind: "structure" as const, anchorId: "energy-solar-site", assetKey: "solar-farm", permanent: true },
    ],
    npcReactions: [
      { id: "react-energy-solar", npcId: "petugas-energi", decisionId: "energy-solar-farm", text: "Panel surya sudah terpasang, energi bersih masuk ke jaringan.", mood: "positive" as const },
    ],
    storyFlags: ["clean-energy"],
  },
  {
    id: "energy-efficiency-audit",
    title: "Audit efisiensi energi bangunan",
    cost: 20,
    effects: { energyEfficiency: 12, circularEconomy: 4 },
    explanation: "Audit menemukan pemborosan sehingga energi lebih efisien dan tidak ada daya terbuang.",
    worldEffects: [
      { id: "fx-energy-audit", kind: "signage" as const, anchorId: "energy-audit-site", assetKey: "audit-badge" },
    ],
    npcReactions: [
      { id: "react-energy-audit", npcId: "petugas-energi", decisionId: "energy-efficiency-audit", text: "Audit selesai, bangunan sudah lebih hemat energi.", mood: "positive" as const },
    ],
    storyFlags: ["energy-audited"],
  },
], ENERGY_REQUIRED);

// ============================================================
// Mission 06 — Circular City (Waste District, final chapter)
// ============================================================

const WASTE_OBJECTIVES: MissionObjective[] = [
  {
    id: "waste-chain",
    title: "Telusuri rantai produksi material",
    required: true,
    learningId: "waste-chain",
    guidance: {
      hint: "Ikuti alur material dari barang bekas sampai bahan baku baru di fasilitas daur ulang.",
      why: "Memahami rantai produksi menunjukkan di mana sebuah bahan bisa kembali berguna, bukan berakhir di TPA.",
      targetLabel: "RANTAI PRODUKSI",
      nextInstruction: "Bagus! Sekarang pelajari lini daur ulang.",
    },
  },
  {
    id: "waste-recycling",
    title: "Pelajari lini daur ulang",
    required: true,
    learningId: "waste-recycling",
    guidance: {
      hint: "Amati lini daur ulang dan bagaimana material dipisahkan serta diolah kembali.",
      why: "Daur ulang yang benar mengubah sampah menjadi sumber daya bagi industri.",
      targetLabel: "LINI DAUR ULANG",
      nextInstruction: "Bagus! Sekarang periksa fasilitas pemulihan material.",
    },
  },
  {
    id: "waste-mrf",
    title: "Periksa fasilitas pemulihan material",
    required: true,
    learningId: "waste-mrf",
    guidance: {
      hint: "Kunjungi fasilitas pemulihan material dan amati bagaimana sampah campuran dipilah mesin dan tangan.",
      why: "Semakin bersih pemilahan di sumber, semakin banyak material yang tertolong sebelum jadi residu.",
      targetLabel: "FASILITAS PEMULIHAN MATERIAL",
      nextInstruction: "Bagus! Sekarang bicara dengan pekerja daur ulang.",
    },
  },
  {
    id: "waste-worker",
    title: "Bicara dengan pekerja daur ulang",
    required: true,
    guidance: {
      hint: "Temui pekerja daur ulang dan dengarkan tantangan serta harapan mereka.",
      why: "Ekonomi sirkular bekerja bila pekerja dan industri ikut untung, bukan hanya lingkungan.",
      targetLabel: "PEKERJA DAUR ULANG",
      nextInstruction: "Investigasi selesai! Sekarang tentukan strategi ekonomi sirkular kota.",
    },
  },
];

const WASTE_REQUIRED = ["waste-chain", "waste-recycling", "waste-mrf", "waste-worker"];

const WASTE_DECISIONS: DecisionDefinition[] = defineDecisions([
  {
    id: "waste-circular-hub",
    title: "Bangun pusat ekonomi sirkular",
    cost: 40,
    effects: { circularEconomy: 16, wasteManagement: 12, environmentalAwareness: 4 },
    explanation:
      "Pusat sirkular menutup lingkaran: barang bekas diperbaiki dan dipakai ulang, residu ke TPA berkurang, dan lapangan kerja hijau tumbuh.",
    worldEffects: [
      { id: "fx-waste-circular", kind: "structure" as const, anchorId: "waste-circular-site", assetKey: "circular-hub", permanent: true },
    ],
    npcReactions: [
      { id: "react-waste-circular", npcId: "pekerja-daur-ulang", decisionId: "waste-circular-hub", text: "Sekarang barang bekas diperbaiki, bukan langsung dibuang.", mood: "positive" as const },
    ],
    storyFlags: ["circular-closed"],
  },
  {
    id: "waste-industrial-symbiosis",
    title: "Jalin simbiosis industri antar-pabrik",
    cost: 30,
    effects: { circularEconomy: 12, wasteManagement: 8, energyEfficiency: 4 },
    explanation:
      "Limbah satu industri menjadi bahan baku industri lain, sehingga material dan energi terpakai berulang.",
    worldEffects: [
      { id: "fx-waste-symbiosis", kind: "signage" as const, anchorId: "waste-symbiosis-site", assetKey: "symbiosis-board" },
    ],
    npcReactions: [
      { id: "react-waste-symbiosis", npcId: "pekerja-daur-ulang", decisionId: "waste-industrial-symbiosis", text: "Pabrik mulai bertukar material, bukan bersaing membuang.", mood: "positive" as const },
    ],
    storyFlags: ["industrial-symbiosis"],
  },
], WASTE_REQUIRED);

// ============================================================
// Definitions
// ============================================================

/** All six missions, in progression order. `unlocks` encodes the linear chain. */
export const MISSION_DEFINITIONS: MissionDefinition[] = [
  {
    id: "save-our-river",
    number: 1,
    objectives: RIVER_OBJECTIVES,
    decisions: RIVER_DECISIONS,
    completionRequirements: {
      learningIds: ["clue-drain", "clue-waste", "knowledge-eco"],
      decisionIds: RIVER_DECISIONS.map((decision) => decision.id),
      miniGame: true,
      reflection: true,
    },
    guidance: {
      briefing: {
        background:
          "Sungai di Nusantara Valley mulai keruh. Warga menduga ada limbah rumah tangga dan sampah yang masuk ke aliran sungai.",
        goal: "Cari sumber pencemaran, pelajari dampaknya, lalu pilih solusi yang paling tepat.",
        outcomes: [
          "Menjelaskan hubungan limbah rumah tangga dan kualitas air.",
          "Membandingkan pencegahan di sumber dengan pembersihan.",
          "Memilih solusi berbasis bukti investigasi.",
        ],
        npc: [
          { name: "Bu Sari", role: "Warga tepi sungai" },
          { name: "ECO", role: "Pendamping edukasi" },
        ],
        steps: [
          "Periksa saluran air limbah.",
          "Catat sampah di tepi sungai.",
          "Baca papan pengetahuan ECO.",
          "Bicara dengan Bu Sari.",
          "Kunjungi posko aksi warga.",
          "Pilih dan terapkan solusi.",
          "Tulis refleksi.",
        ],
        sdg: ["SDG 6.3", "SDG 6.b"],
      },
      learning: {
        title: "Pahami sumber pencemaran",
        instructions:
          "Lengkapi materi pada setiap petunjuk, lalu lulus mini-game investigasi untuk memastikan pemahamanmu.",
        why: "Keputusan yang baik lahir dari pemahaman, bukan tebakan.",
      },
      decision: {
        title: "Pilih solusi sungai",
        instructions:
          "Investigasi selesai! Buka Keputusan Kota dan pilih program yang paling sesuai dengan temuanmu.",
        why: "Setiap solusi punya biaya dan dampak berbeda bagi lingkungan dan warga.",
      },
      consequence: {
        title: "Lihat perubahan dunia",
        instructions:
          "Keputusan diterapkan! Perhatikan fasilitas baru di sekitar sungai dan reaksi warga.",
        why: "Keputusan kota mengubah dunia nyata di sekitarmu.",
      },
      reflection: {
        title: "Uji pemahaman & refleksi",
        instructions:
          "Selesaikan mini-game pembelajaran, lalu buka Jurnal dan tulis apa yang kamu pelajari tentang menjaga sungai.",
        why: "Refleksi mengubah pengalaman menjadi pemahaman yang bertahan.",
      },
      completion: {
        title: "Bab 1 selesai",
        instructions: "Sungai mulai membaik. Bab pendidikan menantimu di Distrik Pendidikan.",
        why: "Satu sungai bersih adalah awal dari kota yang lebih sehat.",
      },
    },
    unlocks: "zero-waste-neighborhood",
  },
  {
    id: "zero-waste-neighborhood",
    number: 2,
    objectives: MARKET_OBJECTIVES,
    decisions: MARKET_DECISIONS,
    completionRequirements: {
      learningIds: ["market-sorting", "market-organic"],
      decisionIds: MARKET_DECISIONS.map((decision) => decision.id),
      miniGame: true,
      reflection: true,
    },
    guidance: {
      briefing: {
        background:
          "Pasar Nusantara Valley menghasilkan banyak sampah setiap hari. Sebagian sampah organik tercampur dan menumpuk.",
        goal: "Pahami masalah sampah pasar, lalu pilih program pengelolaan yang paling efektif.",
        outcomes: [
          "Menjelaskan manfaat pemilahan sampah.",
          "Membedakan sampah organik dan anorganik.",
          "Memilih solusi pengurangan sampah dari sumber.",
        ],
        npc: [
          { name: "Pak Budi", role: "Pedagang pasar" },
          { name: "ECO", role: "Pendamping edukasi" },
        ],
        steps: [
          "Amati tempat pemilahan sampah.",
          "Pelajari sampah organik pasar.",
          "Bicara dengan pedagang.",
          "Selesaikan mini-game.",
          "Pilih program pengelolaan.",
          "Lihat perubahan pasar.",
          "Tulis refleksi.",
        ],
        sdg: ["SDG 12.5", "SDG 11.6"],
      },
      learning: {
        title: "Pahami sampah pasar",
        instructions: "Lengkapi materi pemilahan dan sampah organik, lalu lulus mini-game sortir sampah.",
        why: "Memilah dengan benar adalah dasar pengelolaan sampah yang efektif.",
      },
      decision: {
        title: "Pilih solusi sampah",
        instructions:
          "Investigasi selesai! Buka Keputusan Kota dan bantu warga pasar memilih solusi pengelolaan sampah.",
        why: "Mengurangi sampah dari sumber lebih efektif daripada hanya membersihkan setelah menumpuk.",
      },
      consequence: {
        title: "Lihat perubahan pasar",
        instructions: "Keputusan diterapkan! Perhatikan fasilitas baru dan reaksi pedagang di pasar.",
        why: "Program yang tepat mengubah cara pasar mengelola sampah.",
      },
      reflection: {
        title: "Uji pemahaman & refleksi",
        instructions:
          "Selesaikan mini-game pemilahan, lalu buka Jurnal dan jawab: mengapa mengurangi sampah dari sumbernya lebih efektif daripada hanya membersihkan setelah menumpuk?",
        why: "Refleksi membantu kebiasaan baik bertahan.",
      },
      completion: {
        title: "Bab 2 selesai",
        instructions: "Pasar lebih bersih. Sekarang giliran sekolah menumbuhkan kesadaran warga.",
        why: "Pasar minim sampah menular ke lingkungan sekitarnya.",
      },
    },
    unlocks: "clean-water-lessons",
  },
  {
    id: "clean-water-lessons",
    number: 3,
    objectives: EDUCATION_OBJECTIVES,
    decisions: EDUCATION_DECISIONS,
    completionRequirements: {
      learningIds: ["edu-awareness", "edu-water"],
      decisionIds: EDUCATION_DECISIONS.map((decision) => decision.id),
      miniGame: true,
      reflection: true,
    },
    guidance: {
      briefing: {
        background:
          "Sekolah di Distrik Pendidikan ingin menjadi pusat belajar lingkungan, tetapi belum punya program yang terarah.",
        goal: "Pelajari bagaimana sekolah menumbuhkan kesadaran lingkungan, lalu pilih program pendidikan yang paling kuat.",
        outcomes: [
          "Menjelaskan mengapa kesadaran lingkungan perlu dibangun lebih awal.",
          "Membaca indikator kualitas air sederhana.",
          "Memilih program pendidikan lingkungan yang berdampak luas.",
        ],
        npc: [
          { name: "Bu Guru", role: "Guru sekolah lingkungan" },
          { name: "ECO", role: "Pendamping edukasi" },
        ],
        steps: [
          "Amati kelas hijau sekolah.",
          "Pelajari pemantauan kualitas air.",
          "Bicara dengan Bu Guru.",
          "Selesaikan mini-game.",
          "Pilih program pendidikan.",
          "Lihat dampak ke kota.",
          "Tulis refleksi.",
        ],
        sdg: ["SDG 4.7", "SDG 6.b"],
      },
      learning: {
        title: "Pahami pendidikan lingkungan",
        instructions: "Lengkapi materi kelas hijau dan pemantauan air, lalu lulus mini-game pembelajaran lingkungan.",
        why: "Kesadaran yang tumbuh dari sekolah menyebar ke rumah dan kota.",
      },
      decision: {
        title: "Pilih program pendidikan",
        instructions:
          "Investigasi selesai! Buka Keputusan Kota dan pilih program pendidikan lingkungan yang paling berdampak.",
        why: "Program yang tepat mengubah siswa menjadi penggerak perubahan.",
      },
      consequence: {
        title: "Lihat dampaknya ke kota",
        instructions: "Keputusan diterapkan! Perhatikan sekolah hijau baru dan bagaimana kesadaran warga naik.",
        why: "Pendidikan mengubah banyak dimensi kota sekaligus.",
      },
      reflection: {
        title: "Uji pemahaman & refleksi",
        instructions:
          "Selesaikan mini-game pembelajaran lingkungan, lalu buka Jurnal dan tulis bagaimana pendidikan mengubah cara kota menjaga lingkungan.",
        why: "Refleksi menautkan ilmu dengan tindakan.",
      },
      completion: {
        title: "Bab 3 selesai",
        instructions: "Sekolah menjadi jantung kesadaran kota. Saatnya menghijaukan ruang terbuka.",
        why: "Pengetahuan yang dibagi adalah kekuatan kota.",
      },
    },
    unlocks: "grow-the-green",
  },
  {
    id: "grow-the-green",
    number: 4,
    objectives: GREEN_OBJECTIVES,
    decisions: GREEN_DECISIONS,
    completionRequirements: {
      learningIds: ["green-biodiversity", "green-nursery"],
      decisionIds: GREEN_DECISIONS.map((decision) => decision.id),
      miniGame: true,
      reflection: true,
    },
    guidance: {
      briefing: {
        background:
          "Ruang hijau Nusantara Valley menyusut. Pepohonan berkurang dan keanekaragaman hayati kota menurun.",
        goal: "Pelajari pentingnya ruang hijau dan keanekaragaman hayati, lalu pilih program penghijauan terbaik.",
        outcomes: [
          "Menjelaskan manfaat pepohonan bagi kota.",
          "Memilih tanaman lokal yang mendukung keanekaragaman hayati.",
          "Memilih program ruang hijau yang bertahan lama.",
        ],
        npc: [
          { name: "Perawat Taman", role: "Pengelola ruang hijau" },
          { name: "ECO", role: "Pendamping edukasi" },
        ],
        steps: [
          "Amati tajuk pohon kota.",
          "Pelajari pembibitan tanaman.",
          "Bicara dengan perawat taman.",
          "Selesaikan mini-game.",
          "Pilih program penghijauan.",
          "Lihat kota menghijau.",
          "Tulis refleksi.",
        ],
        sdg: ["SDG 15.5", "SDG 11.7"],
      },
      learning: {
        title: "Pahami keanekaragaman hayati",
        instructions: "Lengkapi materi tajuk pohon dan pembibitan, lalu lulus mini-game keanekaragaman hayati.",
        why: "Ruang hijau yang dipikirkan matang mendukung kehidupan, bukan sekadar dekorasi.",
      },
      decision: {
        title: "Pilih program penghijauan",
        instructions:
          "Investigasi selesai! Buka Keputusan Kota dan pilih program ruang hijau yang paling sesuai untuk kota.",
        why: "Menanam yang benar sekarang lebih baik daripada menyesal nanti.",
      },
      consequence: {
        title: "Lihat kota menghijau",
        instructions: "Keputusan diterapkan! Perhatikan hutan kota dan koridor hijau baru.",
        why: "Ruang hijau mengubah suhu, air, dan kehidupan kota.",
      },
      reflection: {
        title: "Uji pemahaman & refleksi",
        instructions:
          "Selesaikan mini-game keanekaragaman hayati, lalu buka Jurnal dan tulis mengapa keanekaragaman hayati penting bagi kota.",
        why: "Refleksi memperkuat rasa memiliki ruang hijau.",
      },
      completion: {
        title: "Bab 4 selesai",
        instructions: "Kota kembali menghijau. Sekarang tiba saatnya menyalakan energi bersih.",
        why: "Kota yang hijau dan sadar siap melangkah ke energi bersih.",
      },
    },
    unlocks: "power-the-future",
  },
  {
    id: "power-the-future",
    number: 5,
    objectives: ENERGY_OBJECTIVES,
    decisions: ENERGY_DECISIONS,
    completionRequirements: {
      learningIds: ["energy-grid", "energy-solar"],
      decisionIds: ENERGY_DECISIONS.map((decision) => decision.id),
      miniGame: true,
      reflection: true,
    },
    guidance: {
      briefing: {
        background:
          "Kebutuhan listrik Nusantara Valley terus naik. Sebagian energi masih dari sumber yang menimbulkan emisi.",
        goal: "Pahami sumber energi kota dan rencanakan transisi ke energi yang lebih bersih.",
        outcomes: [
          "Menjelaskan perbedaan energi terbarukan dan tidak terbarukan.",
          "Menghubungkan efisiensi energi dengan pengurangan emisi.",
          "Memilih rencana energi yang seimbang.",
        ],
        npc: [
          { name: "Petugas Energi", role: "Pengelola jaringan listrik" },
          { name: "Warga Distrik Energi", role: "Pengguna energi harian" },
          { name: "ECO", role: "Pendamping edukasi" },
        ],
        steps: [
          "Periksa jaringan listrik.",
          "Pelajari panel energi terbarukan.",
          "Bicara dengan warga.",
          "Selesaikan mini-game.",
          "Pilih rencana energi.",
          "Lihat perubahan distrik.",
          "Tulis refleksi.",
        ],
        sdg: ["SDG 7.2", "SDG 7.3"],
      },
      learning: {
        title: "Pahami energi bersih",
        instructions: "Lengkapi materi jaringan dan energi terbarukan, lalu lulus mini-game solusi energi.",
        why: "Transisi energi butuh pemahaman, bukan sekadar mengganti sumber.",
      },
      decision: {
        title: "Pilih rencana energi",
        instructions:
          "Investigasi selesai! Buka Keputusan Kota dan pilih rencana energi yang paling seimbang.",
        why: "Setiap pilihan energi punya dampak pada emisi dan efisiensi.",
      },
      consequence: {
        title: "Lihat perubahan distrik",
        instructions: "Keputusan diterapkan! Perhatikan fasilitas energi baru dan reaksi warga.",
        why: "Energi bersih terlihat dari perubahan nyata di distrik.",
      },
      reflection: {
        title: "Uji pemahaman & refleksi",
        instructions:
          "Selesaikan mini-game energi, lalu buka Jurnal dan tulis bagaimana pilihan energimu memengaruhi masa depan kota.",
        why: "Refleksi menutup perjalanan belajar energi.",
      },
      completion: {
        title: "Bab 5 selesai",
        instructions: "Energi lebih bersih. Bab terakhir menantimu di Distrik Sampah.",
        why: "Energi bersih menguatkan seluruh kota.",
      },
    },
    unlocks: "circular-city",
  },
  {
    id: "circular-city",
    number: 6,
    objectives: WASTE_OBJECTIVES,
    decisions: WASTE_DECISIONS,
    completionRequirements: {
      learningIds: ["waste-chain", "waste-recycling", "waste-mrf"],
      decisionIds: WASTE_DECISIONS.map((decision) => decision.id),
      miniGame: true,
      reflection: true,
    },
    guidance: {
      briefing: {
        background:
          "Ini babak terakhir. Distrik Sampah memegang kunci: sampah kota tidak berakhir, ia berpindah dan berubah bentuk. Rantai linier 'ambil-pakai-buang' harus diputus lalu diubah menjadi lingkaran.",
        goal: "Telusuri rantai produksi material, pelajari daur ulang, lalu tutup lingkaran ekonomi sirkular kota.",
        outcomes: [
          "Menjelaskan rantai produksi dari bahan baku sampai residu.",
          "Membedakan daur ulang, pakai ulang, dan perbaikan.",
          "Merancang strategi ekonomi sirkular yang menguntungkan lingkungan dan warga.",
        ],
        npc: [
          { name: "Pekerja Daur Ulang", role: "Operator fasilitas pemulihan" },
          { name: "ECO", role: "Pendamping edukasi" },
        ],
        steps: [
          "Telusuri rantai produksi material.",
          "Pelajari lini daur ulang.",
          "Periksa fasilitas pemulihan material.",
          "Bicara dengan pekerja daur ulang.",
          "Selesaikan mini-game ekonomi sirkular.",
          "Pilih strategi sirkular.",
          "Tulis refleksi dan lihat Laporan Akhir Kota.",
        ],
        sdg: ["SDG 12.5", "SDG 9.4"],
      },
      learning: {
        title: "Pahami ekonomi sirkular",
        instructions: "Lengkapi materi rantai produksi, daur ulang, dan pemulihan material, lalu lulus mini-game sirkular.",
        why: "Kota berkelanjutan mengubah sampah menjadi sumber daya, bukan beban.",
      },
      decision: {
        title: "Pilih strategi sirkular",
        instructions:
          "Investigasi selesai! Buka Keputusan Kota dan tentukan strategi ekonomi sirkular kota.",
        why: "Ini keputusan puncak yang menentukan warisan kotamu.",
      },
      consequence: {
        title: "Lihat lingkaran tertutup",
        instructions: "Keputusan diterapkan! Perhatikan pusat sirkular dan aliran material yang mulai berulang.",
        why: "Ekonomi sirkular mengubah sampah menjadi peluang.",
      },
      reflection: {
        title: "Uji pemahaman & refleksi",
        instructions:
          "Selesaikan mini-game ekonomi sirkular, lalu buka Jurnal dan tulis bagaimana kotamu bisa menutup lingkaran material.",
        why: "Refleksi menutup perjalanan enam bab.",
      },
      completion: {
        title: "Kampanye selesai",
        instructions: "Semua bab selesai. Lihat Laporan Akhir Kota untuk mengetahui akhir ceritamu.",
        why: "Kota berkelanjutan adalah hasil dari banyak keputusan kecil.",
      },
    },
  },
];

/** The mission every new game starts with. */
export const FIRST_MISSION_ID = MISSION_DEFINITIONS[0].id;

/** Eco Coin reward granted once when a mission completes (AD-13). */
export const MISSION_COMPLETE_REWARD = 60;

/** The mission that ends the campaign (no `unlocks`). */
export const FINAL_MISSION_ID: MissionId = MISSION_DEFINITIONS[MISSION_DEFINITIONS.length - 1].id;

export function getMissionDefinition(id: string): MissionDefinition | undefined {
  return MISSION_DEFINITIONS.find((mission) => mission.id === id);
}

/** Looks up a decision across every mission. */
export function getDecisionDefinition(decisionId: string): DecisionDefinition | undefined {
  for (const mission of MISSION_DEFINITIONS) {
    const found = mission.decisions.find((decision) => decision.id === decisionId);
    if (found) return found;
  }
  return undefined;
}

/** Maps a stable objective id to its mission. */
export function findMissionByObjective(objectiveId: string): MissionDefinition | undefined {
  return MISSION_DEFINITIONS.find((mission) => mission.objectives.some((o) => o.id === objectiveId));
}

/** Maps a decision id to the mission that owns it. */
export function findMissionByDecision(decisionId: string): MissionDefinition | undefined {
  return MISSION_DEFINITIONS.find((mission) => mission.decisions.some((d) => d.id === decisionId));
}

/** Collects every decision id defined in data. */
export function allDecisionIds(): string[] {
  return MISSION_DEFINITIONS.flatMap((mission) => mission.decisions.map((decision) => decision.id));
}

/** Required objective titles the player has not completed yet. */
export function missingPrerequisites(progression: ProgressionState, decision: DecisionDefinition): string[] {
  const required = decision.requiredObjectives ?? [];
  if (required.length === 0) return [];
  const mission = findMissionByDecision(decision.id);
  if (!mission) return required;
  const progress = progression.missions[mission.id];
  if (!progress) return required;
  return required
    .filter((objectiveId) => progress.objectives[objectiveId] !== "completed")
    .map((objectiveId) => mission.objectives.find((objective) => objective.id === objectiveId)?.title ?? objectiveId);
}

export function isDecisionAvailable(progression: ProgressionState, decision: DecisionDefinition): boolean {
  return missingPrerequisites(progression, decision).length === 0;
}
