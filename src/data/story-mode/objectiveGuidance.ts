/**
 * Player-facing objective guidance (Bahasa Indonesia).
 *
 * Supplemental to the quest definitions: titles/descriptions/targets still live
 * in `questDefinitions.ts`. This registry only adds the *actionable* layer the
 * HUD and hint system surface — the verb, the route wording, the arrival prompt,
 * completion feedback, and the recovery hint when a route is blocked.
 *
 * Every objective must have an entry; `validateStoryContent` and
 * `tests/unit/storyObjectiveGuidance.test.ts` enforce that no mandatory
 * objective can silently fall back to generic copy.
 */
export type StoryGuidanceTargetType =
  | "npc"
  | "interactable"
  | "location"
  | "collectible"
  | "region-exit"
  | "dialogue"
  | "choice";

export interface StoryObjectiveGuidance {
  objectiveId: string;
  title: string;
  /** Short, actionable line: what to do, in player-facing Indonesian. */
  instruction: string;
  /** Context-aware hint shown by "Apa yang harus saya lakukan?". */
  hint: string;
  targetType: StoryGuidanceTargetType;
  /** Prompt shown when the player is within arrival range. */
  arrivalInstruction?: string;
  /** What changed, shown after the objective completes (important beats). */
  completionFeedback?: string;
  /** Where the story leads next, mentioned in the journal/HUD. */
  nextStepDescription?: string;
  /**
   * For `choice`/`dialogue` objectives that have no direct world target: the
   * NPC or object to return to. Lets the HUD draw a real (not fake) route to
   * the conversation instead of showing nothing.
   */
  talkToTargetId?: string;
  /** Specific recovery line when A* cannot reach the target. */
  recoveryHint?: string;
}

