import type { AssessmentDefinition, AssessmentQuestion } from "@/engine/assessment";

/**
 * Program-level pre-test and post-test (Phase 5).
 *
 * Both forms measure the same learning outcomes (EDUCATION_FRAMEWORK §4) using
 * the same question blueprint, but the post-test rewords prompts and reorders
 * options so a player cannot answer from memory of the pre-test alone. Question
 * IDs are stable and each item is linked to a learning outcome, a learning
 * module, and a source reference.
 *
 * Theme distribution (9–12 total recommended by the framework):
 * air 3 · sampah 3 · energi 3 · SDGs 2 = 11.
 */

const AIR_QUESTIONS: AssessmentQuestion[] = [
  {
    id: "aq-air-1",
    theme: "air",
    prompt: "Air limbah rumah tangga mengalir langsung ke sungai tanpa diolah. Apa dampak yang paling mungkin terjadi?",
    options: [
      { id: "aq-air-1-a", label: "Kualitas air sungai menurun karena mengandung pencemar" },
      { id: "aq-air-1-b", label: "Sungai otomatis membersihkan dirinya sendiri" },
      { id: "aq-air-1-c", label: "Hanya biota di dasar sungai yang terpengaruh, air tetap aman" },
    ],
    correctOptionId: "aq-air-1-a",
    correctFeedback:
      "Benar. Limbah yang tidak diolah dapat menurunkan kualitas air sungai karena membawa berbagai pencemar. Inilah alasan pengolahan limbah di sumbernya penting.",
    incorrectFeedback:
      "Belum tepat. Tidak diolahnya limbah rumah tangga dapat menurunkan kualitas air sungai; sungai tidak membersihkan dirinya sepenuhnya terhadap pencemar yang terus masuk.",
    explanation:
      "Air limbah domestik yang tidak diolah dapat menurunkan kualitas air sungai. Mengurangi pencemaran dari sumbernya membantu menjaga kualitas air.",
    learningId: "knowledge-eco",
    outcomeIds: ["LO-01", "LO-02"],
    source: { label: "SDG 6 — Clean Water and Sanitation", url: "https://sdgs.un.org/goals/goal6" },
  },
  {
    id: "aq-air-2",
    theme: "air",
    prompt: "Apa perbedaan antara membersihkan sungai dan mencegah pencemaran?",
    options: [
      { id: "aq-air-2-a", label: "Membersihkan menangani akibat, mencegah menangani sumber masalah" },
      { id: "aq-air-2-b", label: "Keduanya sama, hanya istilah yang berbeda" },
      { id: "aq-air-2-c", label: "Mencegah hanya berpengaruh pada sungai besar" },
    ],
    correctOptionId: "aq-air-2-a",
    correctFeedback:
      "Benar. Membersihkan mengatasi sampah yang sudah ada, sedangkan pencegahan dan pengolahan limbah menangani sumber pencemaran agar tidak terulang.",
    incorrectFeedback:
      "Belum tepat. Keduanya berbeda: pembersihan menangani akibat yang sudah terjadi, sementara pencegahan mengurangi pencemaran sejak dari sumbernya.",
    explanation:
      "Membersihkan sungai mengatasi sampah yang sudah ada, tetapi pencegahan dan pengolahan limbah membantu menangani sumber masalah.",
    learningId: "knowledge-eco",
    outcomeIds: ["LO-02", "LO-03"],
    source: { label: "SDG 6.3 — improve water quality by reducing pollution", url: "https://sdgs.un.org/goals/goal6" },
  },
  {
    id: "aq-air-3",
    theme: "air",
    prompt: "Warga ingin membersihkan sungai dan mencegahnya kotor lagi. Langkah apakah yang paling lengkap?",
    options: [
      { id: "aq-air-3-a", label: "Membersihkan sungai sekali lalu menghentikan aktivitas" },
      { id: "aq-air-3-b", label: "Membersihkan berkala tanpa mengubah kebiasaan warga" },
      { id: "aq-air-3-c", label: "Membersihkan sungai sekaligus mengelola limbah dan sampah dari sumbernya" },
    ],
    correctOptionId: "aq-air-3-c",
    correctFeedback:
      "Benar. Aksi yang bertahan lama menggabungkan pembersihan dengan pengelolaan limbah dan sampah dari sumbernya, serta peran bersama warga.",
    incorrectFeedback:
      "Belum tepat. Pembersihan saja tidak cukup; limbah dan sampah perlu dikelola mulai dari sumbernya agar pencemaran tidak terulang.",
    explanation:
      "Solusi yang kuat tidak hanya membersihkan akibatnya, tetapi juga mengurangi pencemaran sejak dari sumbernya dan melibatkan warga.",
    learningId: "clue-waste",
    outcomeIds: ["LO-03", "LO-06"],
    source: { label: "SDG 6.b — support local participation", url: "https://sdgs.un.org/goals/goal6" },
  },
];

