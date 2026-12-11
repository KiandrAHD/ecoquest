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

/** Ambient fauna stays separate from story NPCs and never has collision. */
export const STORY_WILDLIFE: readonly StoryWildlifeDefinition[] = [
  { id: "greenhaven-butterfly", regionId: "greenhaven-village", species: "Kupu-kupu Kebun", prompt: "Amati kupu-kupu", observation: "Kupu-kupu membantu penyerbukan tanaman kebun warga.", x: 18 * 32, y: 19 * 32, behavior: "fly", interactive: true, seed: 11 },
  { id: "greenhaven-swallow", regionId: "greenhaven-village", species: "Burung Desa", prompt: "Amati burung", observation: "Burung kecil mencari serangga di dekat sungai dan kebun.", x: 29 * 32, y: 9 * 32, behavior: "perch", seed: 12 },
  { id: "woods-deer", regionId: "whispering-woods", species: "Kijang Hutan", prompt: "Amati kijang", observation: "Kijang membutuhkan koridor hutan yang tersambung agar dapat mencari makan dengan aman.", x: 29 * 32, y: 21 * 32, behavior: "graze", interactive: true, seed: 21 },
  { id: "woods-bird", regionId: "whispering-woods", species: "Burung Kanopi", prompt: "Amati burung hutan", observation: "Burung kanopi bergantung pada pohon tua dan lapisan hutan yang rapat.", x: 23 * 32, y: 13 * 32, behavior: "perch", seed: 22 },
  { id: "woods-frog", regionId: "whispering-woods", species: "Katak Hutan", prompt: "Amati katak", observation: "Katak peka terhadap perubahan air dan kelembapan habitat.", x: 27 * 32, y: 27 * 32, behavior: "wander", seed: 23 },
  { id: "river-fish", regionId: "silverstream-river", species: "Ikan Silverstream", prompt: "Amati ikan", observation: "Ikan sungai membutuhkan air jernih serta tepian sungai yang terlindungi.", x: 19 * 32, y: 14 * 32, behavior: "swim", interactive: true, seed: 31 },
  { id: "river-heron", regionId: "silverstream-river", species: "Burung Air", prompt: "Amati burung sungai", observation: "Burung air berburu di tepian dangkal dan menjadi penanda rantai makanan sungai.", x: 35 * 32, y: 18 * 32, behavior: "perch", seed: 32 },
  { id: "emberfield-cat", regionId: "emberfield-town", species: "Kucing Pasar", prompt: "Amati kucing", observation: "Kucing pasar hidup dekat aktivitas warga tanpa mengganggu jalur pejalan kaki.", x: 25 * 32, y: 18 * 32, behavior: "wander", interactive: true, seed: 41 },
  { id: "emberfield-sparrow", regionId: "emberfield-town", species: "Burung Kota", prompt: "Amati burung", observation: "Burung kecil memanfaatkan pohon jalan dan kebun kota sebagai tempat singgah.", x: 16 * 32, y: 13 * 32, behavior: "fly", seed: 42 },
  { id: "sunpeak-eagle", regionId: "sunpeak-highlands", species: "Elang Pegunungan", prompt: "Amati elang", observation: "Elang menggunakan arus angin pegunungan untuk menghemat energi saat terbang.", x: 22 * 32, y: 8 * 32, behavior: "fly", interactive: true, seed: 51 },
  { id: "sunpeak-hare", regionId: "sunpeak-highlands", species: "Kelinci Batu", prompt: "Amati mamalia kecil", observation: "Mamalia kecil berlindung di antara batu dan semak dataran tinggi.", x: 15 * 32, y: 20 * 32, behavior: "graze", seed: 52 },
  { id: "sanctuary-firefly", regionId: "forgotten-sanctuary", species: "Kunang-kunang Lembah", prompt: "Amati kunang-kunang", observation: "Kunang-kunang berkembang di lembah lembap dengan vegetasi tua yang terlindungi.", x: 21 * 32, y: 20 * 32, behavior: "fly", interactive: true, seed: 61 },
  { id: "sanctuary-deer", regionId: "forgotten-sanctuary", species: "Rusa Lembah", prompt: "Amati rusa", observation: "Rusa lembah menandakan habitat tua masih menyediakan jalur dan pakan yang cukup.", x: 28 * 32, y: 18 * 32, behavior: "graze", seed: 62 },
] as const;

export function wildlifeForRegion(regionId: string): readonly StoryWildlifeDefinition[] {
  return STORY_WILDLIFE.filter((wildlife) => wildlife.regionId === regionId);
}
