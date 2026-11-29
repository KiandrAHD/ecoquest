/**
 * Materi belajar per learningId.
 *
 * Semua konten edukasi misi berada di sini, bukan di komponen UI. Panel belajar
 * hanya menampilkan data yang dipilih berdasarkan `learningId` stabil, sehingga
 * misi 02 dan 03 tidak lagi memakai materi misi 01 secara keliru.
 */
export interface Lesson {
  title: string;
  body: string;
  fact: string;
}

const LESSONS: Record<string, Lesson> = {
  // --- Misi 01: Save Our River -------------------------------------------
  "knowledge-eco": {
    title: "Air bersih dan pengolahan limbah",
    body: "Air limbah dari rumah tangga perlu dikelola sebelum kembali ke lingkungan. Mengurangi pencemaran dari sumbernya membantu menjaga kualitas air.",
    fact: "Membersihkan sungai mengatasi sampah yang sudah ada, tetapi pencegahan dan pengolahan limbah membantu menangani sumber masalah.",
  },
  "clue-drain": {
    title: "Periksa saluran air",
    body: "Saluran air dapat membawa berbagai material menuju sungai. Menemukan sumber masalah membantu warga menentukan tindakan yang lebih sesuai.",
    fact: "Dalam ECOQUEST, dampak yang terlihat adalah nilai simulasi game, bukan hasil pengukuran kualitas air nyata.",
  },
  "clue-waste": {
    title: "Sampah di tepi sungai",
    body: "Sampah yang terbawa hujan dapat menyumbat saluran dan masuk ke sungai. Pemilahan, tempat penampungan, dan aksi warga membantu mencegahnya.",
    fact: "Solusi yang kuat tidak hanya membersihkan akibatnya. Solusi juga mengurangi sampah sejak dari sumbernya.",
  },
  "eco-companion": {
    title: "Petunjuk dari ECO",
    body: "Amati hubungan antara rumah, saluran air, sampah, dan sungai. Satu masalah lingkungan sering membutuhkan tindakan bersama dari banyak pihak.",
    fact: "Cari dua petunjuk lagi untuk memahami masalah dari beberapa sudut pandang.",
  },

  // --- Misi 02: Zero Waste Neighborhood ----------------------------------
  "market-sorting": {
    title: "Memilah sampah dari sumbernya",
    body: "Sampah pasar dapat dipisahkan menjadi organik, anorganik, dan residu. Pemilahan di sumber membuat tiap jenis sampah bisa diolah dengan cara yang tepat.",
    fact: "Sampah yang sudah tercampur lebih sulit didaur ulang karena bahan yang berbeda menempel satu sama lain.",
  },
  "market-organic": {
    title: "Sampah organik menjadi kompos",
    body: "Sisa sayur, buah, dan daun di pasar adalah bahan organik. Bila dipisahkan, bahan ini bisa difermentasi menjadi kompos untuk kebun dan pertanian.",
    fact: "Kompos mengembalikan nutrisi ke tanah sehingga mengurangi kebutuhan pupuk baru.",
  },

  // --- Misi 03: Power the Future -----------------------------------------
  "energy-grid": {
    title: "Dari mana listrik kita berasal?",
    body: "Sebagian besar listrik kota masih dihasilkan dari bahan bakar fosil yang menghasilkan emisi. Mencampur sumber terbarukan menurunkan emisi secara bertahap.",
    fact: "Jaringan listrik menyalurkan energi dari banyak pembangkit sekaligus, sehingga sumber bersih dan kotor bisa bercampur.",
  },
  "energy-solar": {
    title: "Energi terbarukan dan efisiensi",
    body: "Panel surya mengubah cahaya matahari menjadi listrik tanpa membakar bahan bakar. Menghemat energi juga menurunkan kebutuhan pembangkit.",
    fact: "Energi paling murah adalah energi yang tidak perlu dipakai, itulah mengapa efisiensi sama pentingnya dengan sumber bersih.",
  },
};

/** Mengambil materi berdasarkan id stabil; null bila belum ditulis. */
export function getLesson(learningId: string | null | undefined): Lesson | null {
  if (!learningId) return null;
  return LESSONS[learningId] ?? null;
}

/** Label singkat misi untuk header panel belajar. */
export function getLessonMissionLabel(learningId: string | null | undefined): string | null {
  if (!learningId) return null;
  if (learningId.startsWith("market-")) return "MISI 02";
  if (learningId.startsWith("energy-")) return "MISI 03";
  return "MISI 01";
}