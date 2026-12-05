import type { LanguageId } from "@/data/settings";

/** Small UI vocabulary shared by settings and shell components. */
const COPY = {
  id: {
    settings: "Pengaturan",
    settingsDescription: "Sesuaikan kenyamanan, tampilan, dan audio. Perubahan langsung berlaku.",
    close: "Tutup",
    language: "Bahasa",
    languageDescription: "Bahasa antarmuka.",
    appLanguage: "Bahasa aplikasi",
    available: "Tersedia",
    confirmation: "Konfirmasi",
    confirmationDescription: "Lindungi progres eksplorasi dari keluar yang tidak disengaja.",
    confirmExit: "Konfirmasi sebelum keluar dari misi aktif",
    confirmExitDescription: "Menampilkan dialog konfirmasi saat keluar atau memulai ulang misi.",
    resetSettings: "Reset pengaturan",
    resetSettingsTitle: "Reset semua pengaturan?",
    resetSettingsBody: "Bahasa, tampilan, tipografi, audio, aksesibilitas, dan gameplay akan kembali ke nilai default.",
    resetSettingsWarning: "Progres misi, penemuan, dan jurnal tetap tersimpan.",
    resetSettingsConfirm: "Ya, reset pengaturan",
    dangerousZone: "Zona berbahaya",
    dangerousDescription: "Mulai ulang permainan dari titik nol. Semua data lokal di perangkat ini akan dihapus.",
    eraseAll: "Hapus semua data lokal",
    eraseAllDescription: "Menghapus progres misi, keputusan, skor, jurnal penemuan, dan pengaturan.",
    eraseAllTitle: "Hapus semua data lokal?",
    eraseAllBody: "Progres misi, keputusan kota, skor mini-game, jurnal penemuan, dan pengaturan akan dihapus dari perangkat ini. Permainan akan dimulai kembali dari awal.",
    eraseAllWarning: "Tindakan ini tidak dapat dibatalkan.",
    eraseAllConfirm: "Ya, hapus semua data",
    saved: "Tersimpan otomatis di perangkat ini.",
    storageUnavailable: "Penyimpanan browser tidak tersedia; preferensi hanya berlaku pada sesi ini.",
    tabs: {
      general: { label: "Umum", hint: "Bahasa dan konfirmasi" },
      appearance: { label: "Tampilan", hint: "Skala antarmuka" },
      typography: { label: "Tipografi", hint: "Font dan ukuran teks" },
      audio: { label: "Audio", hint: "Musik dan efek suara" },
      accessibility: { label: "Aksesibilitas", hint: "Gerak, kontras, kontrol" },
      gameplay: { label: "Gameplay", hint: "Petunjuk dan kamera" },
      about: { label: "Tentang", hint: "Versi dan lisensi" },
    },
    tabsLabel: "Kategori pengaturan",
  },
  en: {
    settings: "Settings",
    settingsDescription: "Customize comfort, appearance, and audio. Changes apply immediately.",
    close: "Close",
    language: "Language",
    languageDescription: "Interface language.",
    appLanguage: "App language",
    available: "Available",
    confirmation: "Confirmation",
    confirmationDescription: "Protect exploration progress from accidental exits.",
    confirmExit: "Confirm before leaving an active mission",
    confirmExitDescription: "Show a confirmation dialog when leaving or restarting a mission.",
    resetSettings: "Reset settings",
    resetSettingsTitle: "Reset all settings?",
    resetSettingsBody: "Language, appearance, typography, audio, accessibility, and gameplay will return to defaults.",
    resetSettingsWarning: "Mission progress, discoveries, and journal entries remain saved.",
    resetSettingsConfirm: "Yes, reset settings",
    dangerousZone: "Danger zone",
    dangerousDescription: "Restart the game from scratch. All local data on this device will be deleted.",
    eraseAll: "Delete all local data",
    eraseAllDescription: "Deletes mission progress, decisions, scores, discoveries, and settings.",
    eraseAllTitle: "Delete all local data?",
    eraseAllBody: "Mission progress, city decisions, mini-game scores, discoveries, and settings will be deleted from this device. The game will start from the beginning.",
    eraseAllWarning: "This action cannot be undone.",
    eraseAllConfirm: "Yes, delete all data",
    saved: "Automatically saved on this device.",
    storageUnavailable: "Browser storage is unavailable; preferences only apply for this session.",
    tabs: {
      general: { label: "General", hint: "Language and confirmation" },
      appearance: { label: "Appearance", hint: "Interface scale" },
      typography: { label: "Typography", hint: "Font and text size" },
      audio: { label: "Audio", hint: "Music and sound effects" },
      accessibility: { label: "Accessibility", hint: "Motion, contrast, controls" },
      gameplay: { label: "Gameplay", hint: "Hints and camera" },
      about: { label: "About", hint: "Version and license" },
    },
    tabsLabel: "Settings categories",
  },
} as const;

export type Translation = TranslationEntry<(typeof COPY)["id"]>;
export type TranslationSection = keyof Translation["tabs"];
export type TranslationKey = {
  [K in keyof Translation]: Translation[K] extends string ? K : never;
}[keyof Translation];

type TranslationEntry<T> = {
  [K in keyof T]: T[K] extends string ? string : TranslationEntry<T[K]>;
};

export function getTranslation(language: LanguageId): Translation {
  return COPY[language];
}

export function translate(language: LanguageId, key: TranslationKey): string {
  return COPY[language][key] as string;
}

/** Label and hint for one settings tab, localized. */
export function translateTab(
  language: LanguageId,
  tab: TranslationSection,
): { label: string; hint: string } {
  return COPY[language].tabs[tab];
}
