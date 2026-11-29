import type { MiniGameDefinition } from "@/domain/types";

/**
 * Data mini-game per misi. Semua jawaban benar berasal dari data ini; engine
 * hanya menilai jawaban pemain terhadap data, tidak pernah mengarang kunci.
 *
 * Model interaksi yang dipakai seragam adalah "matching": setiap pertanyaan
 * menampilkan satu skenario dan pilihan tindakan. Ini cukup untuk tiga variasi
 * yang diminta GDD (sumber pencemaran, kategori sampah, solusi energi) tanpa
 * menduplikasi mesin penilaian.
 */
export const MINI_GAME_DEFINITIONS: MiniGameDefinition[] = [
  {
    id: "minigame-river",
    missionId: "save-our-river",
    title: "Detektif Sumber Pencemaran",
    instructions:
      "Cocokkan setiap sumber masalah dengan tindakan pencegahan yang paling tepat. Pilih satu jawaban per baris.",
    passThreshold: 67,
    questions: [
      {
        id: "river-q1",
        prompt: "Air limbah rumah tangga mengalir langsung ke sungai tanpa diolah.",
        options: [
          { id: "river-q1-a", label: "Membangun pengolahan limbah rumah tangga" },
          { id: "river-q1-b", label: "Membiarkan sungai membersihkan dirinya" },
          { id: "river-q1-c", label: "Menambah frekuensi kerja bakti saja" },
        ],
        correctOptionId: "river-q1-a",
        explanation:
          "Membersihkan sampah tidak menghilangkan sumbernya. Pengolahan limbah menangani pencemaran di sumber.",
      },
      {
        id: "river-q2",
        prompt: "Warga membuang sampah plastik ke tepi sungai setiap hari.",
        options: [
          { id: "river-q2-a", label: "Memasang papan larangan tanpa fasilitas" },
          { id: "river-q2-b", label: "Menyediakan pemilahan dan pengangkutan sampah" },
          { id: "river-q2-c", label: "Membakar sampah di tepi sungai" },
        ],
        correctOptionId: "river-q2-b",
        explanation:
          "Perubahan perilaku butuh sistem pendukung: tempat pemilahan dan pengangkutan yang jelas.",
      },
      {
        id: "river-q3",
        prompt: "Sungai sudah dibersihkan, tetapi sumber limbah masih berjalan.",
        options: [
          { id: "river-q3-a", label: "Cukup, sungai sudah bersih selamanya" },
          { id: "river-q3-b", label: "Bersihkan lagi setiap minggu tanpa mengubah sumber" },
          { id: "river-q3-c", label: "Tangani sumber limbah agar tidak terulang" },
        ],
        correctOptionId: "river-q3-c",
        explanation:
          "Pencegahan di sumber mencegah pencemaran kembali; pembersihan berulang hanya menutupi gejala.",
      },
    ],
  },
  {
    id: "minigame-market",
    missionId: "zero-waste-neighborhood",
    title: "Pilah Sampah Pasar",
    instructions:
      "Tempatkan setiap jenis sampah ke kategori pengelolaan yang paling tepat. Pilih satu jawaban per baris.",
    passThreshold: 67,
    questions: [
      {
        id: "market-q1",
        prompt: "Sisa sayur dan buah dari kios pasar.",
        options: [
          { id: "market-q1-a", label: "Kompos organik" },
          { id: "market-q1-b", label: "Daur ulang plastik" },
          { id: "market-q1-c", label: "Tempat sampah campuran" },
        ],
        correctOptionId: "market-q1-a",
        explanation: "Sampah organik pasar paling tepat diolah menjadi kompos.",
      },
      {
        id: "market-q2",
        prompt: "Botol plastik minuman yang sudah kosong.",
        options: [
          { id: "market-q2-a", label: "Kompos organik" },
          { id: "market-q2-b", label: "Daur ulang plastik" },
          { id: "market-q2-c", label: "Dibakar di belakang kios" },
        ],
        correctOptionId: "market-q2-b",
        explanation: "Plastik termasuk material yang dapat didaur ulang, bukan sampah organik.",
      },
      {
        id: "market-q3",
        prompt: "Pedagang ingin mengurangi kantong sekali pakai.",
        options: [
          { id: "market-q3-a", label: "Menambah kantong plastik gratis" },
          { id: "market-q3-b", label: "Mendorong pembeli membawa wadah sendiri" },
          { id: "market-q3-c", label: "Menimbun kantong bekas di gudang" },
        ],
        correctOptionId: "market-q3-b",
        explanation:
          "Mengurangi dari sumber lebih baik daripada menumpuk sampah yang sudah ada.",
      },
    ],
  },
  {
    id: "minigame-energy",
    missionId: "power-the-future",
    title: "Rencanakan Energi Kota",
    instructions:
      "Cocokkan setiap kebutuhan kota dengan solusi energi atau efisiensi yang paling relevan.",
    passThreshold: 67,
    questions: [
      {
        id: "energy-q1",
        prompt: "Kota ingin menambah pasokan listrik tanpa menaikkan emisi.",
        options: [
          { id: "energy-q1-a", label: "Ladang surya komunitas" },
          { id: "energy-q1-b", label: "Pembangkit batu bara baru" },
          { id: "energy-q1-c", label: "Menaikkan tarif tanpa perubahan" },
        ],
        correctOptionId: "energy-q1-a",
        explanation: "Energi terbarukan menambah pasokan dengan emisi jauh lebih rendah.",
      },
      {
        id: "energy-q2",
        prompt: "Bangunan sekolah memakai listrik berlebihan saat siang.",
        options: [
          { id: "energy-q2-a", label: "Membiarkan karena sekolah besar" },
          { id: "energy-q2-b", label: "Audit efisiensi dan perbaikan peralatan" },
          { id: "energy-q2-c", label: "Menambah panel surya tanpa mengurangi boros" },
        ],
        correctOptionId: "energy-q2-b",
        explanation:
          "Efisiensi mengurangi kebutuhan lebih dulu, sehingga sumber bersih tidak terbuang untuk pemborosan.",
      },
      {
        id: "energy-q3",
        prompt: "Warga sudah memakai energi terbarukan. Apakah penghematan masih penting?",
        options: [
          { id: "energy-q3-a", label: "Tidak, energi terbarukan bebas biaya" },
          { id: "energy-q3-b", label: "Ya, karena sumber daya dan biaya tetap terbatas" },
          { id: "energy-q3-c", label: "Hanya saat listrik padam" },
        ],
        correctOptionId: "energy-q3-b",
        explanation:
          "Energi terbarukan tetap punya biaya dan keterbatasan; efisiensi menjaga sistem berkelanjutan.",
      },
    ],
  },
];

export function getMiniGameDefinition(missionId: string): MiniGameDefinition | undefined {
  return MINI_GAME_DEFINITIONS.find((miniGame) => miniGame.missionId === missionId);
}