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
  },
  {
    id: "aruna",
    name: "Aruna",
    role: "Pemandu desa",
    biography: "Pemandu muda Greenhaven yang percaya perubahan kecil dari banyak orang bisa menyelamatkan sungai kecil desa.",
    regionId: "greenhaven-village",
    accent: "#e0a33e",
  },
  {
    id: "rangga",
    name: "Pak Rangga",
    role: "Penggerak komunitas",
    biography: "Ketua kelompok warga Greenhaven. Ia menyatukan tenaga tetangga, tetapi butuh bukti sebelum menggerakkan semua orang.",
    regionId: "greenhaven-village",
    accent: "#4f8fb0",
  },
  {
    id: "nara",
    name: "Nara",
    role: "Peneliti alam",
    biography: "Peneliti muda yang mengumpulkan data lapangan. Ia percaya keputusan terbaik dibangun dari bukti, bukan dugaan.",
    regionId: "whispering-woods",
    accent: "#7ab04a",
  },
  {
    id: "tari",
    name: "Bu Tari",
    role: "Pemilik kedai",
    biography: "Pemilik kedai di Greenhaven. Ia melihat langsung bagaimana kualitas air memengaruhi usaha kecil warga.",
    regionId: "greenhaven-village",
    accent: "#c96a4a",
  },
  {
    id: "tiko",
    name: "Tiko",
    role: "Anak desa",
    biography: "Anak penasaran yang sering bermain di tepi sungai dan menemukan banyak hal yang orang dewasa lewatkan.",
    regionId: "greenhaven-village",
    accent: "#8a6fd0",
  },
  {
    id: "suri",
    name: "Bu Suri",
    role: "Petani muda",
    biography: "Petani Emberfield yang memimpin upaya memilah sampah desa menjadi kompos untuk ladang.",
    regionId: "emberfield-town",
    accent: "#c58b3a",
  },
  {
    id: "bayu",
    name: "Bayu",
    role: "Teknisi energi",
    biography: "Teknisi Sunpeak yang memasang panel surya komunitas dan mengajarkan hemat energi.",
    regionId: "sunpeak-highlands",
    accent: "#d0a94a",
  },
  {
    id: "sari",
    name: "Dr. Sari",
    role: "Ahli air sungai",
    biography: "Peneliti air Silverstream yang menghubungkan data kualitas air dengan kesehatan warga.",
    regionId: "silverstream-river",
    accent: "#4f8fb0",
  },
  {
    id: "penjaga",
    name: "Penjaga Hutan",
    role: "Penjaga Forgotten Sanctuary",
    biography: "Penjaga tua yang hanya membuka jalan ke Forgotten Sanctuary bila komunitas telah membuktikan kerja sama.",
    regionId: "forgotten-sanctuary",
    accent: "#5a8b5a",
  },
];

export const STORY_CHARACTER_MAP: ReadonlyMap<string, StoryCharacterDefinition> = new Map(
  STORY_CHARACTERS.map((character) => [character.id, character]),
);

export function getStoryCharacter(id: string): StoryCharacterDefinition | undefined {
  return STORY_CHARACTER_MAP.get(id);
}
