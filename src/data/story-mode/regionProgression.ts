import { STORY_EPISODE_MAP } from "./regionDefinitions";
import { makeTileWalkable } from "./storyMapCollision";
import { getStoryRegionMap, type StoryRegionMap, type StoryRegionExit } from "./regionMaps";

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

export interface StoryExitValidation {
  valid: boolean;
  reason?: string;
}

export function validateStoryExit(exit: StoryRegionExit, map: StoryRegionMap): StoryExitValidation {
  if (!Number.isFinite(exit.x) || !Number.isFinite(exit.y) || exit.radius <= 0) return { valid: false, reason: "invalid-coordinates" };
  if (exit.x < 0 || exit.x >= map.cols * map.tileSize || exit.y < 0 || exit.y >= map.rows * map.tileSize) return { valid: false, reason: "outside-map" };
  const destination = getStoryRegionMap(exit.toRegionId);
  if (!destination) return { valid: false, reason: "unknown-region" };
  if (!STORY_EPISODE_MAP.has(exit.toEpisodeId) || !STORY_EPISODE_MAP.get(exit.toEpisodeId)?.regionIds.includes(exit.toRegionId)) {
    return { valid: false, reason: "unknown-episode" };
  }
  const walkable = makeTileWalkable(map);
  const tx = Math.floor(exit.x / map.tileSize);
  const ty = Math.floor(exit.y / map.tileSize);
  const hasApproach = Array.from({ length: 7 }, (_, dy) => dy - 3).some((dy) =>
    Array.from({ length: 7 }, (_, dx) => dx - 3).some((dx) => walkable(tx + dx, ty + dy)),
  );
  return hasApproach ? { valid: true } : { valid: false, reason: "no-approach" };
}

export function forwardExitForRegion(regionId: string, map: StoryRegionMap): StoryRegionExit | undefined {
  const progression = getStoryRegionProgression(regionId);
  if (!progression?.forwardExitId) return undefined;
  const exit = map.exits.find((candidate) => candidate.id === progression.forwardExitId);
  return exit && validateStoryExit(exit, map).valid ? exit : undefined;
}
