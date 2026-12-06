/**
 * Tutorial video configuration and storyboard content.
 *
 * Phase 8 ships a *real* video player component, but the repository contains no
 * recorded footage (`public/` holds only the favicon and branding images).
 * `TUTORIAL_VIDEO.available` is therefore `false` and the component renders the
 * interactive visual fallback instead of pretending a file exists. When footage
 * is recorded, set `available: true`, drop the files under `public/assets/video/`
 * and fill in the sources below — no component change is required.
 *
 * See `.docs/phase-8/VIDEO_TUTORIAL_SPECIFICATION.md` for the recording brief.
 */

export interface TutorialVideoSource {
  src: string;
  type: string;
}

export interface TutorialVideoConfig {
  /** True only when the real files exist and are served. */
  available: boolean;
  /** Ordered WebM/MP4 sources; the browser picks the first it can play. */
  sources: TutorialVideoSource[];
  /** Poster/thumbnail shown before playback (lazy, not on initial load). */
  poster: string;
  /** WebVTT subtitle tracks (Bahasa Indonesia). */
  subtitleTracks: Array<{ src: string; srcLang: string; label: string; default?: boolean }>;
  /** Target duration for the recording brief. */
  targetDurationSeconds: [number, number];
}

export const TUTORIAL_VIDEO: TutorialVideoConfig = {
  available: false,
  sources: [
    { src: "/assets/video/ecoquest-cara-bermain.webm", type: "video/webm" },
    { src: "/assets/video/ecoquest-cara-bermain.mp4", type: "video/mp4" },
  ],
  poster: "/assets/video/ecoquest-cara-bermain-poster.jpg",
  subtitleTracks: [
    {
      src: "/assets/video/ecoquest-cara-bermain-id.vtt",
      srcLang: "id",
      label: "Bahasa Indonesia",
      default: true,
    },
  ],
  targetDurationSeconds: [45, 60],
};

/** One chapter of the intended tutorial video, reused by the visual fallback. */
export interface TutorialChapter {
  id: string;
  /** 1-based chapter number as a zero-padded string ("01"). */
  number: string;
  title: string;
  /** Short narration; mirrors the planned voice-over/subtitle line. */
  narration: string;
  /** Bullet points shown in the visual fallback. */
  points: string[];
  /** Illustration key for the fallback (see TutorialStoryboard). */
  illustration: "welcome" | "move" | "interact" | "objective" | "minigame" | "decision";
}

export const TUTORIAL_CHAPTERS: readonly TutorialChapter[] = [
  {
    id: "intro",
    number: "01",
    title: "Selamat datang di EcoQuest",
    narration:
      "EcoQuest adalah petualangan edukasi. Jelajahi Nusantara Valley, temukan masalah lingkungan, dan bantu warga mengambil keputusan.",
    points: [
      "Kamu berperan sebagai Young Future Architect.",
      "Setiap distrik punya masalah lingkungan yang berbeda.",
      "Semua progres tersimpan otomatis di perangkatmu.",
    ],
    illustration: "welcome",
  },
  {
    id: "move",
    number: "02",
    title: "Cara bergerak",
    narration:
      "Di komputer gunakan tombol WASD atau panah. Di ponsel gunakan joystick di kiri bawah, atau ketuk lokasi tujuan.",
    points: [
      "Komputer: WASD / panah.",
      "Ponsel: joystick analog di kiri bawah.",
      "Ponsel: ketuk tanah untuk berjalan otomatis (tap-to-move).",
    ],
    illustration: "move",
  },
  {
    id: "interact",
    number: "03",
    title: "Cara berinteraksi",
    narration:
      "Dekati karakter atau objek sampai muncul sorotan, lalu tekan tombol Interaksi. Di komputer tekan E.",
    points: [
      "Komputer: tekan E saat objek berkedip.",
      "Ponsel: tombol Interaksi muncul saat objek dekat.",
      "Tombol berubah sesuai objek: Bicara, Baca, Periksa, Ambil.",
    ],
    illustration: "interact",
  },
  {
    id: "objective",
    number: "04",
    title: "Cara mengikuti tujuan",
    narration:
      "Jalur emas dan penanda menunjukkan tujuan berikutnya. Ikuti penunjuk arah dan label nama tujuan.",
    points: [
      "Panel tujuan selalu menunjukkan langkah aktif.",
      "Jalur emas menuntun menuju target.",
      "Panah tepi layar muncul saat target di luar layar.",
    ],
    illustration: "objective",
  },
  {
    id: "minigame",
    number: "05",
    title: "Cara menyelesaikan mini-game",
    narration:
      "Setelah menelusuri petunjuk, buka mini-game dari panel tujuan. Baca tiap pertanyaan sebelum menjawab.",
    points: [
      "Mini-game menguji pemahaman, bukan kecepatan.",
      "Kamu boleh mencoba ulang hingga lulus.",
      "Tidak ada hukuman waktu.",
    ],
    illustration: "minigame",
  },
  {
    id: "decision",
    number: "06",
    title: "Cara mengambil keputusan",
    narration:
      "Bandingkan biaya, manfaat, dan risiko setiap rencana, lalu pilih satu. Pilihanmu mengubah kota.",
    points: [
      "Setiap rencana punya konsekuensi nyata.",
      "Keputusan mengubah indikator kota secara permanen.",
      "Tuliskan alasanmu di jurnal setelah memilih.",
    ],
    illustration: "decision",
  },
];

/**
 * A save is "resumable" when the player has actually started something. A brand
 * new device (no save / all missions untouched) must not offer "Lanjutkan".
 */
export function hasResumableProgress(input: {
  missionCompletions: number;
  hasInProgressOrCompleted: boolean;
}): boolean {
  return input.missionCompletions > 0 || input.hasInProgressOrCompleted;
}
