/**
 * Deterministic character look derivation (Phaser-free).
 *
 * Pure function shared by the Phaser world renderer and the React portrait
 * component so a character looks identical everywhere. Kept free of Phaser
 * imports so jsdom-based React tests never pull in Phaser/Canvas.
 */

export interface StoryCharacterLook {
  skin: number;
  skinShade: number;
  hair: number;
  shirt: number;
  shirtShade: number;
  pants: number;
  accent: number;
  hairStyle: "short" | "long" | "bun" | "cap" | "bald" | "hat";
}

function hexToNumber(hex: string, fallback: number): number {
  const normalized = hex.replace("#", "");
  const parsed = Number.parseInt(normalized, 16);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function shade(color: number, amount: number): number {
  const r = (color >> 16) & 0xff;
  const g = (color >> 8) & 0xff;
  const b = color & 0xff;
  const t = amount < 0 ? 0 : 255;
  const p = Math.abs(amount);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (clamp(r + (t - r) * p) << 16) | (clamp(g + (t - g) * p) << 8) | clamp(b + (t - b) * p);
}

/**
 * Deterministic character look derived from a stable character id + accent.
 * The same character always renders identically across sessions.
 */
export function lookForCharacter(id: string, accentHex: string): StoryCharacterLook {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;

  const skinTones = [0xf0c39a, 0xe0a878, 0xc98b5a, 0xa9714a, 0xf4d3b0, 0x8a5a3c];
  const hairTones = [0x2b2118, 0x3d2b1f, 0x5a3a22, 0x1c1c1c, 0x6b4a2f, 0x8a8378];
  const hairStyles: StoryCharacterLook["hairStyle"][] = ["short", "long", "bun", "cap", "hat", "short", "bun"];

  const accent = hexToNumber(accentHex, 0x3f7a52);
  // Campaign authority (`src/game/art/iso.ts` ISO_COLORS): the player keeps the
  // exact light skin, blue shirt and dark trousers used by Mission Mode. Values
  // are duplicated here as literals on purpose so this module stays Phaser-free
  // (portraits and tests must not pull in Phaser).
  const authoredPlayer = id === "player";
  const skin = authoredPlayer ? 0xf3c9a3 : skinTones[hash % skinTones.length];
  const shirt = authoredPlayer ? 0x2f7ad0 : accent;
  const pants = authoredPlayer ? 0x2f4a63 : shade(accent, -0.5);
  // Unsigned shifts: a signed `>>` turns ids with bit 31 set (e.g. "penjaga")
  // into a negative index and yields `undefined`, which crashed portrait render.
  const hair = authoredPlayer ? 0x3a2a22 : hairTones[(hash >>> 3) % hairTones.length];

  return {
    skin,
    skinShade: shade(skin, -0.22),
    hair,
    shirt,
    shirtShade: shade(shirt, -0.24),
    pants,
    accent,
    hairStyle: authoredPlayer ? "short" : hairStyles[(hash >>> 6) % hairStyles.length],
  };
}