const WASTE_QUESTIONS: AssessmentQuestion[] = [
  {
    id: "aq-waste-1",
    theme: "sampah",
    prompt: "Sisa sayur dan buah di pasar paling tepat diolah dengan cara…",
    options: [
      { id: "aq-waste-1-a", label: "Dijadikan kompos organik" },
      { id: "aq-waste-1-b", label: "Dicampur dengan botol plastik" },
      { id: "aq-waste-1-c", label: "Dibakar di belakang kios" },
    ],
    correctOptionId: "aq-waste-1-a",
    correctFeedback:
      "Benar. Sampah organik seperti sisa sayur dan buah dapat difermentasi menjadi kompos yang mengembalikan nutrisi ke tanah.",
    incorrectFeedback:
      "Belum tepat. Sisa sayur dan buah adalah sampah organik; mengolahnya menjadi kompos lebih tepat daripada mencampurnya atau membakarnya.",
    explanation:
      "Sampah organik pasar dapat dijadikan kompos. Kompos mengembalikan nutrisi ke tanah sehingga mengurangi kebutuhan pupuk baru.",
    learningId: "market-organic",
    outcomeIds: ["LO-01", "LO-04"],
    source: { label: "SDG 12.5 — reduce waste through prevention, recycling and reuse", url: "https://sdgs.un.org/goals/goal12" },
  },
  {
    id: "aq-waste-2",
    theme: "sampah",
    prompt: "Kantor ingin mengurangi sampah dari sumbernya. Tindakan yang paling sesuai adalah…",
    options: [
      { id: "aq-waste-2-a", label: "Menyediakan tempat sampah tambahan saja" },
      { id: "aq-waste-2-b", label: "Mengurangi penggunaan barang sekali pakai" },
      { id: "aq-waste-2-c", label: "Mengangkut sampah lebih sering" },
    ],
    correctOptionId: "aq-waste-2-b",
    correctFeedback:
      "Benar. Mengurangi penggunaan barang sekali pakai mencegah sampah sejak dari sumbernya, sesuai prinsip reduce.",
    incorrectFeedback:
      "Belum tepat. Menambah tempat sampah atau frekuensi pengangkutan tidak mengurangi jumlah sampah; pencegahannya dimulai dari mengurangi pemakaian sekali pakai.",
    explanation:
      "Mengurangi sampah dari sumbernya lebih baik daripada mengelola sampah yang sudah terlanjur ada. Ini inti prinsip reduce dalam 3R.",
    learningId: "market-sorting",
    outcomeIds: ["LO-04", "LO-06"],
    source: { label: "SDG 12.8 — information for sustainable lifestyles", url: "https://sdgs.un.org/goals/goal12" },
  },
  {
    id: "aq-waste-3",
    theme: "sampah",
    prompt: "Botol plastik kosong yang sudah bersih paling cocok…",
    options: [
      { id: "aq-waste-3-a", label: "Didaur ulang" },
      { id: "aq-waste-3-b", label: "Dikubur bersama sampah organik" },
      { id: "aq-waste-3-c", label: "Dimasukkan ke tong sampah campur" },
    ],
    correctOptionId: "aq-waste-3-a",
    correctFeedback:
      "Benar. Plastik yang bersih dapat didaur ulang, sehingga mengurangi kebutuhan bahan baku baru dan sampah yang masuk ke lingkungan.",
    incorrectFeedback:
      "Belum tepat. Plastik bukan sampah organik; bila bersih, plastik lebih tepat didaur ulang daripada dikubur atau dicampur dengan sampah lain.",
    explanation:
      "Sampah yang sudah tercampur lebih sulit didaur ulang. Memilah di sumber membuat setiap jenis sampah dapat diolah dengan cara yang tepat.",
    learningId: "market-sorting",
    outcomeIds: ["LO-01", "LO-04"],
    source: { label: "SDG 12.5 — substantially reduce waste generation", url: "https://sdgs.un.org/goals/goal12" },
  },
];

