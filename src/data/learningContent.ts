import { findMissionByObjective } from "@/data/missionDefinitions";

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
  "market-vendor": {
    title: "Reduce, Reuse, Recycle di pasar",
    body: "Reduce berarti mengurangi kemasan sekali pakai sejak awal. Reuse berarti memakai kembali wadah yang masih layak. Recycle berarti memilah material agar dapat diolah menjadi bahan baru.",
    fact: "Mengurangi dan menggunakan kembali mencegah sampah terbentuk; daur ulang mengolah material setelah digunakan.",
  },

  // --- Misi 03: Clean Water Lessons --------------------------------------
  "edu-awareness": {
    title: "Kelas Hijau dan Pendidikan Lingkungan",
    body: "Kelas hijau adalah ruang belajar tempat siswa mengamati dan merawat lingkungan sekolah. Kebiasaan ramah lingkungan, seperti mematikan keran, menghemat air, dan memilah sampah, dilatih setiap hari. Penggunaan air secara bertanggung jawab dan pengelolaan sampah di sekolah menunjukkan bahwa tindakan kecil pelajar berdampak besar bagi kota.",
    fact: "Sekolah yang menjadikan kelas hijau sebagai kebiasaan melahirkan pelajar yang membawa kebiasaan baik itu ke rumah dan lingkungan sekitarnya.",
  },
  "edu-water": {
    title: "Memantau Kualitas Air",
    body: "Warga dan siswa dapat mengamati warna, bau, sampah, serta organisme di air untuk menilai kondisinya. Catatan rutin membantu mengenali perubahan lebih awal sehingga masalah bisa dicegah sebelum membesar.",
    fact: "Pengamatan lapangan perlu dilakukan dengan aman dan tidak menggantikan uji laboratorium profesional.",
  },

  // --- Misi 04: Grow the Green -------------------------------------------
  "green-biodiversity": {
    title: "Pohon dan keanekaragaman hayati",
    body: "Beragam pohon, semak, dan tanaman berbunga menyediakan makanan, tempat berlindung, dan jalur gerak bagi burung, serangga, dan makhluk hidup lain.",
    fact: "Ruang hijau yang terdiri dari banyak spesies biasanya lebih tahan terhadap hama dan perubahan cuaca daripada area satu spesies.",
  },
  "green-nursery": {
    title: "Pembibitan tanaman lokal",
    body: "Bibit tanaman lokal lebih cocok dengan iklim setempat. Pilihan tanaman yang tepat membuat ruang hijau lebih mudah dirawat dan lebih bermanfaat bagi fauna.",
    fact: "Kompos dari sampah organik dapat mengembalikan nutrisi ke media tanam pembibitan.",
  },

  // --- Misi 05: Power the Future -----------------------------------------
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

  // --- Misi 06: Circular City ---------------------------------------------
  "waste-chain": {
    title: "Rantai produksi material",
    body: "Produk dimulai dari bahan baku, diproduksi, digunakan, lalu sering dibuang. Ekonomi sirkular merancang agar material diperbaiki, dipakai ulang, atau didaur ulang sebelum menjadi residu.",
    fact: "Mencegah sampah sejak desain dan penggunaan biasanya lebih hemat energi daripada mengolahnya setelah dibuang.",
  },
  "waste-recycling": {
    title: "Daur ulang dan kualitas material",
    body: "Material yang dipilah bersih lebih mudah menjadi bahan baku baru. Campuran kotor membuat proses daur ulang lebih sulit dan menurunkan kualitas hasilnya.",
    fact: "Daur ulang penting, tetapi mengurangi dan menggunakan kembali tetap berada lebih awal dalam hierarki pengelolaan sampah.",
  },
  "waste-mrf": {
    title: "Fasilitas pemulihan material",
    body: "Fasilitas pemulihan material memisahkan kertas, plastik, logam, kaca, dan residu. Alat bantu dan pekerja memilah agar sebanyak mungkin material kembali ke siklus produksi.",
    fact: "Pemilahan dari sumber membuat pekerjaan fasilitas pemulihan lebih aman dan hasil material lebih bernilai.",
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
  if (learningId.startsWith("edu-")) return "MISI 03";
  if (learningId.startsWith("green-")) return "MISI 04";
  if (learningId.startsWith("energy-")) return "MISI 05";
  if (learningId.startsWith("waste-")) return "MISI 06";
  return "MISI 01";
}

/**
 * Menyelesaikan id materi stabil dari sebuah objek dunia.
 *
 * Sebuah hotspot memakai id objective-nya (`education-classroom`). Misi 01/02
 * memakai id yang sekaligus menjadi id materi, jadi keduanya identik. Misi 03+
 * memakai id objective dan id materi yang berbeda (`education-classroom` →
 * `edu-awareness`), sehingga `learningId` yang dideklarasikan objective
 * diprioritaskan. Objek yang bukan objective (mis. NPC tanpa materi) menjadi
 * null, sehingga panel tidak pernah menampilkan materi misi lain secara keliru.
 */
export function resolveLearningId(objectId: string | null | undefined): string | null {
  if (!objectId) return null;
  const objective = findMissionByObjective(objectId)?.objectives.find((item) => item.id === objectId);
  if (objective?.learningId) return objective.learningId;
  return LESSONS[objectId] ? objectId : null;
}