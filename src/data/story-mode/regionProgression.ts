import type { StoryRegionMap } from "./regionMaps";

/**
 * Explicit progression and arrival text for each region. Objectives and exit
 * IDs remain data-driven; location words are generated from each exit's actual
 * world coordinates, never hardcoded as the source of truth.
 */
export interface StoryRegionProgression {
  regionId: string;
  arrivalTitle: string;
  arrivalText: string;
  completionText: string;
  /** Forward exit still inside guides players to; absent for the finale. */
  forwardExitId?: string;
  nextRegionId?: string;
  nextRegionName?: string;
  nextRegionReason?: string;
}

const PROGRESSIONS = new Map<string, StoryRegionProgression>(
  [
    {
      regionId: "greenhaven-village",
      arrivalTitle: "Greenhaven Village",
      arrivalText: "Air sungai terasa berubah. Mulai dari Aruna, lalu periksa bukti dari tepian.",
      completionText: "Kamu sudah mengumpulkan bukti dan merancang langkah pertama warga.",
      forwardExitId: "exit-greenhaven-woods",
      nextRegionId: "whispering-woods",
      nextRegionName: "Whispering Woods",
      nextRegionReason: "Bukti di hilir menunjukkan masalah tidak berhenti di desa; kawasan hutan adalah jalur berikutnya.",
    },
    {
      regionId: "whispering-woods",
      arrivalTitle: "Whispering Woods",
      arrivalText: "Leger hutan menunjukkan pohon dan koridor hewan yang sakit. Temui Nara di pos peneliti di barat.",
      completionText: "Pohon yang sakit sudah diperiksa dan koridor tersembunyi ditemukan.",
      forwardExitId: "exit-woods-river",
      nextRegionId: "silverstream-river",
      nextRegionName: "Silverstream River",
      nextRegionReason: "Jalur hutan mengalir menuju sungai. Masalah air yang kamu ikuti sekarang berada di Silverstream.",
    },
    {
      regionId: "silverstream-river",
      arrivalTitle: "Silverstream River",
      arrivalText: "Bandingkan kondisi hulu dan hilir untuk menemukan titik perubahan air.",
      completionText: "Kedua sampel sudah diperiksa dan langkah perbaikan kawasan sungai disepakati.",
      forwardExitId: "exit-river-emberfield",
      nextRegionId: "emberfield-town",
      nextRegionName: "Emberfield Town",
      nextRegionReason: "Sampah yang terbawa sungai juga menunjukkan bagaimana kota mengatur bahan.",
    },
    {
      regionId: "emberfield-town",
      arrivalTitle: "Emberfield Town",
      arrivalText: "Lihat bagaimana pasar mengelola sisa bahan sebelum memutuskan perbaikan berikutnya.",
      completionText: "Tempat pemilahan sudah diperiksa dan arah pengelolaan sampah dipilih.",
      forwardExitId: "exit-emberfield-sunpeak",
      nextRegionId: "sunpeak-highlands",
      nextRegionName: "Sunpeak Highlands",
      nextRegionReason: "Dataran tinggi adalah titik berikutnya untuk keputusan bersama tentang energi bersih.",
    },
    {
      regionId: "sunpeak-highlands",
      arrivalTitle: "Sunpeak Highlands",
      arrivalText: "Periksa lokasi proyek energi dan dengarkan kebutuhan warga sebelum memberi dukungan.",
      completionText: "Lokasi proyek diperiksa dan bentuk energinya dipilih.",
      forwardExitId: "exit-sunpeak-sanctuary",
      nextRegionId: "forgotten-sanctuary",
      nextRegionName: "The Forgotten Sanctuary",
      nextRegionReason: "Semua bukti dan keputusan kini bertemu di lembah lama.",
    },
    {
      regionId: "forgotten-sanctuary",
      arrivalTitle: "The Forgotten Sanctuary",
      arrivalText: "Capai Jantung Lembah dan dengarkan Penjaga sebelum memilih masa depan bersama.",
      completionText: "Perjalanan utama sampai pada pilihan terakhir.",
    },
  ].map((progression) => [progression.regionId, progression]),
);

export function getStoryRegionProgression(regionId: string): StoryRegionProgression | undefined {
  return PROGRESSIONS.get(regionId);
}

export function forwardExitForRegion(regionId: string, map: StoryRegionMap) {
  const progression = getStoryRegionProgression(regionId);
  if (!progression?.forwardExitId) return undefined;
  return map.exits.find((exit) => exit.id === progression.forwardExitId);
}
