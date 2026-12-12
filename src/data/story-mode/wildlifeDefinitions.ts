import type { StoryRegionId } from "@/domain/story-mode/storyTypes";

export type StoryWildlifeBehavior = "wander" | "fly" | "swim" | "perch" | "graze";

export interface StoryWildlifeDefinition {
  id: string;
  regionId: StoryRegionId;
  species: string;
  prompt: string;
  observation: string;
  x: number;
  y: number;
  behavior: StoryWildlifeBehavior;
  interactive?: boolean;
  /** Stable movement seed: never use Math.random for map placement. */
  seed: number;
}

/**
 * Ambient fauna per region. Each region carries several species so a biome
 * reads as a living habitat, not one token animal. Coordinates are logical
 * world pixels (tile * 32). `id` is stable: the save records observations as
 * `wildlife:<id>`, so never rename an existing id.
 */
export const STORY_WILDLIFE: readonly StoryWildlifeDefinition[] = [
  // Greenhaven — farmland edge, pollinators and river birds.
  { id: "greenhaven-butterfly", regionId: "greenhaven-village", species: "Kupu-kupu Kebun", prompt: "Amati kupu-kupu", observation: "Kupu-kupu membantu penyerbukan tanaman kebun warga.", x: 18 * 32, y: 19 * 32, behavior: "fly", interactive: true, seed: 11 },
  { id: "greenhaven-bee", regionId: "greenhaven-village", species: "Lebah Madu", prompt: "Amati lebah", observation: "Lebah pekerja menghubungkan kebun warga dengan bunga liar di tepi desa.", x: 22 * 32, y: 21 * 32, behavior: "fly", seed: 13 },
  { id: "greenhaven-swallow", regionId: "greenhaven-village", species: "Burung Desa", prompt: "Amati burung", observation: "Burung kecil mencari serangga di dekat sungai dan kebun.", x: 29 * 32, y: 9 * 32, behavior: "perch", interactive: true, seed: 12 },
  { id: "greenhaven-frog-pond", regionId: "greenhaven-village", species: "Katak Sawah", prompt: "Amati katak sawah", observation: "Katak sawah menandakan saluran irigasi masih cukup bersih untuk rantai makanan kecil.", x: 12 * 32, y: 22 * 32, behavior: "wander", seed: 14 },

  // Whispering Woods — dense canopy, mammals and moisture species.
  { id: "woods-deer", regionId: "whispering-woods", species: "Kijang Hutan", prompt: "Amati kijang", observation: "Kijang membutuhkan koridor hutan yang tersambung agar dapat mencari makan dengan aman.", x: 29 * 32, y: 21 * 32, behavior: "graze", interactive: true, seed: 21 },
  { id: "woods-bird", regionId: "whispering-woods", species: "Burung Kanopi", prompt: "Amati burung hutan", observation: "Burung kanopi bergantung pada pohon tua dan lapisan hutan yang rapat.", x: 23 * 32, y: 13 * 32, behavior: "perch", interactive: true, seed: 22 },
  { id: "woods-frog", regionId: "whispering-woods", species: "Katak Hutan", prompt: "Amati katak", observation: "Katak peka terhadap perubahan air dan kelembapan habitat.", x: 27 * 32, y: 27 * 32, behavior: "wander", seed: 23 },
  { id: "woods-boar", regionId: "whispering-woods", species: "Babi Hutan", prompt: "Amati babi hutan", observation: "Babi hutan membalik serasah untuk mencari akar, menyebarkan biji sekaligus menjaga tanah tetap terbuka.", x: 12 * 32, y: 24 * 32, behavior: "wander", seed: 24 },
  { id: "woods-owl", regionId: "whispering-woods", species: "Burung Hantu Rimba", prompt: "Amati burung hantu", observation: "Burung hantu bersarang di lubang pohon tua; pohon yang ditebang menghilangkan tempat hidupnya.", x: 34 * 32, y: 12 * 32, behavior: "perch", seed: 25 },

  // Silverstream — river channel, banks and shallows.
  { id: "river-fish", regionId: "silverstream-river", species: "Ikan Silverstream", prompt: "Amati ikan", observation: "Ikan sungai membutuhkan air jernih serta tepian sungai yang terlindungi.", x: 19 * 32, y: 14 * 32, behavior: "swim", interactive: true, seed: 31 },
  { id: "river-heron", regionId: "silverstream-river", species: "Burung Air", prompt: "Amati burung sungai", observation: "Burung air berburu di tepian dangkal dan menjadi penanda rantai makanan sungai.", x: 35 * 32, y: 18 * 32, behavior: "perch", interactive: true, seed: 32 },
  { id: "river-dragonfly", regionId: "silverstream-river", species: "Capung Tepi Air", prompt: "Amati capung", observation: "Capung berkembang biak di air tenang; anaknya menjadi penanda kualitas air sungai.", x: 24 * 32, y: 20 * 32, behavior: "fly", seed: 33 },
  { id: "river-crab", regionId: "silverstream-river", species: "Kepiting Sungai", prompt: "Amati kepiting", observation: "Kepiting sungai membersihkan bangkai kecil di dasar dan menggali liang di tepian berlumpur.", x: 30 * 32, y: 21 * 32, behavior: "wander", seed: 34 },
  { id: "river-kingfisher", regionId: "silverstream-river", species: "Raja Udang", prompt: "Amati raja udang", observation: "Raja udang menuntut air jernih untuk melihat ikan; kekeruhan membuatnya sulit berburu.", x: 14 * 32, y: 12 * 32, behavior: "perch", seed: 35 },

  // Emberfield — town lanes, yards and market life.
  { id: "emberfield-cat", regionId: "emberfield-town", species: "Kucing Pasar", prompt: "Amati kucing", observation: "Kucing pasar hidup dekat aktivitas warga tanpa mengganggu jalur pejalan kaki.", x: 25 * 32, y: 18 * 32, behavior: "wander", interactive: true, seed: 41 },
  { id: "emberfield-sparrow", regionId: "emberfield-town", species: "Burung Kota", prompt: "Amati burung", observation: "Burung kecil memanfaatkan pohon jalan dan kebun kota sebagai tempat singgah.", x: 16 * 32, y: 13 * 32, behavior: "fly", seed: 42 },
  { id: "emberfield-chicken", regionId: "emberfield-town", species: "Ayam Warga", prompt: "Amati ayam", observation: "Ayam kampung mengais sisa hasil kebun dan menjaga halaman tetap bersih.", x: 10 * 32, y: 18 * 32, behavior: "wander", seed: 43 },
  { id: "emberfield-dog", regionId: "emberfield-town", species: "Anjing Penjaga", prompt: "Amati anjing", observation: "Anjing penjaga mengenali warga tetap dan berperan menjaga stok pangan dari hama.", x: 30 * 32, y: 24 * 32, behavior: "wander", seed: 44 },
  { id: "emberfield-pigeon", regionId: "emberfield-town", species: "Merpati Pasar", prompt: "Amati merpati", observation: "Merpati memakan butiran yang jatuh di sekitar pasar, mengurangi sisa pangan terbuang.", x: 21 * 32, y: 23 * 32, behavior: "perch", seed: 45 },

  // Sunpeak — highlands, wind and rocky cover.
  { id: "sunpeak-eagle", regionId: "sunpeak-highlands", species: "Elang Pegunungan", prompt: "Amati elang", observation: "Elang menggunakan arus angin pegunungan untuk menghemat energi saat terbang.", x: 22 * 32, y: 8 * 32, behavior: "fly", interactive: true, seed: 51 },
  { id: "sunpeak-hare", regionId: "sunpeak-highlands", species: "Kelinci Batu", prompt: "Amati mamalia kecil", observation: "Mamalia kecil berlindung di antara batu dan semak dataran tinggi.", x: 15 * 32, y: 20 * 32, behavior: "graze", interactive: true, seed: 52 },
  { id: "sunpeak-hawk", regionId: "sunpeak-highlands", species: "Alap-alap Gunung", prompt: "Amati alap-alap", observation: "Alap-alap berburu serangga dan tikus kecil di antara terasering dan padang rumput.", x: 30 * 32, y: 14 * 32, behavior: "perch", seed: 53 },
  { id: "sunpeak-marmot", regionId: "sunpeak-highlands", species: "Tikus Tanah", prompt: "Amati tikus tanah", observation: "Tikus tanah menggemburkan tanah lereng, membantu air hujan meresap.", x: 12 * 32, y: 12 * 32, behavior: "wander", seed: 54 },
  { id: "sunpeak-goat", regionId: "sunpeak-highlands", species: "Kambing Tebing", prompt: "Amati kambing tebing", observation: "Kambing tebing memakan semak di lereng curam dan membuka jalur bagi tumbuhan kecil.", x: 33 * 32, y: 22 * 32, behavior: "graze", seed: 55 },

  // Forgotten Sanctuary — old growth, low light, ancient valley.
  { id: "sanctuary-firefly", regionId: "forgotten-sanctuary", species: "Kunang-kunang Lembah", prompt: "Amati kunang-kunang", observation: "Kunang-kunang berkembang di lembah lembap dengan vegetasi tua yang terlindungi.", x: 21 * 32, y: 20 * 32, behavior: "fly", interactive: true, seed: 61 },
  { id: "sanctuary-deer", regionId: "forgotten-sanctuary", species: "Rusa Lembah", prompt: "Amati rusa", observation: "Rusa lembah menandakan habitat tua masih menyediakan jalur dan pakan yang cukup.", x: 28 * 32, y: 18 * 32, behavior: "graze", interactive: true, seed: 62 },
  { id: "sanctuary-owl", regionId: "forgotten-sanctuary", species: "Burung Hantu Lembah", prompt: "Amati burung hantu", observation: "Burung hantu lembah bersarang di pohon berongga; suaranya menandai malam yang tenang.", x: 16 * 32, y: 11 * 32, behavior: "perch", seed: 63 },
  { id: "sanctuary-beetle", regionId: "forgotten-sanctuary", species: "Kumbang Kayu", prompt: "Amati kumbang kayu", observation: "Kumbang kayu menguraikan batang tumbang menjadi makanan bagi tumbuhan muda.", x: 23 * 32, y: 25 * 32, behavior: "wander", seed: 64 },
  { id: "sanctuary-moth", regionId: "forgotten-sanctuary", species: "Ngengat Malam", prompt: "Amati ngengat", observation: "Ngengat malam menyerbuki bunga pucat yang hanya mekar saat cahaya rendah.", x: 30 * 32, y: 9 * 32, behavior: "fly", seed: 65 },
] as const;

/** Stable id → definition lookup used by the journal and observation events. */
export const STORY_WILDLIFE_MAP: ReadonlyMap<string, StoryWildlifeDefinition> = new Map(
  STORY_WILDLIFE.map((wildlife) => [wildlife.id, wildlife]),
);

export function getStoryWildlife(id: string): StoryWildlifeDefinition | undefined {
  return STORY_WILDLIFE_MAP.get(id);
}

export function wildlifeForRegion(regionId: string): readonly StoryWildlifeDefinition[] {
  return STORY_WILDLIFE.filter((wildlife) => wildlife.regionId === regionId);
}
