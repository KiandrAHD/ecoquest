import type { StoryCharacterDefinition } from "@/domain/story-mode/worldTypes";

/**
 * Story Mode character registry. Names are provisional (see
 * `ARCHITECTURE_DECISIONS.md`) and live here so they can be renamed without
 * touching engine code.
 */
export const STORY_CHARACTERS: StoryCharacterDefinition[] = [
  {
    id: "player",
    name: "Kamu",
    role: "Pendatang baru",
    biography: "Kamu datang ke Verdantia untuk belajar dan membantu komunitas lokal menghadapi masalah lingkungan yang saling terhubung.",
    regionId: "greenhaven-village",
    accent: "#3f7a52",
    portrait: { background: "#dff2df", ring: "#3f7a52", pose: "bust" },
  },
  {
    id: "aruna",
    name: "Aruna",
    role: "Pemandu desa",
    biography: "Pemandu muda Greenhaven yang percaya perubahan kecil dari banyak orang bisa menyelamatkan sungai kecil desa.",
    regionId: "greenhaven-village",
    accent: "#e0a33e",
    portrait: { background: "#fdf0d3", ring: "#e0a33e", pose: "bust" },
  },
  {
    id: "rangga",
    name: "Pak Rangga",
    role: "Penggerak komunitas",
    biography: "Ketua kelompok warga Greenhaven. Ia menyatukan tenaga tetangga, tetapi butuh bukti sebelum menggerakkan semua orang.",
    regionId: "greenhaven-village",
    accent: "#4f8fb0",
    portrait: { background: "#e0f2f8", ring: "#4f8fb0", pose: "bust" },
  },
  {
    id: "nara",
    name: "Nara",
    role: "Peneliti alam",
    biography: "Peneliti muda yang mengumpulkan data lapangan. Ia percaya keputusan terbaik dibangun dari bukti, bukan dugaan.",
    regionId: "whispering-woods",
    accent: "#7ab04a",
    portrait: { background: "#eaf7dc", ring: "#7ab04a", pose: "bust" },
  },
  {
    id: "tari",
    name: "Bu Tari",
    role: "Pemilik kedai",
    biography: "Pemilik kedai di Greenhaven. Ia melihat langsung bagaimana kualitas air memengaruhi usaha kecil warga.",
    regionId: "greenhaven-village",
    accent: "#c96a4a",
    portrait: { background: "#fdeee6", ring: "#c96a4a", pose: "bust" },
  },
  {
    id: "tiko",
    name: "Tiko",
    role: "Anak desa",
    biography: "Anak penasaran yang sering bermain di tepi sungai dan menemukan banyak hal yang orang dewasa lewatkan.",
    regionId: "greenhaven-village",
    accent: "#8a6fd0",
    portrait: { background: "#f0eafc", ring: "#8a6fd0", pose: "bust" },
  },
  {
    id: "suri",
    name: "Bu Suri",
    role: "Petani muda",
    biography: "Petani Emberfield yang memimpin upaya memilah sampah desa menjadi kompos untuk ladang.",
    regionId: "emberfield-town",
    accent: "#c58b3a",
    portrait: { background: "#fdf2da", ring: "#c58b3a", pose: "bust" },
  },
  {
    id: "bayu",
    name: "Bayu",
    role: "Teknisi energi",
    biography: "Teknisi Sunpeak yang memasang panel surya komunitas dan mengajarkan hemat energi.",
    regionId: "sunpeak-highlands",
    accent: "#d0a94a",
    portrait: { background: "#fbf3d9", ring: "#d0a94a", pose: "bust" },
  },
  {
    id: "sari",
    name: "Dr. Sari",
    role: "Ahli air sungai",
    biography: "Peneliti air Silverstream yang menghubungkan data kualitas air dengan kesehatan warga.",
    regionId: "silverstream-river",
    accent: "#4f8fb0",
    portrait: { background: "#e2f4fb", ring: "#4f8fb0", pose: "bust" },
  },
  {
    id: "penjaga",
    name: "Penjaga Hutan",
    role: "Penjaga Forgotten Sanctuary",
    biography: "Penjaga tua yang hanya membuka jalan ke Forgotten Sanctuary bila komunitas telah membuktikan kerja sama.",
    regionId: "forgotten-sanctuary",
    accent: "#5a8b5a",
    portrait: { background: "#e9f4e4", ring: "#5a8b5a", pose: "bust" },
  },
];

export const STORY_CHARACTER_MAP: ReadonlyMap<string, StoryCharacterDefinition> = new Map(
  STORY_CHARACTERS.map((character) => [character.id, character]),
);

export function getStoryCharacter(id: string): StoryCharacterDefinition | undefined {
  return STORY_CHARACTER_MAP.get(id);
}
