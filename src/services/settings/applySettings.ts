import {
  bodyFontStack,
  displayFontStack,
  fontScaleMultiplier,
  interfaceScaleMultiplier,
  letterSpacingValue,
  lineHeightValue,
  type SettingsState,
} from "@/data/settings";

/**
 * Translates preferences into CSS custom properties and root classes.
 *
 * Pure with respect to the passed document, so it can be unit-tested in jsdom
 * without rendering React. The root font-size is driven by both the typography
 * font scale and the appearance interface scale, which is what makes the
 * "langsung terlihat" requirement real: every rem-based Tailwind size and space
 * scales with it.
 */

const BASE_FONT_SIZE_PX = 16;

const BOOLEAN_CLASSES: ReadonlyArray<{ key: keyof SettingsState; className: string }> = [
  { key: "reducedMotion", className: "eco-reduced-motion" },
  { key: "highContrast", className: "eco-contrast" },
  { key: "reduceEffects", className: "eco-reduce-effects" },
  { key: "largerControls", className: "eco-large-controls" },
];

const LINE_HEIGHT_CLASSES = ["eco-leading-tight", "eco-leading-normal", "eco-leading-relaxed"];
const SPACING_CLASSES = ["eco-spacing-normal", "eco-spacing-wide"];

/** Font size multiplier actually written to the document. */
export function effectiveFontScale(settings: Pick<SettingsState, "fontScale" | "interfaceScale">): number {
  return fontScaleMultiplier(settings.fontScale) * interfaceScaleMultiplier(settings.interfaceScale);
}

/** CSS custom properties derived from preferences. */
export function computeThemeVars(settings: SettingsState): Record<string, string> {
  const scale = effectiveFontScale(settings);
  return {
    "--font-body": bodyFontStack(settings.bodyFont),
    "--font-display": displayFontStack(settings.displayFont),
    "--user-font-scale": String(scale),
    "--eco-root-font-size": `${(BASE_FONT_SIZE_PX * scale).toFixed(2)}px`,
    "--eco-line-height": String(lineHeightValue(settings.lineHeight)),
    "--eco-letter-spacing": letterSpacingValue(settings.letterSpacing),
  };
}

/** Applies the current preferences to a document root. */
export function applySettingsToDocument(settings: SettingsState, doc: Document): void {
  const root = doc.documentElement;
  for (const [name, value] of Object.entries(computeThemeVars(settings))) {
    root.style.setProperty(name, value);
  }

  for (const { key, className } of BOOLEAN_CLASSES) {
    root.classList.toggle(className, Boolean(settings[key]));
  }

  for (const className of LINE_HEIGHT_CLASSES) root.classList.remove(className);
  root.classList.add(`eco-leading-${settings.lineHeight}`);

  for (const className of SPACING_CLASSES) root.classList.remove(className);
  root.classList.add(`eco-spacing-${settings.letterSpacing === "wide" ? "wide" : "normal"}`);
}

/** Reads the operating system motion preference. */
export function systemPrefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}
