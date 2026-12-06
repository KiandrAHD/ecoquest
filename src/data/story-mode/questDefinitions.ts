import type { StoryQuestDefinition } from "@/domain/story-mode/questTypes";

/**
 * Story Mode quests. Static definitions; runtime status lives in
 * `StoryModeState.questProgress`. Effects here are applied exactly once when a
 * quest completes (via the effect executor).
 */
export const STORY_QUESTS: StoryQuestDefinition[] = [
  // ===== Bab 1 — Greenhaven =====
  {
    id: "mq-arrival",
    episodeId: "ep-prologue",
    regionId: "greenhaven-village",
    type: "main",
    title: "Suara dari Sungai Kecil",
    description:
      "Aruna memintamu menelusuri kenapa sungai kecil Greenhaven berubah keruh. Cari bukti langsung di tepian.",
    objectives: [
      { id: "talk-aruna", type: "talk", targetId: "aruna", description: "Bicara dengan Aruna di balai desa" },
      { id: "clue-silt", type: "interact", targetId: "clue-river-silt", description: "Periksa endapan lumpur di tepian sungai" },
      { id: "clue-foam", type: "interact", targetId: "clue-river-foam", description: "Periksa busa di permukaan air" },
    ],
    onCompleteEffects: [
      { type: "set-flag", flag: "prologue-clues-gathered" },
      { type: "start-quest", questId: "mq-greenhaven-plan" },
    ],
  },
  {
    id: "mq-greenhaven-plan",
    episodeId: "ep-prologue",
    regionId: "greenhaven-village",
    type: "main",
    title: "Langkah Pertama Warga",
    description:
      "Bukti sudah cukup. Bawa temuanmu ke Pak Rangga dan putuskan bagaimana Greenhaven akan merespons.",
    prerequisites: [{ type: "flag-is-set", flag: "prologue-clues-gathered" }],
    objectives: [
      { id: "talk-rangga", type: "talk", targetId: "rangga", description: "Laporkan temuan ke Pak Rangga" },
      { id: "choose-plan", type: "choice", targetId: "choice-greenhaven-plan", description: "Putuskan rencana warga Greenhaven" },
    ],
    onCompleteEffects: [
      { type: "set-flag", flag: "prologue-complete" },
      { type: "unlock-region", regionId: "whispering-woods" },
    ],
  },
  {
    id: "sq-greenhaven-compass",
    episodeId: "ep-prologue",
    regionId: "greenhaven-village",
    type: "side",
    title: "Kompas Pemandu",
    description: "Tiko melihat kompas tua warga jatuh di dekat sumur lama desa. Temukan kembali.",
    objectives: [
      { id: "collect-compass", type: "collect", targetId: "relic-old-compass", description: "Temukan Kompas Tua" },
      { id: "discover-well", type: "discover", targetId: "greenhaven-old-well", description: "Temukan Sumur Lama desa" },
    ],
    onCompleteEffects: [{ type: "set-flag", flag: "side-greenhaven-compass" }],
  },
  {
    id: "dq-greenhaven-survey",
    episodeId: "ep-prologue",
    regionId: "greenhaven-village",
    type: "discovery",
    title: "Peta Kenangan Greenhaven",
    description: "Catat tempat penting desa untuk jurnal penemuanmu.",
    objectives: [
      { id: "discover-square", type: "discover", targetId: "greenhaven-market-square", description: "Temukan Alun-Alun Desa" },
      { id: "discover-bank", type: "discover", targetId: "greenhaven-riverbank", description: "Temukan Tepian Sungai" },
      { id: "discover-well", type: "discover", targetId: "greenhaven-old-well", description: "Temukan Sumur Lama" },
    ],
    onCompleteEffects: [{ type: "set-flag", flag: "survey-greenhaven" }],
  },

  // ===== Bab 2 — Whispering Woods =====
  {
    id: "mq-woods",
    episodeId: "ep-woods",
    regionId: "whispering-woods",
    type: "main",
    title: "Hutan yang Berbisik",
    description: "Nara memintamu memeriksa pohon sakit dan koridor hewan yang terputus.",
    prerequisites: [{ type: "flag-is-set", flag: "prologue-complete" }],
    objectives: [
      { id: "talk-nara", type: "talk", targetId: "nara", description: "Bicara dengan Nara di tepi hutan" },
      { id: "inspect-sick-tree", type: "interact", targetId: "woods-sick-tree", description: "Periksa pohon yang sakit" },
      { id: "reach-grove", type: "reach", targetId: "woods-hidden-grove", description: "Temukan koridor hewan tersembunyi" },
    ],
    onCompleteEffects: [
      { type: "set-flag", flag: "woods-complete" },
      { type: "unlock-region", regionId: "silverstream-river" },
    ],
  },
  {
    id: "sq-woods-logbook",
    episodeId: "ep-woods",
    regionId: "whispering-woods",
    type: "side",
    title: "Catatan yang Hilang",
    description: "Nara kehilangan buku catatan lapangan saat menelusuri koridor hutan.",
    prerequisites: [{ type: "flag-is-set", flag: "prologue-complete" }],
    objectives: [{ id: "collect-logbook", type: "collect", targetId: "document-woods-logbook", description: "Temukan Buku Catatan Hutan" }],
    onCompleteEffects: [{ type: "set-flag", flag: "side-woods-logbook" }],
  },

  // ===== Bab 3 — Silverstream River =====
  {
    id: "mq-river",
    episodeId: "ep-river",
    regionId: "silverstream-river",
    type: "main",
    title: "Sungai Perak",
    description: "Dr. Sari butuh sampel air dari dua titik untuk memastikan sumber kekeruhan.",
    prerequisites: [{ type: "flag-is-set", flag: "woods-complete" }],
    objectives: [
      { id: "talk-sari", type: "talk", targetId: "sari", description: "Bicara dengan Dr. Sari" },
      { id: "sample-upstream", type: "interact", targetId: "river-sample-upstream", description: "Ambil sampel air hulu" },
      { id: "sample-downstream", type: "interact", targetId: "river-sample-downstream", description: "Ambil sampel air hilir" },
      { id: "choose-river", type: "choice", targetId: "choice-river-action", description: "Putuskan langkah perbaikan sungai" },
    ],
    onCompleteEffects: [
      { type: "set-flag", flag: "river-complete" },
      { type: "unlock-region", regionId: "emberfield-town" },
    ],
  },
  {
    id: "sq-river-gauge",
    episodeId: "ep-river",
    regionId: "silverstream-river",
    type: "side",
    title: "Alat Ukur Warga",
    description: "Alat ukur kekeruhan buatan warga lama hilang di tepi sungai.",
    prerequisites: [{ type: "flag-is-set", flag: "woods-complete" }],
    objectives: [{ id: "collect-gauge", type: "collect", targetId: "relic-river-gauge", description: "Temukan Alat Ukur Sungai" }],
    onCompleteEffects: [{ type: "set-flag", flag: "side-river-gauge" }],
  },

  // ===== Bab 4 — Emberfield Town =====
  {
    id: "mq-emberfield",
    episodeId: "ep-emberfield",
    regionId: "emberfield-town",
    type: "main",
    title: "Kota yang Memilah",
    description: "Bu Suri ingin sampah pasar kembali menjadi sumber daya, bukan tumpukan.",
    prerequisites: [{ type: "flag-is-set", flag: "river-complete" }],
    objectives: [
      { id: "talk-suri", type: "talk", targetId: "suri", description: "Bicara dengan Bu Suri di pasar" },
      { id: "interact-sorting", type: "interact", targetId: "emberfield-sorting-bin", description: "Periksa tempat pemilahan sampah" },
      { id: "choose-emberfield", type: "choice", targetId: "choice-emberfield-sorting", description: "Putuskan cara mengelola sampah" },
    ],
    onCompleteEffects: [
      { type: "set-flag", flag: "emberfield-complete" },
      { type: "unlock-region", regionId: "sunpeak-highlands" },
    ],
  },
  {
    id: "sq-emberfield-seed",
    episodeId: "ep-emberfield",
    regionId: "emberfield-town",
    type: "side",
    title: "Benih Lokal",
    description: "Bu Suri menyimpan benih varietas lokal yang tahan cuaca.",
    prerequisites: [{ type: "flag-is-set", flag: "river-complete" }],
    objectives: [{ id: "collect-seed", type: "collect", targetId: "nature-emberfield-seed", description: "Temukan Benih Asli Emberfield" }],
    onCompleteEffects: [{ type: "set-flag", flag: "side-emberfield-seed" }],
  },

  // ===== Bab 5 — Sunpeak Highlands =====
  {
    id: "mq-sunpeak",
    episodeId: "ep-sunpeak",
    regionId: "sunpeak-highlands",
    type: "main",
    title: "Puncak Matahari",
    description: "Bayu ingin membangun energi bersih, tetapi warga harus memutuskan bentuknya.",
    prerequisites: [{ type: "flag-is-set", flag: "emberfield-complete" }],
    objectives: [
      { id: "talk-bayu", type: "talk", targetId: "bayu", description: "Bicara dengan Bayu" },
      { id: "inspect-panels", type: "interact", targetId: "sunpeak-panel-site", description: "Periksa lokasi panel surya" },
      { id: "choose-sunpeak", type: "choice", targetId: "choice-sunpeak-energy", description: "Putuskan bentuk energi bersih" },
    ],
    onCompleteEffects: [
      { type: "set-flag", flag: "sunpeak-complete" },
      { type: "unlock-region", regionId: "forgotten-sanctuary" },
    ],
  },
  {
    id: "sq-sunpeak-plan",
    episodeId: "ep-sunpeak",
    regionId: "sunpeak-highlands",
    type: "side",
    title: "Rencana Belum Selesai",
    description: "Rancangan panel surya komunitas tersimpan di sebuah pos lama.",
    prerequisites: [{ type: "flag-is-set", flag: "emberfield-complete" }],
    objectives: [{ id: "collect-plan", type: "collect", targetId: "document-sunpeak-plan", description: "Temukan Rencana Energi Warga" }],
    onCompleteEffects: [{ type: "set-flag", flag: "side-sunpeak-plan" }],
  },

  // ===== Bab 6 — Finale =====
  {
    id: "mq-finale",
    episodeId: "ep-finale",
    regionId: "forgotten-sanctuary",
    type: "main",
    title: "Lembah yang Terlupakan",
    description: "Semua jalur bertemu di lembah tua. Putuskan bagaimana Verdantia bekerja sama ke depan.",
    prerequisites: [{ type: "flag-is-set", flag: "sunpeak-complete" }],
    objectives: [
      { id: "reach-sanctuary", type: "reach", targetId: "sanctuary-heart", description: "Capai jantung lembah" },
      { id: "talk-keeper", type: "talk", targetId: "penjaga", description: "Bicara dengan Penjaga Hutan" },
      { id: "choose-vision", type: "choice", targetId: "choice-sanctuary-vision", description: "Putuskan visi komunitas Verdantia" },
    ],
    onCompleteEffects: [{ type: "set-flag", flag: "campaign-ready-to-end" }],
  },
  {
    id: "dq-sanctuary-stone",
    episodeId: "ep-finale",
    regionId: "forgotten-sanctuary",
    type: "discovery",
    title: "Prasasti Lembah",
    description: "Cari prasasti tua yang menyebut lembah sebagai milik bersama.",
    prerequisites: [{ type: "flag-is-set", flag: "sunpeak-complete" }],
    objectives: [{ id: "collect-stone", type: "collect", targetId: "memory-sanctuary-stone", description: "Temukan Batu Kenangan Lembah" }],
    onCompleteEffects: [{ type: "set-flag", flag: "side-sanctuary-stone" }],
  },
];

export const STORY_QUEST_MAP: ReadonlyMap<string, StoryQuestDefinition> = new Map(
  STORY_QUESTS.map((quest) => [quest.id, quest]),
);

export function getStoryQuest(id: string): StoryQuestDefinition | undefined {
  return STORY_QUEST_MAP.get(id);
}

export const STORY_QUEST_TYPE_LABEL: Record<StoryQuestDefinition["type"], string> = {
  main: "Misi Utama",
  side: "Misi Sampingan",
  discovery: "Penemuan",
};
