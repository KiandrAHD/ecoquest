import type { MiniGameDefinition } from "@/domain/types";

/**
 * Data mini-game per misi. Semua jawaban benar berasal dari data ini; engine
 * hanya menilai jawaban pemain terhadap data, tidak pernah mengarang kunci.
 *
 * Model interaksi yang dipakai seragam adalah "matching": setiap pertanyaan
 * menampilkan satu skenario dan pilihan tindakan. Ini cukup untuk semua variasi
 * yang diminta GDD (sumber pencemaran, kategori sampah, solusi energi,
 * pembelajaran lingkungan, keanekaragaman hayati, dan ekonomi sirkular) tanpa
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
      "Pilah setiap item ke kategori yang tepat: organik, kertas, plastik, atau kaca/logam. Pilih satu jawaban per baris.",
    passThreshold: 67,
    questions: [
      {
        id: "market-q1",
        prompt: "Sisa sayur dan buah dari kios pasar.",
        options: [
          { id: "market-q1-a", label: "Organik / kompos" },
          { id: "market-q1-b", label: "Kertas untuk didaur ulang" },
          { id: "market-q1-c", label: "Plastik untuk didaur ulang" },
          { id: "market-q1-d", label: "Kaca/logam untuk didaur ulang" },
        ],
        correctOptionId: "market-q1-a",
        explanation: "Sisa sayur dan buah adalah organik; pisahkan agar dapat diolah menjadi kompos.",
      },
      {
        id: "market-q2",
        prompt: "Kardus bersih bekas pengiriman sayur.",
        options: [
          { id: "market-q2-a", label: "Organik / kompos" },
          { id: "market-q2-b", label: "Kertas untuk didaur ulang" },
          { id: "market-q2-c", label: "Plastik untuk didaur ulang" },
          { id: "market-q2-d", label: "Kaca/logam untuk didaur ulang" },
        ],
        correctOptionId: "market-q2-b",
        explanation: "Kardus bersih termasuk kertas dan dapat dikumpulkan untuk didaur ulang.",
      },
      {
        id: "market-q3",
        prompt: "Botol plastik minuman yang sudah kosong.",
        options: [
          { id: "market-q3-a", label: "Organik / kompos" },
          { id: "market-q3-b", label: "Kertas untuk didaur ulang" },
          { id: "market-q3-c", label: "Plastik untuk didaur ulang" },
          { id: "market-q3-d", label: "Kaca/logam untuk didaur ulang" },
        ],
        correctOptionId: "market-q3-c",
        explanation: "Botol plastik dipisahkan agar dapat masuk alur daur ulang plastik.",
      },
      {
        id: "market-q4",
        prompt: "Kaleng minuman dan botol kaca kosong.",
        options: [
          { id: "market-q4-a", label: "Organik / kompos" },
          { id: "market-q4-b", label: "Kertas untuk didaur ulang" },
          { id: "market-q4-c", label: "Plastik untuk didaur ulang" },
          { id: "market-q4-d", label: "Kaca/logam untuk didaur ulang" },
        ],
        correctOptionId: "market-q4-d",
        explanation: "Kaca dan logam dipisahkan supaya materialnya dapat didaur ulang dengan aman.",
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
  {
    id: "minigame-education",
    missionId: "clean-water-lessons",
    title: "Pelajaran Air Bersih",
    instructions:
      "Cocokkan setiap skenario pendidikan lingkungan dengan tindakan yang paling tepat untuk membangun kesadaran warga.",
    passThreshold: 67,
    questions: [
      {
        id: "edu-q1",
        prompt: "Sekolah ingin melibatkan siswa dalam pemantauan kualitas air sungai.",
        options: [
          { id: "edu-q1-a", label: "Pasang alat ukur otomatis dan siswa hanya lihat hasilnya" },
          { id: "edu-q1-b", label: "Latih siswa mengukur, mencatat, dan melaporkan data secara berkala" },
          { id: "edu-q1-c", label: "Beri tahu siswa bahwa air sungai sudah aman" },
        ],
        correctOptionId: "edu-q1-b",
        explanation:
          "Melibatkan siswa secara aktif dalam pengukuran membangun pemahaman nyata dan kepedulian jangka panjang.",
      },
      {
        id: "edu-q2",
        prompt: "Pedagang pasar menghasilkan limbah cair yang mengalir ke saluran.",
        options: [
          { id: "edu-q2-a", label: "Pasang pipa besar agar air cepat hilang" },
          { id: "edu-q2-b", label: "Bangun sistem pengolahan limbah sederhana dan ajak pedagang merawatnya" },
          { id: "edu-q2-c", label: "Biarkan karena saluran memang untuk membuang air" },
        ],
        correctOptionId: "edu-q2-b",
        explanation:
          "Pengolahan di sumber dan kepemilikan bersama lebih berkelanjutan daripada sekadar mengalirkan air.",
      },
      {
        id: "edu-q3",
        prompt: "Warga baru mulai belajar tentang pemilahan sampah.",
        options: [
          { id: "edu-q3-a", label: "Pasang banyak papan tanpa contoh pemilahan" },
          { id: "edu-q3-b", label: "Berikan pelatihan langsung dengan simulasi pemilahan menggunakan sampah tiruan" },
          { id: "edu-q3-c", label: "Terapkan denda sebelum warga paham" },
        ],
        correctOptionId: "edu-q3-b",
        explanation:
          "Pembelajaran aktif dengan simulasi membangun kebiasaan pemilahan yang benar sebelum ada konsekuensi.",
      },
    ],
  },
  {
    id: "minigame-green",
    missionId: "grow-the-green",
    title: "Jaga Keanekaragaman Hayati",
    instructions:
      "Pilih tindakan yang paling mendukung keanekaragaman hayati dan ruang hijau kota.",
    passThreshold: 67,
    questions: [
      {
        id: "green-q1",
        prompt: "Kota ingin menambah ruang hijau di tengah permukiman padat.",
        options: [
          { id: "green-q1-a", label: "Tanam satu jenis pohon cepat besar di semua lokasi" },
          { id: "green-q1-b", label: "Gunakan berbagai spesies pohon dan tanaman lokal yang cocok untuk fauna" },
          { id: "green-q1-c", label: "Tanam bunga hias di pot di atas trotoar" },
        ],
        correctOptionId: "green-q1-b",
        explanation:
          "Keanekaragaman spesies mendukung fauna lokal; satu jenis pohon tidak cukup makanan atau tempat tinggal.",
      },
      {
        id: "green-q2",
        prompt: "Pembibitan kota ingin menghasilkan tanaman untuk dibagikan ke warga.",
        options: [
          { id: "green-q2-a", label: "Hanya produksi tanaman hias berbuah untuk estetika" },
          { id: "green-q2-b", label: "Pilih tanaman pangan, obat tradisional, dan peneduh yang sesuai iklim lokal" },
          { id: "green-q2-c", label: "Impor benih dari luar negeri yang hasilnya lebih menarik" },
        ],
        correctOptionId: "green-q2-b",
        explanation:
          "Tanaman lokal yang multifungsi lebih tahan terhadap iklim dan memberi manfaat nyata bagi warga.",
      },
      {
        id: "green-q3",
        prompt: "Taman kota sudah penuh sampah dan tanaman yang mati.",
        options: [
          { id: "green-q3-a", label: "Ganti semua dengan beton agar mudah dibersihkan" },
          { id: "green-q3-b", label: "Bersihkan sampah, ganti tanaman mati dengan spesies lokal, dan libatkan warga merawat" },
          { id: "green-q3-c", label: "Tutup taman dan biarkan alam memulihkan sendiri" },
        ],
        correctOptionId: "green-q3-b",
        explanation:
          "Restorasi aktif dengan spesies lokal dan partisipasi warga memastikan taman pulih dan bertahan.",
      },
    ],
  },
  {
    id: "minigame-waste",
    missionId: "circular-city",
    title: "Tutup Lingkaran Material",
    instructions:
      "Cocokkan setiap material/skenario dengan jalur ekonomi sirkular yang tepat: daur ulang, pakai ulang, atau perbaiki.",
    passThreshold: 67,
    questions: [
      {
        id: "waste-q1",
        prompt: "Ban mobil yang aus ditolak di bengkel.",
        options: [
          { id: "waste-q1-a", label: "Bakar di tempat terbuka" },
          { id: "waste-q1-b", label: "Kirim ke pengrajin ban untuk dipotong dan dipakai ulang sebagai pot tanaman" },
          { id: "waste-q1-c", label: "Buang ke TPA" },
        ],
        correctOptionId: "waste-q1-b",
        explanation:
          "Pakai ulang ban bekas sebagai pot atau elemen dekorasi memberi nilai tambah dan mengurangi residu.",
      },
      {
        id: "waste-q2",
        prompt: "Pabrik tekstil menghasilkan limbah kain sisa potongan.",
        options: [
          { id: "waste-q2-a", label: "Simpan di gudang sampai menumpuk" },
          { id: "waste-q2-b", label: "Jual limbah kain ke pengrajin untuk dijadikan tas atau keset" },
          { id: "waste-q2-c", label: "Bakar untuk menghasilkan energi" },
        ],
        correctOptionId: "waste-q2-b",
        explanation:
          "Limbah kain jadi bahan baku pengrajin lokal; ini simbol simbiosis industri dan ekonomi sirkular.",
      },
      {
        id: "waste-q3",
        prompt: "Pakaian warga yang rusak tidak lagi dipakai.",
        options: [
          { id: "waste-q3-a", label: "Buang langsung ke tempat sampah campuran" },
          { id: "waste-q3-b", label: "Kumpulkan di titik pengumpulan untuk diperbaiki atau diberikan ke yang membutuhkan" },
          { id: "waste-q3-c", label: "Simpan di rumah tanpa batas waktu" },
        ],
        correctOptionId: "waste-q3-b",
        explanation:
          "Perbaikan dan redistribusi memperpanjang umur pakaian dan mengurangi permintaan produksi baru.",
      },
      {
        id: "waste-q4",
        prompt: "Sisa makanan restoran yang banyak dari dapur.",
        options: [
          { id: "waste-q4-a", label: "Buang ke saluran air" },
          { id: "waste-q4-b", label: "Jadikan kompos atau kirim ke fasilitas fermentasi biogas" },
          { id: "waste-q4-c", label: "Timbun di belakang gedung" },
        ],
        correctOptionId: "waste-q4-b",
        explanation:
          "Komposting dan biogas mengubah limbah organik jadi sumber daya: kompos untuk tanah dan biogas untuk energi.",
      },
    ],
  },
];

export function getMiniGameDefinition(missionId: string): MiniGameDefinition | undefined {
  return MINI_GAME_DEFINITIONS.find((miniGame) => miniGame.missionId === missionId);
}