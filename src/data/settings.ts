/**
 * Settings vocabulary, option catalogs and defaults for ECOQUEST.
 *
 * This module is intentionally free of React, Zustand and DOM access so the
 * schema can be unit-tested and reused by the storage adapter, the settings
 * store and the settings UI without creating import cycles.
 */

export const FONT_FAMILY_IDS = ["nunito", "poppins", "atkinson"] as const;
export type FontFamilyId = (typeof FONT_FAMILY_IDS)[number];

export const DISPLAY_FONT_IDS = ["baloo", "nunito", "poppins", "atkinson"] as const;
export type DisplayFontId = (typeof DISPLAY_FONT_IDS)[number];

export const FONT_SCALE_IDS = ["sm", "base", "lg", "xl"] as const;
export type FontScaleId = (typeof FONT_SCALE_IDS)[number];

export const LINE_HEIGHT_IDS = ["tight", "normal", "relaxed"] as const;
export type LineHeightId = (typeof LINE_HEIGHT_IDS)[number];

export const LETTER_SPACING_IDS = ["normal", "wide"] as const;
export type LetterSpacingId = (typeof LETTER_SPACING_IDS)[number];

export const INTERFACE_SCALE_IDS = ["normal", "large"] as const;
export type InterfaceScaleId = (typeof INTERFACE_SCALE_IDS)[number];

export const LANGUAGE_IDS = ["id", "en"] as const;
export type LanguageId = (typeof LANGUAGE_IDS)[number];

export const TOUCH_CONTROL_MODES = ["auto", "always", "never"] as const;
export type TouchControlMode = (typeof TOUCH_CONTROL_MODES)[number];

export interface SettingsState {
  /** General */
  language: LanguageId;
  confirmBeforeExit: boolean;

  /** Appearance */
  interfaceScale: InterfaceScaleId;
  reduceEffects: boolean;

  /** Typography */
  bodyFont: FontFamilyId;
  displayFont: DisplayFontId;
  fontScale: FontScaleId;
  lineHeight: LineHeightId;
  letterSpacing: LetterSpacingId;

  /** Audio */
  musicEnabled: boolean;
  sfxEnabled: boolean;
  /** 0–100, applied directly to the live audio graph. */
  musicVolume: number;
  sfxVolume: number;

  /** Accessibility */
  reducedMotion: boolean;
  highContrast: boolean;
  largerControls: boolean;
  keyboardHints: boolean;

  /** Gameplay */
  showTutorialHints: boolean;
  showInteractionPrompts: boolean;
  cameraFollow: boolean;
  touchControls: TouchControlMode;
  /** Auto-show the guided first-time tutorial to a brand-new player. */
  autoTutorial: boolean;
  /** Enable tap-to-move navigation in the mission world (touch-friendly). */
  tapToMove: boolean;
}

export interface FontOption<T extends string> {
  id: T;
  label: string;
  /** CSS font-family stack written to the theme variable. */
  stack: string;
  note: string;
}

/** Web-safe, openly licensed families actually loaded by `index.html`. */
export const BODY_FONTS: ReadonlyArray<FontOption<FontFamilyId>> = [
  {
    id: "nunito",
    label: "Nunito",
    stack: '"Nunito", ui-sans-serif, system-ui, sans-serif',
    note: "Default. Ramah dan mudah dibaca untuk teks panjang.",
  },
  {
    id: "poppins",
    label: "Poppins",
    stack: '"Poppins", ui-sans-serif, system-ui, sans-serif',
    note: "Geometris dan modern; sedikit lebih lebar.",
  },
  {
    id: "atkinson",
    label: "Atkinson Hyperlegible",
    stack: '"Atkinson Hyperlegible", ui-sans-serif, system-ui, sans-serif',
    note: "Dirancang untuk keterbacaan tinggi dan low vision.",
  },
];

