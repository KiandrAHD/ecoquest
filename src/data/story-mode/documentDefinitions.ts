import { getStoryCollectible } from "./collectibleDefinitions";

/**
 * Long-form documents the player can actually read before saving them to the
 * journal. Content is data, not UI copy: the viewer renders whatever is here.
 */
export interface StoryDocumentDefinition {
  itemId: string;
  title: string;
  dateLabel: string;
  context: string;
  body: string[];
}

export const STORY_DOCUMENTS: readonly StoryDocumentDefinition[] = [
  {
    itemId: "doc-greenhaven-notice",
    title: "Pengumuman Desa Lama",
    dateLabel: "Arsip Desa — tanpa tahun",
    context: "Ditempel di papan kayu dekat kebun warga Greenhaven.",
    body: [
      "Diberitahukan kepada seluruh warga: kerja bakti membersihkan sungai dilaksanakan setiap awal musim kering.",
      "Setiap keluarga mengirim satu orang. Peralatan disediakan di balai desa. Sungai adalah sumber air minum, kebun, dan ikan kami.",
      "Yang tidak hadir tanpa alasan akan mendapat teguran dari tetua kampung.",
    ],
  },
  {
    itemId: "document-woods-logbook",
    title: "Buku Catatan Hutan",
    dateLabel: "Catatan lapangan — 12 tahun lalu",
    context: "Buku lusuh di pos peneliti Whispering Woods.",
    body: [
      "Hari ke-40: koridor hewan di sisi timur masih terbuka. Kijang terlihat menyeberang menuju sumber air.",
      "Hari ke-71: pembukaan lahan baru memutus jalur. Burung kanopi tidak lagi terdengar di petak utara.",
      "Kesimpulan sementara: memulihkan koridor lebih murah daripada menanam ulang seluruh petak.",
    ],
  },
  {
    itemId: "document-sunpeak-plan",
    title: "Rencana Energi Warga",
    dateLabel: "Rancangan — belum disetujui",
    context: "Lembaran teknis di lokasi panel surya Sunpeak.",
    body: [
      "Usulan: empat panel komunitas dipasang di punggungan berangin, dengan baterai bersama di balai desa.",
      "Biaya awal ditanggung patungan warga; hasil listrik dipakai untuk penerangan jalan dan pompa air.",
      "Catatan: usulan perusahaan menawarkan biaya lebih murah, tetapi listriknya dijual kembali ke warga.",
    ],
  },
];

const BY_ITEM = new Map(STORY_DOCUMENTS.map((document) => [document.itemId, document]));

export function getStoryDocument(itemId: string): StoryDocumentDefinition | undefined {
  const document = BY_ITEM.get(itemId);
  if (!document) return undefined;
  return getStoryCollectible(itemId) ? document : undefined;
}

/** Documents use the collectible category; the viewer only opens for these. */
export function isStoryDocument(itemId: string | undefined): boolean {
  return Boolean(itemId && getStoryDocument(itemId));
}
