import type { DialogueDefinition } from "@/domain/story-mode/dialogueTypes";

/**
 * Story Mode dialogue content. Text is Bahasa Indonesia, age-appropriate and
 * accurate. Effects are applied by the domain effect executor exactly once.
 *
 * `choice-*` option ids referenced here are also read by the ending evaluator.
 */
export const STORY_DIALOGUES: DialogueDefinition[] = [
  // ---------- Prologue opening cutscene ----------
  {
    id: "dlg-intro",
    startNodeId: "i1",
    repeatable: false,
    nodes: [
      {
        id: "i1",
        speakerId: "player",
        text: "Akhirnya sampai juga. Greenhaven Village. Udara terasa bersih, tetapi ada yang mengganggu dari arah sungai.",
        nextNodeId: "i2",
      },
      {
        id: "i2",
        speakerId: "aruna",
        text: "Kamu pendatang baru, ya? Bagus, kita butuh orang yang mau melihat lebih dekat. Sungai kecil kami berubah keruh belakangan ini.",
        nextNodeId: "i3",
      },
      {
        id: "i3",
        speakerId: "aruna",
        text: "Kalau kamu mau tahu kenapa, ikut aku ke balai desa. Aku jelaskan sambil jalan.",
        nextNodeId: "i4",
      },
      {
        id: "i4",
        speakerId: "player",
        text: "(Mungkin masalah kecil di sini bukan sekadar masalah satu desa. Aku ingin tahu lebih banyak.)",
      },
    ],
  },

  // ---------- Aruna (guide) ----------
  {
    id: "dlg-aruna",
    startNodeId: "a-start",
    repeatable: true,
    nodes: [
      {
        id: "a-start",
        speakerId: "aruna",
        text: "Kamu sudah melihat sendiri sungai kita. Tepiannya berlumpur dan permukaannya berbusa. Warga mulai khawatir.",
        effects: [
          { type: "start-quest", questId: "mq-arrival" },
          { type: "set-flag", flag: "met-aruna" },
        ],
        nextNodeId: "a-task",
      },
      {
        id: "a-task",
        speakerId: "aruna",
        text: "Coba periksa dua hal: endapan lumpur di tepian, dan busa di permukaan air. Catat apa yang kamu temukan, lalu bawa ke Pak Rangga.",
        nextNodeId: "a-hint",
      },
      {
        id: "a-hint",
        speakerId: "aruna",
        text: "Tekan tombol interaksi saat dekat objek. Jurnal akan mencatat setiap penemuanmu.",
      },
    ],
  },

  // ---------- Inspection clues ----------
  {
    id: "dlg-clue-silt",
    startNodeId: "s1",
    repeatable: true,
    nodes: [
      {
        id: "s1",
        speakerId: "player",
        text: "Endapan ini tebal dan berwarna gelap. Baunya bukan lumut alami — ada sisa bahan organik yang membusuk lebih cepat dari biasanya.",
        effects: [{ type: "set-flag", flag: "clue-silt-found" }],
      },
    ],
  },
  {
    id: "dlg-clue-foam",
    startNodeId: "f1",
    repeatable: true,
    nodes: [
      {
        id: "f1",
        speakerId: "player",
        text: "Busa putih menumpuk di bebatuan. Ini sering muncul saat air membawa terlalu banyak deterjen atau limbah rumah tangga.",
        effects: [{ type: "set-flag", flag: "clue-foam-found" }],
      },
    ],
  },

  // ---------- Rangga (main choice) ----------
  {
    id: "dlg-rangga",
    startNodeId: "r-start",
    repeatable: true,
    nodes: [
      {
        id: "r-start",
        speakerId: "rangga",
        text: "Aruna bilang kamu menelusuri sungai. Temuanmu bisa menentukan langkah warga. Kamu sudah punya cukup bukti?",
        nextNodeId: "r-wait",
      },
      {
        id: "r-wait",
        entry: true,
        conditions: [{ type: "flag-is-not-set", flag: "prologue-clues-gathered" }],
        speakerId: "rangga",
        text: "Kumpulkan dulu bukti di tepian sungai, lalu kembali. Aku tidak mau menggerakkan warga tanpa dasar yang jelas.",
      },
      {
        id: "r-ready",
        entry: true,
        conditions: [{ type: "flag-is-set", flag: "prologue-clues-gathered" }],
        speakerId: "rangga",
        text: "Endapan dan busa... ini cocok dengan limbah rumah tangga yang tidak diolah. Sekarang, bagaimana kita merespons?",
        nextNodeId: "r-choice",
      },
      {
        id: "r-choice",
        speakerId: "rangga",
        text: "Pilih arah langkah pertama. Keputusanmu akan membentuk cara Greenhaven bekerja ke depan.",
        choices: [
          {
            id: "c-authority",
            label: "Laporkan ke petugas daerah dan tunggu tindakan resmi.",
            nextNodeId: "r-end-authority",
            effects: [
              { type: "record-choice", choiceId: "choice-greenhaven-plan", optionId: "plan-authority" },
              { type: "set-flag", flag: "plan-authority" },
              { type: "change-relationship", characterId: "rangga", delta: -1 },
            ],
          },
          {
            id: "c-mobilize",
            label: "Ajak warga bergotong royong memperbaiki tepian dan saluran.",
            nextNodeId: "r-end-mobilize",
            effects: [
              { type: "record-choice", choiceId: "choice-greenhaven-plan", optionId: "plan-mobilize" },
              { type: "set-flag", flag: "plan-mobilize" },
              { type: "change-relationship", characterId: "rangga", delta: 1 },
              { type: "change-relationship", characterId: "aruna", delta: 1 },
            ],
          },
          {
            id: "c-evidence",
            label: "Kumpulkan bukti lebih banyak dulu sebelum bertindak.",
            nextNodeId: "r-end-evidence",
            effects: [
              { type: "record-choice", choiceId: "choice-greenhaven-plan", optionId: "plan-evidence" },
              { type: "set-flag", flag: "plan-evidence" },
              { type: "change-relationship", characterId: "nara", delta: 1 },
            ],
          },
        ],
      },
      {
        id: "r-end-authority",
        speakerId: "rangga",
        text: "Baik, kita tempuh jalur resmi. Semoga cepat ditindaklanjuti — dan semoga warga tetap terlibat.",
      },
      {
        id: "r-end-mobilize",
        speakerId: "rangga",
        text: "Itu semangat yang kucari. Mulai besok kita bersihkan tepian bersama. Satu desa, satu langkah.",
      },
      {
        id: "r-end-evidence",
        speakerId: "rangga",
        text: "Hati-hati memang, tetapi bisa jadi lambat. Aku percaya kamu akan kembali dengan bukti yang tak terbantahkan.",
      },
    ],
  },

  // ---------- Tari (flavor) ----------
  {
    id: "dlg-tari",
    startNodeId: "t1",
    repeatable: true,
    nodes: [
      {
        id: "t1",
        speakerId: "tari",
        text: "Air keruh membuat daganganku lebih cepat rusak. Kalau sungai bersih, kedai kecil seperti ini bisa bernapas lega.",
        nextNodeId: "t2",
      },
      {
        id: "t2",
        speakerId: "tari",
        text: "Telepon orang tua mu dulu kalau main ke sini. Bercanda. Tapi memang masalah air ini menyangkut semua orang.",
      },
    ],
  },

  // ---------- Tiko (side quest) ----------
  {
    id: "dlg-tiko",
    startNodeId: "k-start",
    repeatable: true,
    nodes: [
      {
        id: "k-start",
        speakerId: "tiko",
        text: "Kak! Aku lihat kompas tua jatuh di dekat sumur lama desa. Kata orang tua itu kompas penjaga desa.",
        effects: [{ type: "start-quest", questId: "sq-greenhaven-compass" }],
        nextNodeId: "k-hint",
      },
      {
        id: "k-hint",
        speakerId: "tiko",
        text: "Cari di sekitar sumur lama, terus periksa sumurnya juga. Siapa tahu ada cerita di sana.",
      },
    ],
  },

  // ---------- Nara (Whispering Woods) ----------
  {
    id: "dlg-nara",
    startNodeId: "n-start",
    repeatable: true,
    nodes: [
      {
        id: "n-start",
        speakerId: "nara",
        text: "Kamu dari Greenhaven? Bagus, kabar sungai sampai ke sini. Hutan ini punya masalah sendiri: pohon sakit dan jalur hewan terputus.",
        effects: [
          { type: "start-quest", questId: "mq-woods" },
          { type: "set-flag", flag: "met-nara" },
        ],
        nextNodeId: "n-task",
      },
      {
        id: "n-task",
        speakerId: "nara",
        text: "Periksa satu pohon yang sakit, lalu cari koridor hewan yang tersembunyi. Kalau kita tahu jalurnya, kita bisa menyambungkannya kembali.",
      },
    ],
  },
  {
    id: "dlg-woods-sick-tree",
    startNodeId: "w1",
    repeatable: true,
    nodes: [
      {
        id: "w1",
        speakerId: "player",
        text: "Kulit pohon ini mengelupas dan daunnya pucat. Tanah di sekitarnya keras dan terbuka — akarnya kekurangan air dan naungan.",
        effects: [{ type: "set-flag", flag: "woods-tree-inspected" }],
      },
    ],
  },

  // ---------- Dr. Sari (Silverstream) ----------
  {
    id: "dlg-sari",
    startNodeId: "s-start",
    repeatable: true,
    nodes: [
      {
        id: "s-start",
        speakerId: "sari",
        text: "Saya memantau Silverstream bertahun-tahun. Polanya berubah: hulu jernih, hilir keruh. Saya butuh dua sampel untuk memastikan titik pencemarannya.",
        effects: [
          { type: "start-quest", questId: "mq-river" },
          { type: "set-flag", flag: "met-sari" },
        ],
        nextNodeId: "s-await",
      },
      {
        id: "s-await",
        entry: true,
        conditions: [
          { type: "flag-is-set", flag: "river-sample-up" },
          { type: "flag-is-set", flag: "river-sample-down" },
        ],
        speakerId: "sari",
        text: "Kedua sampel sudah kamu ambil. Perbandingannya jelas: ada sumber limbah di antara dua titik itu.",
        nextNodeId: "s-choice",
      },
      {
        id: "s-waiting",
        entry: true,
        speakerId: "sari",
        text: "Ambil satu sampel di hulu dan satu di hilir, lalu kembali. Perbandingan keduanya akan menunjukkan sumber masalah.",
      },
      {
        id: "s-choice",
        speakerId: "sari",
        text: "Bagaimana sebaiknya kita menangani sumbernya?",
        choices: [
          {
            id: "c-monitor",
            label: "Bentuk pemantauan air oleh warga sekolah.",
            nextNodeId: "s-end-monitor",
            effects: [
              { type: "record-choice", choiceId: "choice-river-action", optionId: "river-monitoring" },
              { type: "set-flag", flag: "river-monitoring" },
              { type: "change-relationship", characterId: "sari", delta: 1 },
            ],
          },
          {
            id: "c-filter",
            label: "Dorong pemasangan penyaring limbah di titik sumber.",
            nextNodeId: "s-end-filter",
            effects: [
              { type: "record-choice", choiceId: "choice-river-action", optionId: "river-filter" },
              { type: "set-flag", flag: "river-filter" },
              { type: "change-relationship", characterId: "rangga", delta: 1 },
            ],
          },
        ],
      },
      {
        id: "s-end-monitor",
        speakerId: "sari",
        text: "Pemantauan warga berarti data terus mengalir dan kesadaran tumbuh. Itu investasi jangka panjang.",
      },
      {
        id: "s-end-filter",
        speakerId: "sari",
        text: "Langkah teknis memang cepat terasa. Kita harus pastikan pemeliharaannya berkelanjutan.",
      },
    ],
  },
  {
    id: "dlg-river-sample-up",
    startNodeId: "ru1",
    repeatable: true,
    nodes: [
      {
        id: "ru1",
        speakerId: "player",
        text: "Air di hulu cukup jernih. Ini menjadi pembanding penting untuk melihat perubahan di hilir.",
        effects: [{ type: "set-flag", flag: "river-sample-up" }],
      },
    ],
  },
  {
    id: "dlg-river-sample-down",
    startNodeId: "rd1",
    repeatable: true,
    nodes: [
      {
        id: "rd1",
        speakerId: "player",
        text: "Di hilir air keruh dan berbau. Perbedaan dengan hulu menunjukkan ada sumber limbah di antaranya.",
        effects: [{ type: "set-flag", flag: "river-sample-down" }],
      },
    ],
  },

  // ---------- Bu Suri (Emberfield) ----------
  {
    id: "dlg-suri",
    startNodeId: "u-start",
    repeatable: true,
    nodes: [
      {
        id: "u-start",
        speakerId: "suri",
        text: "Pasar kami menghasilkan banyak sisa organik, tetapi semuanya berakhir di tumpukan. Padahal itu bisa jadi kompos untuk ladang.",
        effects: [
          { type: "start-quest", questId: "mq-emberfield" },
          { type: "set-flag", flag: "met-suri" },
        ],
        nextNodeId: "u-task",
      },
      {
        id: "u-task",
        speakerId: "suri",
        text: "Periksa tempat pemilahan kami, lalu bantu putuskan apakah kita bangun pusat kompos atau memakai cara lain.",
      },
    ],
  },
  {
    id: "dlg-emberfield-sorting",
    startNodeId: "eb1",
    repeatable: true,
    nodes: [
      {
        id: "eb1",
        speakerId: "player",
        text: "Tempat pemilahan ini hanya punya dua wadah: organik dan campuran. Kertas dan logam bercampur dan sulit dipakai ulang.",
        effects: [{ type: "set-flag", flag: "emberfield-sorting-seen" }],
        nextNodeId: "eb2",
      },
      {
        id: "eb2",
        speakerId: "player",
        text: "Dengan wadah tambahan dan jadwal pengangkutan, bahan yang masih berguna bisa kembali ke lingkaran.",
        conditions: [{ type: "flag-is-set", flag: "emberfield-sorting-seen" }],
        choices: [
          {
            id: "c-compost",
            label: "Bangun pusat kompos komunitas dari limbah organik.",
            nextNodeId: "eb-end-compost",
            effects: [
              { type: "record-choice", choiceId: "choice-emberfield-sorting", optionId: "emberfield-compost" },
              { type: "set-flag", flag: "emberfield-compost" },
              { type: "change-relationship", characterId: "suri", delta: 1 },
            ],
          },
          {
            id: "c-incinerate",
            label: "Kirim sampah ke pembakaran untuk memangkas volumenya.",
            nextNodeId: "eb-end-incinerate",
            effects: [
              { type: "record-choice", choiceId: "choice-emberfield-sorting", optionId: "emberfield-incinerate" },
              { type: "set-flag", flag: "emberfield-incinerate" },
              { type: "change-relationship", characterId: "suri", delta: -1 },
            ],
          },
        ],
      },
      {
        id: "eb-end-compost",
        speakerId: "player",
        text: "Kompos menutup lingkaran: sisa pasar menyuburkan ladang yang memasok pasar lagi.",
      },
      {
        id: "eb-end-incinerate",
        speakerId: "player",
        text: "Membakar memang mengurangi volume, tetapi menyisakan abu dan asap. Bahan yang masih berguna ikut hilang.",
      },
    ],
  },

  // ---------- Bayu (Sunpeak) ----------
  {
    id: "dlg-bayu",
    startNodeId: "b-start",
    repeatable: true,
    nodes: [
      {
        id: "b-start",
        speakerId: "bayu",
        text: "Dataran tinggi ini berangin dan cerah — cocok untuk energi bersih. Pertanyaannya bukan 'bisakah', tetapi 'untuk siapa'.",
        effects: [
          { type: "start-quest", questId: "mq-sunpeak" },
          { type: "set-flag", flag: "met-bayu" },
        ],
        nextNodeId: "b-task",
      },
      {
        id: "b-task",
        speakerId: "bayu",
        text: "Lihat lokasi panel yang kusiapkan, lalu bantu putuskan bentuk proyeknya.",
      },
    ],
  },
  {
    id: "dlg-sunpeak-panel-site",
    startNodeId: "sp1",
    repeatable: true,
    nodes: [
      {
        id: "sp1",
        speakerId: "player",
        text: "Lahan ini terbuka dan miring menghadap matahari. Sudah ada tiang penyangga tua, tanda proyek lama pernah dimulai.",
        effects: [{ type: "set-flag", flag: "sunpeak-site-seen" }],
        nextNodeId: "sp2",
      },
      {
        id: "sp2",
        speakerId: "player",
        text: "Bayu menunggu keputusanmu tentang masa depan energi Sunpeak.",
        conditions: [{ type: "flag-is-set", flag: "sunpeak-site-seen" }],
        choices: [
          {
            id: "c-community",
            label: "Bangun panel surya komunitas yang dimiliki bersama warga.",
            nextNodeId: "sp-end-community",
            effects: [
              { type: "record-choice", choiceId: "choice-sunpeak-energy", optionId: "sunpeak-community" },
              { type: "set-flag", flag: "sunpeak-community" },
              { type: "change-relationship", characterId: "bayu", delta: 1 },
            ],
          },
          {
            id: "c-private",
            label: "Serahkan proyek ke perusahaan besar agar cepat selesai.",
            nextNodeId: "sp-end-private",
            effects: [
              { type: "record-choice", choiceId: "choice-sunpeak-energy", optionId: "sunpeak-private" },
              { type: "set-flag", flag: "sunpeak-private" },
              { type: "change-relationship", characterId: "bayu", delta: -1 },
            ],
          },
        ],
      },
      {
        id: "sp-end-community",
        speakerId: "player",
        text: "Energi bersih milik bersama cenderung lebih adil dan lebih terawat karena warga merasa memiliki.",
      },
      {
        id: "sp-end-private",
        speakerId: "player",
        text: "Proyek besar memang cepat, tetapi manfaat dan biayanya perlu diawasi ketat agar tetap adil bagi warga.",
      },
    ],
  },

  // ---------- Penjaga (finale) ----------
  {
    id: "dlg-penjaga",
    startNodeId: "p-start",
    repeatable: true,
    nodes: [
      {
        id: "p-start",
        speakerId: "penjaga",
        text: "Kamu menempuh semua jalur dan kembali ke lembah ini. Warga Verdantia telah belajar, tetapi keputusan terakhir tentang cara bekerja sama ada di tanganmu.",
        effects: [
          { type: "start-quest", questId: "mq-finale" },
          { type: "set-flag", flag: "met-penjaga" },
        ],
        nextNodeId: "p-choice",
      },
      {
        id: "p-choice",
        speakerId: "penjaga",
        text: "Bagaimana Verdantia melanjutkan?",
        conditions: [{ type: "flag-is-not-set", flag: "sanctuary-vision-committed" }],
        choices: [
          {
            id: "c-cooperate",
            label: "Semua komunitas berbagi data dan bergotong royong menjaga wilayah.",
            nextNodeId: "p-end-cooperate",
            effects: [
              { type: "record-choice", choiceId: "choice-sanctuary-vision", optionId: "sanctuary-cooperation" },
              { type: "set-flag", flag: "sanctuary-cooperation" },
              { type: "set-flag", flag: "sanctuary-vision-committed" },
            ],
          },
          {
            id: "c-single",
            label: "Serahkan perbaikan kepada satu pemimpin yang kuat.",
            nextNodeId: "p-end-single",
            effects: [
              { type: "record-choice", choiceId: "choice-sanctuary-vision", optionId: "sanctuary-single-hero" },
              { type: "set-flag", flag: "sanctuary-single-hero" },
              { type: "set-flag", flag: "sanctuary-vision-committed" },
            ],
          },
        ],
      },
      {
        id: "p-end-cooperate",
        speakerId: "penjaga",
        text: "Kerja sama terasa lebih lambat, tetapi bertahan lebih lama. Setiap komunitas menjaga bagiannya dan saling mengingatkan.",
      },
      {
        id: "p-end-single",
        speakerId: "penjaga",
        text: "Kekuatan yang terpusat bergerak cepat, tetapi rapuh ketika satu titik goyah. Warga perlu tetap saling menguatkan.",
      },
    ],
  },
];

export const STORY_DIALOGUE_MAP: ReadonlyMap<string, DialogueDefinition> = new Map(
  STORY_DIALOGUES.map((dialogue) => [dialogue.id, dialogue]),
);

export function getStoryDialogue(id: string): DialogueDefinition | undefined {
  return STORY_DIALOGUE_MAP.get(id);
}