const ENERGY_QUESTIONS: AssessmentQuestion[] = [
  {
    id: "aq-energy-1",
    theme: "energi",
    prompt: "Manakah yang merupakan contoh sumber energi terbarukan?",
    options: [
      { id: "aq-energy-1-a", label: "Energi surya" },
      { id: "aq-energy-1-b", label: "Batu bara" },
      { id: "aq-energy-1-c", label: "Bahan bakar fosil" },
    ],
    correctOptionId: "aq-energy-1-a",
    correctFeedback:
      "Benar. Energi surya adalah energi terbarukan: sumbernya dapat diperbarui dan tidak menghabiskan bahan bakar fosil.",
    incorrectFeedback:
      "Belum tepat. Batu bara dan bahan bakar fosil tidak terbarukan karena persediaannya terbatas; contoh terbarukan antara lain energi surya.",
    explanation:
      "Energi terbarukan seperti surya berasal dari sumber yang dapat diperbarui dan dampaknya terhadap perubahan iklim jauh lebih rendah daripada bahan bakar fosil.",
    learningId: "energy-solar",
    outcomeIds: ["LO-04"],
    source: { label: "SDG 7.2 — increase share of renewable energy", url: "https://sdgs.un.org/goals/goal7" },
  },
  {
    id: "aq-energy-2",
    theme: "energi",
    prompt: "Kota sudah memakai energi terbarukan. Apakah efisiensi energi masih penting?",
    options: [
      { id: "aq-energy-2-a", label: "Tidak, energi terbarukan tidak pernah terbatas" },
      { id: "aq-energy-2-b", label: "Ya, karena sumber daya dan biaya tetap terbatas" },
      { id: "aq-energy-2-c", label: "Hanya saat tidak ada matahari" },
    ],
    correctOptionId: "aq-energy-2-b",
    correctFeedback:
      "Benar. Energi terbarukan tetap memiliki biaya dan keterbatasan, sehingga menghemat energi menjaga sistem tetap berkelanjutan.",
    incorrectFeedback:
      "Belum tepat. Energi terbarukan pun tetap punya biaya dan keterbatasan; efisiensi penting agar energi bersih tidak terbuang untuk pemborosan.",
    explanation:
      "Energi paling murah adalah energi yang tidak perlu dipakai. Efisiensi sama pentingnya dengan sumber bersih untuk menjaga keberlanjutan.",
    learningId: "energy-solar",
    outcomeIds: ["LO-04", "LO-03"],
    source: { label: "SDG 7.3 — double the global rate of improvement in energy efficiency", url: "https://sdgs.un.org/goals/goal7" },
  },
  {
    id: "aq-energy-3",
    theme: "energi",
    prompt: "Sekolah boros listrik di siang hari. Langkah paling efektif adalah…",
    options: [
      { id: "aq-energy-3-a", label: "Melakukan audit efisiensi dan memperbaiki peralatan" },
      { id: "aq-energy-3-b", label: "Menambah pemakaian tanpa perubahan" },
      { id: "aq-energy-3-c", label: "Mengalihkan seluruh beban ke satu pembangkit" },
    ],
    correctOptionId: "aq-energy-3-a",
    correctFeedback:
      "Benar. Audit efisiensi menemukan pemicu pemborosan, lalu perbaikan alat mengurangi kebutuhan listrik secara nyata.",
    incorrectFeedback:
      "Belum tepat. Tanpa mengubah pola dan peralatan, penambahan tidak menyelesaikan pemborosan; audit efisiensi mengidentifikasi sumber pemborosan lebih dulu.",
    explanation:
      "Efisiensi mengurangi kebutuhan energi lebih dulu, sehingga sumber bersih tidak terbuang untuk pemborosan.",
    learningId: "energy-grid",
    outcomeIds: ["LO-04", "LO-02"],
    source: { label: "SDG 7.3 — energy efficiency", url: "https://sdgs.un.org/goals/goal7" },
  },
];

const SDG_1_QUESTION: AssessmentQuestion = {
  id: "aq-sdg-1",
  theme: "sdg",
  prompt: "Misi menjaga kualitas sungai paling dekat hubungannya dengan tujuan SDG yang mana?",
  options: [
    { id: "aq-sdg-1-a", label: "SDG 6 — Air Bersih dan Sanitasi" },
    { id: "aq-sdg-1-b", label: "SDG 7 — Energi Bersih dan Terjangkau" },
    { id: "aq-sdg-1-c", label: "SDG 12 — Konsumsi dan Produksi" },
  ],
  correctOptionId: "aq-sdg-1-a",
  correctFeedback:
    "Benar. Kualitas air dan pengelolaan limbah terkait langsung dengan SDG 6 (Air Bersih dan Sanitasi), khususnya target 6.3.",
  incorrectFeedback:
    "Belum tepat. Hubungannya paling erat dengan SDG 6 (Air Bersih dan Sanitasi). SDG 7 lebih terkait energi, dan SDG 12 lebih terkait konsumsi serta produksi.",
  explanation:
    "Misi air memetakan konten edukasi terhadap SDG 6, terutama target 6.3 tentang kualitas air. Pemetaan ini bukan pengukuran resmi SDG.",
  learningId: "knowledge-eco",
  outcomeIds: ["LO-05"],
  source: { label: "United Nations — The 17 Goals", url: "https://sdgs.un.org/goals" },
};

