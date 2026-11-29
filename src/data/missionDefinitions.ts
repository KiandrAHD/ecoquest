import type { DecisionDefinition, MissionDefinition, MissionObjective, ProgressionState } from "@/domain/types";

const defineDecisions = (decisions: DecisionDefinition[], requiredObjectives: string[]): DecisionDefinition[] =>
  decisions.map((decision) => ({ ...decision, requiredObjectives }));

/**
 * Static, testable mission data.
 *
 * Every objective id is stable and matches the world hotspot id emitted by
 * Phaser, so a discovery maps to progress without any fuzzy matching. Every
 * decision effect lives here as plain data: the simulation engine never invents
 * a delta, it only sums what the data declares.
 */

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
    effects: { environment: 14, economy: -4, resourceEfficiency: 8 },
    explanation:
      "Pengolahan limbah menurunkan pencemaran di sumbernya, tetapi memerlukan biaya pembangunan sehingga ekonomi sedikit berkurang.",
    // Fasilitas permanen: tetap ada meski misi di-replay.
    worldEffects: [
      { id: "fx-river-treatment", kind: "structure" as const, anchorId: "river-treatment-site", assetKey: "treatment-plant", permanent: true },
    ],
    npcReactions: [
      { id: "react-river-treatment", npcId: "bu-sari", decisionId: "river-waste-treatment", text: "Akhirnya limbah diolah di sumbernya, sungai kami bisa pulih.", mood: "positive" as const },
    ],
  },
  {
    id: "river-community-drive",
    title: "Gerakan bersih sungai bersama warga",
    cost: 15,
    effects: { community: 12, environment: 4 },
    explanation:
      "Aksi warga memperkuat kebersamaan dan langsung mengurangi sampah di sungai.",
    worldEffects: [
      { id: "fx-river-cleanup", kind: "cleanup" as const, anchorId: "river-cleanup-site", assetKey: "cleanup-crew" },
    ],
    npcReactions: [
      { id: "react-river-cleanup", npcId: "bu-sari", decisionId: "river-community-drive", text: "Warga bergotong royong membersihkan sungai hari ini.", mood: "positive" as const },
    ],
  },
  {
    id: "river-sorting-program",
    title: "Program pemilahan sampah desa",
    cost: 20,
    effects: { resourceEfficiency: 10, environment: 6, community: 4 },
    explanation:
      "Pemilahan dari sumber meningkatkan efisiensi sumber daya dan membantu menjaga air tetap bersih.",
    worldEffects: [
      { id: "fx-river-sorting", kind: "signage" as const, anchorId: "river-sorting-site", assetKey: "sorting-sign" },
    ],
    npcReactions: [
      { id: "react-river-sorting", npcId: "bu-sari", decisionId: "river-sorting-program", text: "Sekarang kami memilah sampah sebelum dibuang.", mood: "positive" as const },
    ],
  },
], RIVER_REQUIRED);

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
    effects: { environment: 12, resourceEfficiency: 8, economy: 3 },
    explanation:
      "Kompos mengubah sampah organik menjadi sumber daya, mengurangi beban lingkungan sekaligus menambah nilai ekonomi.",
    worldEffects: [
      { id: "fx-market-compost", kind: "structure" as const, anchorId: "market-compost-site", assetKey: "compost-hub", permanent: true },
    ],
    npcReactions: [
      { id: "react-market-compost", npcId: "pak-tani", decisionId: "market-compost", text: "Sampah organik pasar kini jadi kompos untuk kebun.", mood: "positive" as const },
    ],
  },
  {
    id: "market-reduce-packaging",
    title: "Kampanye kurangi kemasan sekali pakai",
    cost: 18,
    effects: { community: 8, environment: 6, resourceEfficiency: 5 },
    explanation: "Mengurangi kemasan dari sumber menurunkan volume sampah dan menggerakkan kebiasaan warga.",
    worldEffects: [
      { id: "fx-market-packaging", kind: "signage" as const, anchorId: "market-packaging-site", assetKey: "refill-sign" },
    ],
    npcReactions: [
      { id: "react-market-packaging", npcId: "pak-tani", decisionId: "market-reduce-packaging", text: "Pembeli mulai membawa wadah sendiri ke pasar.", mood: "positive" as const },
    ],
  },
], MARKET_REQUIRED);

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
    effects: { environment: 14, resourceEfficiency: 12, economy: -5 },
    explanation:
      "Energi terbarukan mengurangi emisi dan menaikkan efisiensi, dengan investasi awal yang membebani ekonomi.",
    worldEffects: [
      { id: "fx-energy-solar", kind: "structure" as const, anchorId: "energy-solar-site", assetKey: "solar-farm", permanent: true },
    ],
    npcReactions: [
      { id: "react-energy-solar", npcId: "petugas-energi", decisionId: "energy-solar-farm", text: "Panel surya sudah terpasang, energi bersih masuk ke jaringan.", mood: "positive" as const },
    ],
  },
  {
    id: "energy-efficiency-audit",
    title: "Audit efisiensi energi bangunan",
    cost: 20,
    effects: { resourceEfficiency: 10, economy: 6 },
    explanation: "Audit menemukan pemborosan sehingga energi dan biaya lebih efisien.",
    worldEffects: [
      { id: "fx-energy-audit", kind: "signage" as const, anchorId: "energy-audit-site", assetKey: "audit-badge" },
    ],
    npcReactions: [
      { id: "react-energy-audit", npcId: "petugas-energi", decisionId: "energy-efficiency-audit", text: "Audit selesai, bangunan sudah lebih hemat energi.", mood: "positive" as const },
    ],
  },
], ENERGY_REQUIRED);

/** Extra, declarative completion gates from the GDD (learning, decision, reflection). */
const RIVER_COMPLETION = {
  learningIds: ["clue-drain", "clue-waste", "knowledge-eco"],
  decisionIds: RIVER_DECISIONS.map((decision) => decision.id),
  miniGame: true,
  reflection: true,
};

/** All missions, in progression order. `unlocks` encodes the GDD chain. */
export const MISSION_DEFINITIONS: MissionDefinition[] = [
  {
    id: "save-our-river",
    number: 1,
    objectives: RIVER_OBJECTIVES,
    decisions: RIVER_DECISIONS,
    completionRequirements: RIVER_COMPLETION,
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
        why: "Setiap solusi punya biaya dan dampak berbeda bagi lingkungan, ekonomi, dan warga.",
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
        title: "Misi selesai",
        instructions: "Semua syarat terpenuhi. Lanjutkan ke misi berikutnya saat siap.",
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
        title: "Misi selesai",
        instructions: "Semua syarat terpenuhi. Lanjutkan ke misi energi saat siap.",
        why: "Pasar minim sampah menular ke lingkungan sekitarnya.",
      },
    },
    unlocks: "power-the-future",
  },
  {
    id: "power-the-future",
    number: 3,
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
        why: "Setiap pilihan energi punya dampak pada emisi, biaya, dan efisiensi.",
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
        title: "Misi selesai",
        instructions: "Semua misi utama selesai. Lihat rangkuman perjalananmu di layar penutup.",
        why: "Kota yang lebih hijau adalah hasil dari banyak keputusan kecil.",
      },
    },
  },
];

/** The mission every new game starts with. */
export const FIRST_MISSION_ID = MISSION_DEFINITIONS[0].id;

/** Eco Coin reward granted once when a mission completes (AD-13). */
export const MISSION_COMPLETE_REWARD = 60;

/** The mission every new game starts with. */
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
