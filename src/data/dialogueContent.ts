/**
 * Dialog NPC per hotspot stabil.
 *
 * Dipilih berdasarkan `objectId` (bukan label teks), sehingga NPC misi 02 dan 03
 * menampilkan dialog kontekstualnya sendiri, bukan dialog Bu Sari.
 */
export interface DialogueContent {
  speaker: string;
  title: string;
  body: string;
  action: string;
  /** Npc id yang dipakai untuk mencocokkan reaksi keputusan. */
  npcId: string;
}

const DIALOGUES: Record<string, DialogueContent> = {
  "npc-bu-sari": {
    speaker: "BU SARI",
    title: "Sungai adalah bagian dari hidup warga",
    body: "Saat hujan deras, sampah dari selokan mudah terbawa ke sungai. Kami butuh cara yang bisa dilakukan bersama, bukan hanya bersih-bersih sesaat.",
    action: "Cari saluran air dan bukti sampah untuk memahami sumber masalah.",
    npcId: "bu-sari",
  },
  "community-cleanup": {
    speaker: "WARGA SUNGAI",
    title: "Aksi bersama dimulai dari informasi",
    body: "Kami ingin memilah sampah dan menjaga saluran, tetapi perlu tahu titik mana yang paling bermasalah.",
    action: "Catat temuanmu, lalu kembali ketika siap membandingkan solusi.",
    npcId: "warga-sungai",
  },
  "market-vendor": {
    speaker: "PAK BUDI",
    title: "Pedagang ikut menanggung sampah pasar",
    body: "Setiap hari sisa sayur dan wadah plastik menumpuk di belakang kios. Kalau tidak dipilah, semuanya berakhir di tempat pembuangan yang sama.",
    action: "Amati tempat pemilahan dan sampah organik, lalu pilih solusi yang membantu pedagang.",
    npcId: "pak-tani",
  },
  "energy-household": {
    speaker: "BU RATNA",
    title: "Hemat energi dimulai dari rumah",
    body: "Lampu dan alat elektronik sering menyala meski tidak dipakai. Kami ingin listrik yang lebih bersih, tetapi juga perlu kebiasaan yang lebih hemat.",
    action: "Periksa jaringan dan panel energi, lalu rencanakan transisi yang seimbang.",
    npcId: "petugas-energi",
  },
  "education-teacher": {
    speaker: "BU GURU",
    title: "Sekolah jadi pusat belajar lingkungan",
    body: "Murid-murid ingin tahu apakah sungai kita semakin bersih. Kami mulai mencatat kondisi air dan berbagi hasilnya dengan keluarga.",
    action: "Amati kelas hijau dan laboratorium air, lalu bantu kami menjalankan program sekolah.",
    npcId: "bu-guru",
  },
  "green-ranger": {
    speaker: "PERAWAT TAMAN",
    title: "Taman adalah rumah bersama",
    body: "Kalau kita menanam beragam tanaman lokal dan merawatnya bersama, burung serta serangga akan kembali. Taman juga lebih sejuk untuk warga.",
    action: "Amati tajuk pohon dan pembibitan, lalu bantu memilih program ruang hijau.",
    npcId: "perawat-taman",
  },
  "waste-worker": {
    speaker: "PEKERJA DAUR ULANG",
    title: "Material bekas masih punya nilai",
    body: "Pekerja di fasilitas ini memilah material supaya bisa dipakai lagi. Kami ingin lebih banyak warga memilah dari rumah agar kerja lebih aman dan hasilnya lebih baik.",
    action: "Telusuri rantai produksi dan lini daur ulang, lalu pilih strategi sirkular untuk kota.",
    npcId: "pekerja-daur-ulang",
  },
};

/** Dialog berdasarkan objectId stabil; null bila hotspot bukan NPC berdialog. */
export function getDialogue(objectId: string | null | undefined): DialogueContent | null {
  if (!objectId) return null;
  return DIALOGUES[objectId] ?? null;
}