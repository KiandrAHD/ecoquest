import type { StoryCollectibleDefinition } from "@/domain/story-mode/worldTypes";

/**
 * Optional collectibles. None is required for main progression; all are
 * journal records. Categories: document, relic, nature, memory.
 */
export const STORY_COLLECTIBLES: StoryCollectibleDefinition[] = [
  {
    id: "doc-greenhaven-notice",
    name: "Pengumuman Desa Lama",
    description: "Selebaran usang tentang kerja bakti sungai yang sudah lama terlupakan.",
    category: "document",
    regionId: "greenhaven-village",
    journalEntry:
      "Pengumuman ini menunjukkan warga pernah bersama-sama membersihkan sungai. Kebiasaan itu hilang ketika generasi berganti.",
  },
  {
    id: "relic-old-compass",
    name: "Kompas Tua",
    description: "Kompas perunggu milik pendiri desa, penunjuk arah yang selalu menunjuk ke sungai.",
    category: "relic",
    regionId: "greenhaven-village",
    journalEntry: "Kompas ini diwariskan penjaga desa sebagai pengingat bahwa sungai adalah pusat kehidupan Greenhaven.",
  },
  {
    id: "nature-moss-sample",
    name: "Contoh Lumut Air",
    description: "Lumut sensitif yang hanya tumbuh di air bersih.",
    category: "nature",
    regionId: "greenhaven-village",
    journalEntry: "Lumut ini bisa dipakai warga sebagai penanda sederhana kualitas air: ia hilang saat sungai tercemar.",
  },
  {
    id: "memory-fragment-well",
    name: "Lembaran Kenangan Sumur",
    description: "Catatan singkat tentang sumur tua yang dulu menjadi sumber air desa.",
    category: "memory",
    regionId: "greenhaven-village",
    journalEntry: "Sumur tua ini mengingatkan bahwa akses air bersih dahulu menjadi tugas bersama seluruh desa.",
  },
  {
    id: "document-woods-logbook",
    name: "Buku Catatan Hutan",
    description: "Catatan lapangan lama tentang jenis burung yang kini jarang terlihat.",
    category: "document",
    regionId: "whispering-woods",
    journalEntry: "Buku ini mencatat burung yang hilang saat koridor hutan terputus. Solusinya jelas: sambungkan kembali habitat.",
  },
  {
    id: "relic-river-gauge",
    name: "Alat Ukur Sungai",
    description: "Alat ukur kekeruhan buatan warga lama.",
    category: "relic",
    regionId: "silverstream-river",
    journalEntry: "Alat ini sederhana namun akurat: warga membaca kekeruhan air setiap pagi untuk memantau perubahan.",
  },
  {
    id: "nature-emberfield-seed",
    name: "Benih Asli Emberfield",
    description: "Benih varietas lokal yang tahan cuaca dan tidak butuh banyak pupuk.",
    category: "nature",
    regionId: "emberfield-town",
    journalEntry: "Benih lokal tahan cuaca mengurangi kebutuhan input kimia, menutup celah antara pangan dan lingkungan.",
  },
  {
    id: "document-sunpeak-plan",
    name: "Rencana Energi Warga",
    description: "Rancangan panel surya komunitas yang belum selesai.",
    category: "document",
    regionId: "sunpeak-highlands",
    journalEntry: "Rencana ini menunjukkan energi bersih paling adil ketika dimiliki bersama komunitas, bukan satu pihak.",
  },
  {
    id: "memory-sanctuary-stone",
    name: "Batu Kenangan Lembah",
    description: "Prasasti tua yang menyebut lembah sebagai milik bersama semua makhluk.",
    category: "memory",
    regionId: "forgotten-sanctuary",
    journalEntry: "Prasasti ini menegaskan ide inti cerita: kesejahteraan lingkungan dibangun bersama, bukan oleh satu orang.",
  },
];

export const STORY_COLLECTIBLE_MAP: ReadonlyMap<string, StoryCollectibleDefinition> = new Map(
  STORY_COLLECTIBLES.map((collectible) => [collectible.id, collectible]),
);

export function getStoryCollectible(id: string): StoryCollectibleDefinition | undefined {
  return STORY_COLLECTIBLE_MAP.get(id);
}

export const STORY_COLLECTIBLE_CATEGORY_LABEL: Record<StoryCollectibleDefinition["category"], string> = {
  document: "Dokumen Hilang",
  relic: "Relik Eco",
  nature: "Koleksi Alam",
  memory: "Pecahan Kenangan",
};
