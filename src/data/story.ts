import type { StoryChapter, StoryEventDefinition } from "@/domain/types";

/**
 * Narrative layer for the six-chapter campaign.
 *
 * The story is fully data-driven and never invents state at render time: it
 * reads stable flags that decisions and actions have set, and it exposes the
 * resulting chapters and events. This keeps every consequence reproducible and
 * testable, and lets the world map and final report show *why* something changed.
 */

/** One chapter per mission, in progression order. */
export const STORY_CHAPTERS: StoryChapter[] = [
  {
    number: 1,
    missionId: "save-our-river",
    title: "Bab 1 — Sungai yang Berbicara",
    logline: "Warga menemukan sumber pencemaran sungai dan memilih cara memperbaikinya.",
  },
  {
    number: 2,
    missionId: "zero-waste-neighborhood",
    title: "Bab 2 — Pasar yang Memilah",
    logline: "Pasar belajar mengurangi dan memilah sampah dari sumbernya.",
  },
  {
    number: 3,
    missionId: "clean-water-lessons",
    title: "Bab 3 — Pelajaran Air Bersih",
    logline: "Sekolah menumbuhkan kesadaran lingkungan warga lintas generasi.",
  },
  {
    number: 4,
    missionId: "grow-the-green",
    title: "Bab 4 — Kota yang Menghijau",
    logline: "Ruang hijau dan keanekaragaman hayati kota kembali pulih.",
  },
  {
    number: 5,
    missionId: "power-the-future",
    title: "Bab 5 — Energi untuk Masa Depan",
    logline: "Kota beralih ke energi bersih dan lebih efisien.",
  },
  {
    number: 6,
    missionId: "circular-city",
    title: "Bab 6 — Kota Sirkular",
    logline: "Rantai material ditutup: sampah berubah menjadi sumber daya.",
  },
];

/** Human labels for every flag a decision or action can set. */
export const STORY_FLAG_LABELS: Record<string, string> = {
  "river-source-fixed": "Pengolahan limbah di sumber dibangun",
  "community-mobilised": "Warga bergerak bersama membersihkan sungai",
  "sorting-started": "Pemilahan sampah desa dimulai",
  "compost-hub-built": "Pusat kompos pasar berdiri",
  "reduce-reuse-culture": "Kebiasaan kurangi & pakai ulang tumbuh",
  "citizens-educated": "Sekolah menjadi pusat belajar lingkungan",
  "water-monitored": "Kualitas air dipantau warga sekolah",
  "green-restored": "Hutan kota dan koridor hijau ditanam",
  "community-garden": "Kebun komunitas warga tumbuh",
  "clean-energy": "Ladang surya komunitas menyala",
  "energy-audited": "Energi bangunan kota lebih efisien",
  "circular-closed": "Pusat ekonomi sirkular menutup lingkaran",
  "industrial-symbiosis": "Simbiosis industri antar-pabrik berjalan",
};

/**
 * Story events surface in the journal once their flags are set. They are how a
 * choice in one chapter visibly echoes in a later one (cross-district
 * consequence), not just a text blurb: the flags they read are the same flags
 * decisions set, and the final report reads the resulting indicator movement.
 */
export const STORY_EVENTS: StoryEventDefinition[] = [
  {
    id: "ev-ch1-cleaner-river",
    chapter: 1,
    missionId: "save-our-river",
    title: "Sungai mulai pulih",
    body: "Sumber limbah ditangani dan warga bergerak bersama. Sungai mulai jernih kembali.",
    requiresFlags: ["river-source-fixed"],
  },
  {
    id: "ev-ch1-community",
    chapter: 1,
    missionId: "save-our-river",
    title: "Warga bersatu",
    body: "Gotong royong warga menjadi kekuatan yang menjaga sungai setiap hari.",
    requiresFlags: ["community-mobilised"],
  },
  {
    id: "ev-ch2-compost",
    chapter: 2,
    missionId: "zero-waste-neighborhood",
    title: "Sampah organik jadi kompos",
    body: "Sisa pasar berubah menjadi kompos, bukan tumpukan yang membusuk.",
    requiresFlags: ["compost-hub-built"],
  },
  {
    id: "ev-ch3-educated",
    chapter: 3,
    missionId: "clean-water-lessons",
    title: "Kesadaran menyebar dari sekolah",
    body: "Siswa membawa kebiasaan baik pulang, dan kota mulai menjaga lingkungan bersama.",
    requiresFlags: ["citizens-educated"],
  },
  {
    id: "ev-ch3-water-data",
    chapter: 3,
    missionId: "clean-water-lessons",
    title: "Air kini terpantau",
    body: "Data pemantauan sekolah membantu distrik lain mengambil keputusan lebih cepat.",
    requiresFlags: ["water-monitored"],
  },
  {
    id: "ev-ch4-biodiversity",
    chapter: 4,
    missionId: "grow-the-green",
    title: "Burung dan kupu-kupu kembali",
    body: "Koridor hijau menghubungkan taman, dan kehidupan liar menemukan jalannya pulang.",
    requiresFlags: ["green-restored"],
  },
  {
    id: "ev-ch5-clean-energy",
    chapter: 5,
    missionId: "power-the-future",
    title: "Langit lebih bersih",
    body: "Ladang surya menyalurkan energi bersih yang menurunkan beban emisi kota.",
    requiresFlags: ["clean-energy"],
  },
  {
    id: "ev-ch6-circular",
    chapter: 6,
    missionId: "circular-city",
    title: "Lingkaran tertutup",
    body: "Material berpindah dari satu industri ke industri lain, dan sampah berubah menjadi sumber daya.",
    requiresFlags: ["circular-closed"],
  },
  {
    id: "ev-cross-water-garden",
    chapter: 4,
    missionId: "grow-the-green",
    title: "Konsekuensi lintas distrik",
    body: "Data air dari distrik pendidikan membantu taman memilih tanaman penjernih air.",
    requiresFlags: ["water-monitored"],
  },
  {
    id: "ev-cross-circular-energy",
    chapter: 6,
    missionId: "circular-city",
    title: "Konsekuensi lintar distrik",
    body: "Efisiensi energi dari distrik energi membuat proses daur ulang kota lebih hemat.",
    requiresFlags: ["energy-audited"],
  },
];

/** Returns the chapter definition for a mission, or null. */
export function getChapterForMission(missionId: string): StoryChapter | null {
  return STORY_CHAPTERS.find((chapter) => chapter.missionId === missionId) ?? null;
}

/** Story events whose required flags are all currently set. */
export function activeStoryEvents(flags: readonly string[], missionId?: string): StoryEventDefinition[] {
  const owned = new Set(flags);
  return STORY_EVENTS.filter((event) => {
    if (missionId && event.missionId !== missionId) return false;
    return (event.requiresFlags ?? []).every((flag) => owned.has(flag));
  });
}

/** Labels the player has not unlocked yet, for the "masih tersembunyi" list. */
export function lockedStoryFlagLabels(flags: readonly string[]): string[] {
  const owned = new Set(flags);
  return Object.entries(STORY_FLAG_LABELS)
    .filter(([flag]) => !owned.has(flag))
    .map(([, label]) => label);
}