const SDG_2_QUESTION: AssessmentQuestion = {
  id: "aq-sdg-2",
  theme: "sdg",
  prompt: "Misi energi terbarukan dan efisiensi energi paling dekat hubungannya dengan…",
  options: [
    { id: "aq-sdg-2-a", label: "SDG 7 — Energi Bersih dan Terjangkau" },
    { id: "aq-sdg-2-b", label: "SDG 6 — Air Bersih dan Sanitasi" },
    { id: "aq-sdg-2-c", label: "SDG 5 — Kesetaraan Gender" },
  ],
  correctOptionId: "aq-sdg-2-a",
  correctFeedback:
    "Benar. Energi terbarukan dan efisiensi energi terkait SDG 7 (Energi Bersih dan Terjangkau), khususnya target 7.2 dan 7.3.",
  incorrectFeedback:
    "Belum tepat. Topik energi dipetakan ke SDG 7 (Energi Bersih dan Terjangkau). SDG 6 terkait air dan SDG 5 terkait kesetaraan gender.",
  explanation:
    "Materi energi terbarukan dan efisiensi dipetakan ke SDG 7, terutama target 7.2 dan 7.3. Hubungan ini merupakan peta konten, bukan pengukuran resmi SDG.",
  learningId: "energy-grid",
  outcomeIds: ["LO-05"],
  source: { label: "United Nations — SDG 7", url: "https://sdgs.un.org/goals/goal7" },
};

/**
 * Post-test wording and option order, keyed by pre-test question id.
 * Option IDs stay bound to their original content so `correctOptionId` remains
 * correct; only the prompt wording and display order change.
 */
