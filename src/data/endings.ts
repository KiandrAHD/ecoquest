import type { EndingDefinition } from "@/domain/types";

/**
 * Multiple endings with transparent, testable conditions.
 *
 * Endings are evaluated in priority order against the six city indicators and
 * the number of completed missions. The last entry has no thresholds and is the
 * guaranteed fallback, so exactly one ending always resolves. Nothing here is
 * random: the same indicators always produce the same ending.
 */
export const ENDINGS: EndingDefinition[] = [
  {
    id: "sustainable-city",
    title: "Kota Berkelanjutan",
    summary:
      "Nusantara Valley menjadi kota yang seimbang: air bersih, sampah terkendali, warga sadar, hayati lestari, energi efisien, dan ekonomi sirkular berjalan. Warisan enam bab ini bertahan jauh setelah kampanye usai.",
    priority: 1,
    minAverage: 68,
    strongIndicator: 72,
    minStrongCount: 4,
    minCompletedMissions: 6,
    accent: "#246747",
  },
  {
    id: "balanced-city",
    title: "Kota Seimbang",
    summary:
      "Kota bergerak ke arah yang benar. Beberapa dimensi masih perlu diperkuat, tetapi arah pembangunan sudah berkelanjutan dan warga mulai merasakan manfaatnya.",
    priority: 2,
    minAverage: 50,
    minCompletedMissions: 6,
    accent: "#4d8b53",
  },
  {
    id: "recovering-city",
    title: "Kota yang Pulih",
    summary:
      "Nusantara Valley baru mulai pulih. Perubahan sudah dimulai, dan dengan keputusan yang lebih berani, kota masih dapat mengejar keseimbangan penuh.",
    priority: 3,
    minCompletedMissions: 6,
    accent: "#bc8617",
  },
];
