import type { StoryRegionDefinition } from "@/domain/story-mode/worldTypes";
import type { StoryEpisodeDefinition } from "@/domain/story-mode/worldTypes";

/**
 * Story Mode regions. Each region is a self-contained top-down map. Sizes are
 * logical pixels; the tile size is shared so collision and art stay consistent.
 */
export const STORY_TILE_SIZE = 32;

export const STORY_REGIONS: StoryRegionDefinition[] = [
  {
    id: "greenhaven-village",
    name: "Greenhaven Village",
    description:
      "Desa pertanian di tepi sungai kecil. Titik awal perjalanan dan tempat warga mulai menyadari masalah air desa.",
    width: 1280,
    height: 960,
    tileSize: STORY_TILE_SIZE,
    accent: "#7ab04a",
  },
  {
    id: "whispering-woods",
    name: "Whispering Woods",
    description:
      "Hutan berkeanekaragaman tinggi. Sebagian pohon sakit dan jalur hewan terputus oleh pembukaan lahan liar.",
    width: 1408,
    height: 1024,
    tileSize: STORY_TILE_SIZE,
    accent: "#4f8f5a",
  },
  {
    id: "silverstream-river",
    name: "Silverstream River",
    description:
      "Sungai utama Verdantia. Aliran jernih di hulu berubah keruh setelah melewati beberapa permukiman.",
    width: 1408,
    height: 960,
    tileSize: STORY_TILE_SIZE,
    accent: "#4f8fb0",
  },
  {
    id: "emberfield-town",
    name: "Emberfield Town",
    description:
      "Kota pasar yang menghadapi masalah sampah. Warga mulai belajar memilah dan mengembalikan bahan ke lingkaran.",
    width: 1344,
    height: 1024,
    tileSize: STORY_TILE_SIZE,
    accent: "#c58b3a",
  },
  {
    id: "sunpeak-highlands",
    name: "Sunpeak Highlands",
    description:
      "Dataran tinggi berangin yang cocok untuk energi bersih, tetapi pembangunan perlu keputusan bijak.",
    width: 1344,
    height: 960,
    tileSize: STORY_TILE_SIZE,
    accent: "#d0a94a",
  },
  {
    id: "forgotten-sanctuary",
    name: "The Forgotten Sanctuary",
    description:
      "Lembah tua tempat semua jalur bertemu. Komunitas memutuskan bagaimana mereka akan bekerja sama.",
    width: 1280,
    height: 960,
    tileSize: STORY_TILE_SIZE,
    accent: "#5a8b5a",
  },
];

export const STORY_REGION_MAP: ReadonlyMap<string, StoryRegionDefinition> = new Map(
  STORY_REGIONS.map((region) => [region.id, region]),
);

export function getStoryRegion(id: string): StoryRegionDefinition | undefined {
  return STORY_REGION_MAP.get(id);
}

/** Story episodes. The prologue is playable end-to-end; later episodes expand it. */
export const STORY_EPISODES: StoryEpisodeDefinition[] = [
  {
    id: "ep-prologue",
    title: "Bab 1 — Suara dari Sungai Kecil",
    description: "Kedatangan di Greenhaven dan penemuan masalah pertama.",
    regionIds: ["greenhaven-village"],
  },
  {
    id: "ep-woods",
    title: "Bab 2 — Hutan yang Berbisik",
    description: "Menelusuri gangguan di Whispering Woods.",
    regionIds: ["whispering-woods"],
    prerequisites: [{ type: "flag-is-set", flag: "prologue-complete" }],
  },
  {
    id: "ep-river",
    title: "Bab 3 — Sungai Perak",
    description: "Mengumpulkan bukti kualitas air di Silverstream.",
    regionIds: ["silverstream-river"],
    prerequisites: [{ type: "flag-is-set", flag: "woods-complete" }],
  },
  {
    id: "ep-emberfield",
    title: "Bab 4 — Kota yang Memilah",
    description: "Membantu Emberfield mengembalikan bahan ke lingkaran.",
    regionIds: ["emberfield-town"],
    prerequisites: [{ type: "flag-is-set", flag: "river-complete" }],
  },
  {
    id: "ep-sunpeak",
    title: "Bab 5 — Puncak Matahari",
    description: "Memutuskan energi bersih di Sunpeak Highlands.",
    regionIds: ["sunpeak-highlands"],
    prerequisites: [{ type: "flag-is-set", flag: "emberfield-complete" }],
  },
  {
    id: "ep-finale",
    title: "Bab 6 — Lembah yang Terlupakan",
    description: "Pertemuan semua jalur dan keputusan tentang masa depan Verdantia.",
    regionIds: ["forgotten-sanctuary"],
    prerequisites: [{ type: "flag-is-set", flag: "sunpeak-complete" }],
  },
];

export const STORY_EPISODE_MAP: ReadonlyMap<string, StoryEpisodeDefinition> = new Map(
  STORY_EPISODES.map((episode) => [episode.id, episode]),
);

export function getStoryEpisode(id: string): StoryEpisodeDefinition | undefined {
  return STORY_EPISODE_MAP.get(id);
}