const POST_WORDING: Record<string, { prompt: string; options: AssessmentQuestion["options"] }> = {
  "aq-air-1": {
    prompt: "Sebuah rumah tangga membuang limbahnya langsung ke sungai. Yang paling mungkin terjadi pada air sungai adalah…",
    options: [
      { id: "aq-air-1-a", label: "Kualitas air sungai menurun karena mengandung pencemar" },
      { id: "aq-air-1-c", label: "Hanya biota di dasar sungai yang terpengaruh, air tetap aman" },
      { id: "aq-air-1-b", label: "Sungai otomatis membersihkan dirinya sendiri" },
    ],
  },
  "aq-air-2": {
    prompt: "Manakah pernyataan yang paling tepat tentang pembersihan dan pencegahan pencemaran sungai?",
    options: [
      { id: "aq-air-2-a", label: "Membersihkan menangani akibat, mencegah menangani sumber masalah" },
      { id: "aq-air-2-c", label: "Mencegah hanya berpengaruh pada sungai besar" },
      { id: "aq-air-2-b", label: "Keduanya sama, hanya istilah yang berbeda" },
    ],
  },
  "aq-air-3": {
    prompt: "Suatu kampung ingin sungainya bersih dalam jangka panjang. Strategi yang paling tepat adalah…",
    options: [
      { id: "aq-air-3-c", label: "Membersihkan sungai sekaligus mengelola limbah dan sampah dari sumbernya" },
      { id: "aq-air-3-a", label: "Membersihkan sungai sekali lalu menghentikan aktivitas" },
      { id: "aq-air-3-b", label: "Membersihkan berkala tanpa mengubah kebiasaan warga" },
    ],
  },
  "aq-waste-1": {
    prompt: "Kulit buah dan sisa sayuran di pasar sebaiknya…",
    options: [
      { id: "aq-waste-1-a", label: "Dijadikan kompos organik" },
      { id: "aq-waste-1-c", label: "Dibakar di belakang kios" },
      { id: "aq-waste-1-b", label: "Dicampur dengan botol plastik" },
    ],
  },
  "aq-waste-2": {
    prompt: "Pemasar ingin mengurangi sampah dari sumbernya. Tindakan yang paling sesuai adalah…",
    options: [
      { id: "aq-waste-2-b", label: "Mengurangi penggunaan barang sekali pakai" },
      { id: "aq-waste-2-c", label: "Mengangkut sampah lebih sering" },
      { id: "aq-waste-2-a", label: "Menyediakan tempat sampah tambahan saja" },
    ],
  },
  "aq-waste-3": {
    prompt: "Botol plastik bersih yang sudah tidak dipakai paling baik…",
    options: [
      { id: "aq-waste-3-a", label: "Didaur ulang" },
      { id: "aq-waste-3-c", label: "Dimasukkan ke tong sampah campur" },
      { id: "aq-waste-3-b", label: "Dikubur bersama sampah organik" },
    ],
  },
  "aq-energy-1": {
    prompt: "Sumber energi yang dapat diperbarui dan tidak menghabiskan bahan bakar fosil adalah…",
    options: [
      { id: "aq-energy-1-a", label: "Energi surya" },
      { id: "aq-energy-1-c", label: "Bahan bakar fosil" },
      { id: "aq-energy-1-b", label: "Batu bara" },
    ],
  },
  "aq-energy-2": {
    prompt: "Meski kota memakai energi terbarukan, menghemat energi tetap diperlukan karena…",
    options: [
      { id: "aq-energy-2-b", label: "Ya, karena sumber daya dan biaya tetap terbatas" },
      { id: "aq-energy-2-c", label: "Hanya saat tidak ada matahari" },
      { id: "aq-energy-2-a", label: "Tidak, energi terbarukan tidak pernah terbatas" },
    ],
  },
  "aq-energy-3": {
    prompt: "Bangunan sekolah menghabiskan banyak listrik. Cara paling efektif menguranginya adalah…",
    options: [
      { id: "aq-energy-3-a", label: "Melakukan audit efisiensi dan memperbaiki peralatan" },
      { id: "aq-energy-3-c", label: "Mengalihkan seluruh beban ke satu pembangkit" },
      { id: "aq-energy-3-b", label: "Menambah pemakaian tanpa perubahan" },
    ],
  },
  "aq-sdg-1": {
    prompt: "Kualitas air dan pengolahan limbah paling erat dipetakan ke…",
    options: [
      { id: "aq-sdg-1-a", label: "SDG 6 — Air Bersih dan Sanitasi" },
      { id: "aq-sdg-1-c", label: "SDG 12 — Konsumsi dan Produksi" },
      { id: "aq-sdg-1-b", label: "SDG 7 — Energi Bersih dan Terjangkau" },
    ],
  },
  "aq-sdg-2": {
    prompt: "Energi terbarukan dan efisiensi energi paling erat dipetakan ke…",
    options: [
      { id: "aq-sdg-2-a", label: "SDG 7 — Energi Bersih dan Terjangkau" },
      { id: "aq-sdg-2-c", label: "SDG 5 — Kesetaraan Gender" },
      { id: "aq-sdg-2-b", label: "SDG 6 — Air Bersih dan Sanitasi" },
    ],
  },
};

export const PRE_TEST: AssessmentDefinition = {
  phase: "pre",
  title: "Pre-Test ECOQUEST",
  instructions:
    "Jawab pertanyaan tentang air, sampah, dan energi sebelum bermain. Tidak ada nilai rapor — skor ini hanya membantu ECOQUEST mengetahui pengetahuan awalmu.",
  questions: [...AIR_QUESTIONS, ...WASTE_QUESTIONS, ...ENERGY_QUESTIONS, SDG_1_QUESTION, SDG_2_QUESTION],
};

export const POST_TEST: AssessmentDefinition = {
  phase: "post",
  title: "Post-Test ECOQUEST",
  instructions:
    "Pertanyaan ini mengukur pemahamanmu setelah menyelesaikan petualangan. Konsep yang diukur sama dengan pre-test, dengan susunan yang berbeda.",
  questions: [...PRE_TEST.questions].map((question) => {
    const wording = POST_WORDING[question.id];
    return wording ? { ...question, prompt: wording.prompt, options: wording.options } : question;
  }),
  // Reorder deterministically for variety: never a runtime shuffle.
};

/** Statistical guarantee: unchanged correct answers across pre/post. */
POST_TEST.questions.sort((a, b) => {
  const order = [
    "aq-sdg-1",
    "aq-air-1",
    "aq-waste-1",
    "aq-energy-1",
    "aq-air-2",
    "aq-waste-2",
    "aq-energy-2",
    "aq-air-3",
    "aq-waste-3",
    "aq-energy-3",
    "aq-sdg-2",
  ];
  return order.indexOf(a.id) - order.indexOf(b.id);
});

/** All outcome IDs covered by the assessment blueprint. */
export const ASSESSED_OUTCOMES = ["LO-01", "LO-02", "LO-03", "LO-04", "LO-05", "LO-06"] as const;