export const DISPLAY_FONTS: ReadonlyArray<FontOption<DisplayFontId>> = [
  {
    id: "baloo",
    label: "Baloo 2",
    stack: '"Baloo 2", ui-rounded, "Nunito", sans-serif',
    note: "Default. Membawa karakter playful pada judul.",
  },
  {
    id: "nunito",
    label: "Nunito",
    stack: '"Nunito", ui-sans-serif, system-ui, sans-serif',
    note: "Menyatukan judul dan isi dengan satu keluarga font.",
  },
  {
    id: "poppins",
    label: "Poppins",
    stack: '"Poppins", ui-sans-serif, system-ui, sans-serif',
    note: "Judul tegas dan kontras.",
  },
  {
    id: "atkinson",
    label: "Atkinson Hyperlegible",
    stack: '"Atkinson Hyperlegible", ui-sans-serif, system-ui, sans-serif',
    note: "Judul dengan bentuk huruf paling jelas.",
  },
];

export const FONT_SCALES: ReadonlyArray<{ id: FontScaleId; label: string; multiplier: number }> = [
  { id: "sm", label: "Kecil", multiplier: 0.9 },
  { id: "base", label: "Normal", multiplier: 1 },
  { id: "lg", label: "Besar", multiplier: 1.1 },
  { id: "xl", label: "Sangat besar", multiplier: 1.25 },
];

export const LINE_HEIGHTS: ReadonlyArray<{ id: LineHeightId; label: string; value: number }> = [
  { id: "tight", label: "Rapat", value: 1.45 },
  { id: "normal", label: "Normal", value: 1.65 },
  { id: "relaxed", label: "Lega", value: 1.9 },
];

export const LETTER_SPACINGS: ReadonlyArray<{ id: LetterSpacingId; label: string; value: string }> = [
  { id: "normal", label: "Normal", value: "normal" },
  { id: "wide", label: "Lebar", value: "0.02em" },
];

export const INTERFACE_SCALES: ReadonlyArray<{ id: InterfaceScaleId; label: string; multiplier: number }> = [
  { id: "normal", label: "Normal", multiplier: 1 },
  { id: "large", label: "Besar", multiplier: 1.15 },
];

export const TOUCH_CONTROL_OPTIONS: ReadonlyArray<{
  id: TouchControlMode;
  label: string;
  note: string;
}> = [
  { id: "auto", label: "Otomatis", note: "Tampil pada perangkat sentuh saja." },
  { id: "always", label: "Selalu tampil", note: "Berguna untuk menguji kontrol sentuh di desktop." },
  { id: "never", label: "Sembunyikan", note: "Hanya keyboard dan klik yang aktif." },
];

export const LANGUAGES: ReadonlyArray<{ id: LanguageId; label: string; available: boolean }> = [
  { id: "id", label: "Bahasa Indonesia", available: true },
  { id: "en", label: "English", available: true },
];

export const DEFAULT_SETTINGS: SettingsState = {
  language: "id",
  confirmBeforeExit: true,

  interfaceScale: "normal",
  reduceEffects: false,

  bodyFont: "nunito",
  displayFont: "baloo",
  fontScale: "base",
  lineHeight: "normal",
  letterSpacing: "normal",

  musicEnabled: true,
  sfxEnabled: true,
  musicVolume: 45,
  sfxVolume: 70,

  reducedMotion: false,
  highContrast: false,
  largerControls: false,
  keyboardHints: true,

  showTutorialHints: true,
  showInteractionPrompts: true,
  cameraFollow: true,
  touchControls: "auto",
  autoTutorial: true,
  tapToMove: true,
};

export function bodyFontStack(id: FontFamilyId): string {
  return (BODY_FONTS.find((font) => font.id === id) ?? BODY_FONTS[0]).stack;
}

export function displayFontStack(id: DisplayFontId): string {
  return (DISPLAY_FONTS.find((font) => font.id === id) ?? DISPLAY_FONTS[0]).stack;
}

export function fontScaleMultiplier(id: FontScaleId): number {
  return (FONT_SCALES.find((scale) => scale.id === id) ?? FONT_SCALES[1]).multiplier;
}

export function interfaceScaleMultiplier(id: InterfaceScaleId): number {
  return (INTERFACE_SCALES.find((scale) => scale.id === id) ?? INTERFACE_SCALES[0]).multiplier;
}

export function lineHeightValue(id: LineHeightId): number {
  return (LINE_HEIGHTS.find((item) => item.id === id) ?? LINE_HEIGHTS[1]).value;
}

export function letterSpacingValue(id: LetterSpacingId): string {
  return (LETTER_SPACINGS.find((item) => item.id === id) ?? LETTER_SPACINGS[0]).value;
}