export const STORY_OBJECTIVE_GUIDANCE: StoryObjectiveGuidance[] = [
  // ===== Greenhaven Village =====
  {
    objectiveId: "talk-aruna",
    title: "Temui Aruna",
    instruction: "Temui Aruna di balai desa untuk memulai penyelidikan sungai.",
    hint: "Aruna berdiri dekat balai desa, sedikit ke utara alun-alun. Ikuti garis emas, lalu tekan E untuk berbicara.",
    targetType: "npc",
    arrivalInstruction: "Kamu sudah dekat Aruna. Tekan E untuk berbicara.",
    completionFeedback: "Aruna menjelaskan bahwa sungai desa mulai keruh.",
    nextStepDescription: "Periksa dua bukti di tepian sungai.",
  },
  {
    objectiveId: "clue-silt",
    title: "Periksa Endapan Lumpur",
    instruction: "Periksa endapan lumpur gelap di tepian sungai.",
    hint: "Turun ke tepian sungai barat daya dan dekati gundukan lumpur bertanda. Tekan E untuk memeriksanya.",
    targetType: "interactable",
    arrivalInstruction: "Kamu berada di endapan lumpur. Tekan E untuk memeriksa.",
    completionFeedback: "Endapan menandakan bahan organik yang membusuk terlalu cepat.",
    nextStepDescription: "Periksa busa di permukaan air.",
    recoveryHint: "Endapan ada di tepian selatan. Ikuti jalur desa ke selatan lalu menuju sungai.",
  },
  {
    objectiveId: "clue-foam",
    title: "Periksa Busa Sungai",
    instruction: "Periksa busa di permukaan air dekat jembatan.",
    hint: "Busa menumpuk di bebatuan dekat jembatan. Dekati tanda tujuan dan tekan E untuk memeriksanya.",
    targetType: "interactable",
    arrivalInstruction: "Kamu berada di titik busa. Tekan E untuk memeriksa.",
    completionFeedback: "Busa menunjukkan air membawa limbah rumah tangga.",
    nextStepDescription: "Laporkan temuanmu ke Pak Rangga.",
    recoveryHint: "Seberangi jembatan di tengah desa, lalu dekati tepian timur.",
  },
  {
    objectiveId: "talk-rangga",
    title: "Lapor ke Pak Rangga",
    instruction: "Bawa temuanmu ke Pak Rangga di dekat pasar.",
    hint: "Pak Rangga berdiri di barat laut alun-alun. Ikuti garis emas, lalu tekan E untuk melapor.",
    targetType: "npc",
    arrivalInstruction: "Kamu sudah dekat Pak Rangga. Tekan E untuk melapor.",
    completionFeedback: "Pak Rangga menerima bukti dan siap memutuskan rencana warga.",
    nextStepDescription: "Putuskan rencana warga Greenhaven.",
  },
  {
    objectiveId: "choose-plan",
    title: "Putuskan Rencana Warga",
    instruction: "Putuskan rencana warga Greenhaven bersama Pak Rangga.",
    hint: "Temui Pak Rangga dan selesaikan percakapan untuk memilih rencana. Tekan E saat dekat.",
    targetType: "choice",
    talkToTargetId: "rangga",
    arrivalInstruction: "Pilih rencana dalam percakapan dengan Pak Rangga.",
    completionFeedback: "Greenhaven memilih langkah pertamanya.",
    nextStepDescription: "Jalan menuju Whispering Woods terbuka.",
  },
  {
    objectiveId: "collect-compass",
    title: "Temukan Kompas Tua",
    instruction: "Temukan Kompas Tua di dekat sumur lama desa.",
    hint: "Kompas berada di sisi timur desa dekat sumur lama. Ikuti garis emas, lalu tekan E untuk mengambilnya.",
    targetType: "collectible",
    arrivalInstruction: "Kamu dekat Kompas Tua. Tekan E untuk mengambilnya.",
    completionFeedback: "Kompas tua tersimpan di jurnal.",
  },
  {
    objectiveId: "discover-well",
    title: "Temukan Sumur Lama",
    instruction: "Temukan Sumur Lama desa di sisi timur.",
    hint: "Sumur lama berada di timur desa. Dekati penandanya sampai lokasi tercatat di jurnal.",
    targetType: "location",
    arrivalInstruction: "Kamu berada di Sumur Lama; lokasi tercatat di jurnal.",
  },
  {
    objectiveId: "discover-square",
    title: "Catat Alun-Alun Desa",
    instruction: "Catat Alun-Alun Desa sebagai lokasi penting.",
    hint: "Berjalan ke tengah alun-alun; lokasi akan tercatat otomatis.",
    targetType: "location",
    arrivalInstruction: "Alun-Alun Desa tercatat di jurnal.",
  },
  {
    objectiveId: "discover-bank",
    title: "Catat Tepian Sungai",
    instruction: "Catat Tepian Sungai sebagai lokasi penting.",
    hint: "Dekati tepian sungai di selatan desa; lokasi tercatat otomatis.",
    targetType: "location",
    arrivalInstruction: "Tepian Sungai tercatat di jurnal.",
  },

  // ===== Whispering Woods =====
  {
    objectiveId: "talk-nara",
    title: "Temui Nara",
    instruction: "Temui Nara di pos peneliti tepi hutan (barat).",
    hint: "Nara berada di pos peneliti di barat hutan. Ikuti garis emas, lalu tekan E untuk berbicara.",
    targetType: "npc",
    arrivalInstruction: "Kamu sudah dekat Nara. Tekan E untuk berbicara.",
    completionFeedback: "Nara menjelaskan pohon sakit dan koridor hewan yang terputus.",
    nextStepDescription: "Periksa pohon sakit di area terbuka tengah.",
  },
  {
    objectiveId: "inspect-sick-tree",
    title: "Periksa Pohon Sakit",
    instruction: "Periksa pohon sakit di tengah hutan.",
    hint: "Pohon sakit ada di bagian utara area terbuka tengah. Dekati tanda tujuan dan tekan E.",
    targetType: "interactable",
    arrivalInstruction: "Kamu berada di pohon sakit. Tekan E untuk memeriksa.",
    completionFeedback: "Pohon sakit kehilangan air dan naungan.",
    nextStepDescription: "Cari koridor hewan tersembunyi di selatan.",
    recoveryHint: "Ikuti jalur utama ke tengah hutan, lalu ambil cabang ke utara.",
  },
  {
    objectiveId: "reach-grove",
    title: "Temukan Koridor Tersembunyi",
    instruction: "Temukan koridor hewan tersembunyi di selatan hutan.",
    hint: "Ikuti jalur ke selatan menuju koridor tersembunyi; lokasi tercatat saat kamu memasukinya.",
    targetType: "location",
    arrivalInstruction: "Kamu memasuki koridor hewan tersembunyi.",
    recoveryHint: "Dari area tengah, ambil jalur selatan menuju jembatan kecil.",
  },
  {
    objectiveId: "collect-logbook",
    title: "Temukan Buku Catatan Hutan",
    instruction: "Temukan Buku Catatan Hutan milik Nara.",
    hint: "Buku catatan ada di dekat jalur lama. Ikuti garis emas, lalu tekan E untuk mengambilnya.",
    targetType: "collectible",
    arrivalInstruction: "Kamu dekat Buku Catatan Hutan. Tekan E untuk mengambilnya.",
  },

  // ===== Silverstream River =====
  {
    objectiveId: "talk-sari",
    title: "Temui Dr. Sari",
    instruction: "Temui Dr. Sari di tepi barat sungai.",
    hint: "Dr. Sari berada di tepi barat Silverstream. Ikuti garis emas, lalu tekan E untuk berbicara.",
    targetType: "npc",
    arrivalInstruction: "Kamu sudah dekat Dr. Sari. Tekan E untuk berbicara.",
    completionFeedback: "Dr. Sari meminta sampel dari hulu dan hilir.",
    nextStepDescription: "Ambil sampel hulu dan hilir untuk dibandingkan.",
  },
  {
    objectiveId: "sample-upstream",
    title: "Ambil Sampel Hulu",
    instruction: "Ambil sampel air di titik hulu (barat).",
    hint: "Dekati titik hulu bertanda di tepi barat, lalu tekan E untuk mengambil sampel.",
    targetType: "interactable",
    arrivalInstruction: "Kamu berada di titik hulu. Tekan E untuk mengambil sampel.",
    completionFeedback: "Sampel hulu diambil; airnya masih jernih.",
    nextStepDescription: "Ambil sampel di titik hilir.",
    recoveryHint: "Seberangi jembatan barat, lalu dekati tepian selatan di titik hulu.",
  },
  {
    objectiveId: "sample-downstream",
    title: "Ambil Sampel Hilir",
    instruction: "Ambil sampel air di titik hilir (timur).",
    hint: "Ikuti jalur ke sisi timur sungai, lewati jembatan yang ditandai, lalu tekan E di titik hilir.",
    targetType: "interactable",
    arrivalInstruction: "Kamu berada di titik hilir. Tekan E untuk mengambil sampel.",
    completionFeedback: "Sampel hilir diambil; airnya keruh dan berbau.",
    nextStepDescription: "Bandingkan hasil bersama Dr. Sari.",
    recoveryHint: "Gunakan jembatan timur untuk menyeberang, lalu dekati tepian selatan.",
  },
  {
    objectiveId: "choose-river",
    title: "Putuskan Langkah Sungai",
    instruction: "Putuskan langkah perbaikan sungai bersama Dr. Sari.",
    hint: "Temui Dr. Sari dan selesaikan percakapan untuk memilih langkah. Tekan E saat dekat.",
    targetType: "choice",
    talkToTargetId: "sari",
    arrivalInstruction: "Pilih langkah perbaikan dalam percakapan dengan Dr. Sari.",
    completionFeedback: "Langkah perbaikan Silverstream disepakati.",
    nextStepDescription: "Jalan menuju Emberfield Town terbuka.",
  },
  {
    objectiveId: "collect-gauge",
    title: "Temukan Alat Ukur Sungai",
    instruction: "Temukan Alat Ukur Sungai di tepi utara.",
    hint: "Alat ukur berada di tepi utara dekat papan informasi. Ikuti garis emas, lalu tekan E.",
    targetType: "collectible",
    arrivalInstruction: "Kamu dekat Alat Ukur Sungai. Tekan E untuk mengambilnya.",
  },

  // ===== Emberfield Town =====
  {
    objectiveId: "talk-suri",
    title: "Temui Bu Suri",
    instruction: "Temui Bu Suri di pasar Emberfield.",
    hint: "Bu Suri berdiri di dekat los pasar. Ikuti garis emas, lalu tekan E untuk berbicara.",
    targetType: "npc",
    arrivalInstruction: "Kamu sudah dekat Bu Suri. Tekan E untuk berbicara.",
    completionFeedback: "Bu Suri menjelaskan masalah sampah pasar.",
    nextStepDescription: "Periksa tempat pemilahan sampah.",
  },
  {
    objectiveId: "interact-sorting",
    title: "Periksa Tempat Pemilahan",
    instruction: "Periksa tempat pemilahan sampah di pasar.",
    hint: "Tempat pemilahan berada di dekat los pasar. Dekati dan tekan E untuk memeriksanya.",
    targetType: "interactable",
    arrivalInstruction: "Kamu berada di tempat pemilahan. Tekan E untuk memeriksa.",
    completionFeedback: "Hanya ada dua wadah; bahan berguna tercampur.",
    nextStepDescription: "Putuskan cara mengelola sampah.",
    recoveryHint: "Dari alun-alun pasar, dekati deretan los di sisi timur.",
  },
  {
    objectiveId: "choose-emberfield",
    title: "Putuskan Pengelolaan Sampah",
    instruction: "Putuskan cara mengelola sampah Emberfield.",
    hint: "Periksa kembali tempat pemilahan dan pilih cara pengelolaan dalam percakapan.",
    targetType: "choice",
    talkToTargetId: "emberfield-sorting-bin",
    arrivalInstruction: "Pilih cara pengelolaan sampah di tempat pemilahan.",
    completionFeedback: "Arah pengelolaan sampah Emberfield dipilih.",
    nextStepDescription: "Jalan menuju Sunpeak Highlands terbuka.",
  },
  {
    objectiveId: "collect-seed",
    title: "Temukan Benih Lokal",
    instruction: "Temukan Benih Lokal Emberfield di sisi timur kota.",
    hint: "Benih disimpan di sisi timur kota. Ikuti garis emas, lalu tekan E untuk mengambilnya.",
    targetType: "collectible",
    arrivalInstruction: "Kamu dekat Benih Lokal. Tekan E untuk mengambilnya.",
  },

  // ===== Sunpeak Highlands =====
  {
    objectiveId: "talk-bayu",
    title: "Temui Bayu",
    instruction: "Temui Bayu di dataran tinggi.",
    hint: "Bayu berdiri di sisi barat dataran tinggi. Ikuti garis emas, lalu tekan E untuk berbicara.",
    targetType: "npc",
    arrivalInstruction: "Kamu sudah dekat Bayu. Tekan E untuk berbicara.",
    completionFeedback: "Bayu menjelaskan rencana energi bersih.",
    nextStepDescription: "Periksa lokasi panel surya.",
  },
  {
    objectiveId: "inspect-panels",
    title: "Periksa Lokasi Panel",
    instruction: "Periksa lokasi panel surya di punggungan.",
    hint: "Lokasi panel berada di punggungan tengah. Dekati tanda tujuan dan tekan E.",
    targetType: "interactable",
    arrivalInstruction: "Kamu berada di lokasi panel. Tekan E untuk memeriksa.",
    completionFeedback: "Lahan terbuka dan miring menghadap matahari.",
    nextStepDescription: "Putuskan bentuk proyek energi.",
    recoveryHint: "Dari jalur utama, ambil cabang ke utara menuju punggungan.",
  },
  {
    objectiveId: "choose-sunpeak",
    title: "Putuskan Energi Bersih",
    instruction: "Putuskan bentuk energi bersih Sunpeak.",
    hint: "Kembali ke lokasi panel dan pilih bentuk proyek dalam percakapan.",
    targetType: "choice",
    talkToTargetId: "sunpeak-panel-site",
    arrivalInstruction: "Pilih bentuk proyek energi di lokasi panel.",
    completionFeedback: "Bentuk energi bersih Sunpeak dipilih.",
    nextStepDescription: "Jalan menuju Forgotten Sanctuary terbuka.",
  },
  {
    objectiveId: "collect-plan",
    title: "Temukan Rencana Energi",
    instruction: "Temukan Rencana Energi Warga di pos lama.",
    hint: "Rencana tersimpan di pos lama sisi timur. Ikuti garis emas, lalu tekan E.",
    targetType: "collectible",
    arrivalInstruction: "Kamu dekat Rencana Energi Warga. Tekan E untuk mengambilnya.",
  },

  // ===== The Forgotten Sanctuary =====
  {
    objectiveId: "reach-sanctuary",
    title: "Capai Jantung Lembah",
    instruction: "Capai Jantung Lembah di tengah lembah.",
    hint: "Ikuti jalur ke tengah lembah; lokasi tercatat saat kamu memasukinya.",
    targetType: "location",
    arrivalInstruction: "Kamu tiba di Jantung Lembah.",
    recoveryHint: "Ikuti jalur utama ke tengah lembah, lalu dekati batu besar di tengah.",
  },
  {
    objectiveId: "talk-keeper",
    title: "Temui Penjaga Hutan",
    instruction: "Temui Penjaga Hutan di sisi barat lembah.",
    hint: "Penjaga Hutan berdiri di sisi barat lembah. Ikuti garis emas, lalu tekan E untuk berbicara.",
    targetType: "npc",
    arrivalInstruction: "Kamu sudah dekat Penjaga Hutan. Tekan E untuk berbicara.",
    completionFeedback: "Penjaga Hutan memercayakan keputusan terakhir kepadamu.",
    nextStepDescription: "Putuskan visi komunitas Verdantia.",
  },
  {
    objectiveId: "choose-vision",
    title: "Putuskan Visi Verdantia",
    instruction: "Putuskan visi komunitas Verdantia bersama Penjaga Hutan.",
    hint: "Temui Penjaga Hutan dan selesaikan percakapan untuk memilih visi. Tekan E saat dekat.",
    targetType: "choice",
    talkToTargetId: "penjaga",
    arrivalInstruction: "Pilih visi komunitas dalam percakapan dengan Penjaga Hutan.",
    completionFeedback: "Visi komunitas Verdantia diputuskan.",
    nextStepDescription: "Perjalanan utama sampai pada penutup.",
  },
  {
    objectiveId: "collect-stone",
    title: "Temukan Batu Kenangan",
    instruction: "Temukan Batu Kenangan Lembah di sisi timur.",
    hint: "Batu kenangan berada di tepi timur lembah. Ikuti garis emas, lalu tekan E.",
    targetType: "collectible",
    arrivalInstruction: "Kamu dekat Batu Kenangan. Tekan E untuk memeriksanya.",
  },
];

export const STORY_OBJECTIVE_GUIDANCE_MAP: ReadonlyMap<string, StoryObjectiveGuidance> = new Map(
  STORY_OBJECTIVE_GUIDANCE.map((entry) => [entry.objectiveId, entry]),
);

export function getStoryObjectiveGuidance(objectiveId: string): StoryObjectiveGuidance | undefined {
  return STORY_OBJECTIVE_GUIDANCE_MAP.get(objectiveId);
}