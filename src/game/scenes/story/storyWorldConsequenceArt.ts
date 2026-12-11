import type Phaser from "phaser";
import { ISO_COLORS, isoDiamond, isoShadow, isoTree, poly } from "@/game/art/iso";

/**
 * Persistent, visible world consequences of a committed choice.
 *
 * One pure painter per persisted `regionStates` value. The scene draws the
 * structure at the region's decision anchor from `regionStates`, so a reload,
 * a region re-entry, or a live choice all resolve to the same art. Nothing here
 * mutates gameplay state and nothing blocks movement (the anchor prop owns the
 * collision, if any).
 */

/** Every variant this painter knows how to draw. Used by tests and audits. */
export const STORY_CONSEQUENCE_STATES: readonly string[] = [
  "official-report",
  "community-mobilized",
  "evidence-team",
  "corridor-restored",
  "citizen-monitoring",
  "river-filter",
  "compost-center",
  "incineration",
  "community-solar",
  "private-solar",
  "cooperation",
  "single-leader",
];

export function hasWorldConsequenceArt(state: string | undefined): boolean {
  return Boolean(state && STORY_CONSEQUENCE_STATES.includes(state));
}

function table(g: Phaser.GameObjects.Graphics, x: number, y: number, color = ISO_COLORS.woodLight): void {
  isoShadow(g, x, y + 1, 18, 6, 0.16);
  isoDiamond(g, x, y - 12, 17, 8, color);
  g.fillStyle(ISO_COLORS.woodDark, 1);
  g.fillRect(x - 12, y - 11, 3, 11);
  g.fillRect(x + 9, y - 7, 3, 7);
}

function banner(g: Phaser.GameObjects.Graphics, x: number, y: number, color: number): void {
  g.fillStyle(ISO_COLORS.woodDark, 1);
  g.fillRect(x - 1, y - 52, 3, 52);
  poly(
    g,
    [
      [x + 2, y - 52],
      [x + 26, y - 47],
      [x + 2, y - 38],
    ],
    color,
  );
}

function paperBoard(g: Phaser.GameObjects.Graphics, x: number, y: number, pin: number): void {
  g.fillStyle(ISO_COLORS.woodDark, 1);
  g.fillRect(x - 15, y - 44, 3, 44);
  g.fillRect(x + 12, y - 44, 3, 44);
  poly(
    g,
    [
      [x - 18, y - 44],
      [x, y - 39],
      [x + 18, y - 44],
      [x + 18, y - 30],
      [x, y - 25],
      [x - 18, y - 30],
    ],
    ISO_COLORS.woodLight,
  );
  g.fillStyle(ISO_COLORS.paper, 1);
  g.fillRect(x - 13, y - 42, 11, 13);
  g.fillRect(x + 2, y - 41, 10, 12);
  g.fillStyle(pin, 1);
  g.fillCircle(x - 8, y - 41, 1.5);
  g.fillCircle(x + 7, y - 40, 1.5);
}

function crates(g: Phaser.GameObjects.Graphics, x: number, y: number, count: number, color: number): void {
  for (let i = 0; i < count; i += 1) {
    isoShadow(g, x + i * 13, y + 1, 7, 3, 0.14);
    g.fillStyle(color, 1);
    g.fillRoundedRect(x - 8 + i * 13, y - 15, 14, 15, 2);
    g.fillStyle(ISO_COLORS.cream, 0.5);
    g.fillRect(x - 8 + i * 13, y - 10, 14, 2);
  }
}

function panelRow(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  count: number,
  fence: number | null,
): void {
  for (let i = 0; i < count; i += 1) {
    const px = x + (i - (count - 1) / 2) * 24;
    g.fillStyle(ISO_COLORS.woodDark, 1);
    g.fillRect(px - 1.5, y - 16, 3, 16);
    poly(
      g,
      [
        [px - 11, y - 16],
        [px + 11, y - 20],
        [px + 11, y - 30],
        [px - 11, y - 26],
      ],
      ISO_COLORS.solar,
    );
    g.lineStyle(1, ISO_COLORS.solarLight, 0.8);
    g.lineBetween(px - 8, y - 20, px + 8, y - 23);
  }
  if (fence !== null) {
    g.fillStyle(fence, 1);
    g.fillRect(x - count * 13, y - 10, count * 26, 3);
    for (let i = 0; i <= count * 2; i += 1) {
      g.fillRect(x - count * 13 + i * 13, y - 14, 2, 14);
    }
  }
}

/**
 * Draws the variant structure. Returns `false` for an unknown state so callers
 * can fall back to the text sign instead of silently drawing nothing.
 */
export function drawWorldConsequence(
  g: Phaser.GameObjects.Graphics,
  state: string,
  x: number,
  y: number,
): boolean {
  switch (state) {
    // --- Greenhaven -------------------------------------------------------
    case "official-report":
      paperBoard(g, x, y, ISO_COLORS.danger);
      banner(g, x + 26, y, 0x4f86b8);
      return true;
    case "community-mobilized":
      banner(g, x - 24, y, ISO_COLORS.ecoGreen);
      table(g, x, y);
      crates(g, x + 24, y, 2, ISO_COLORS.ecoGreen);
      g.fillStyle(ISO_COLORS.ecoLight, 0.9);
      g.fillCircle(x, y - 17, 4);
      return true;
    case "evidence-team":
      table(g, x, y);
      g.fillStyle(ISO_COLORS.paper, 1);
      g.fillRect(x - 10, y - 20, 9, 7);
      g.fillRect(x + 1, y - 19, 8, 6);
      g.fillStyle(ISO_COLORS.waterLight, 1);
      g.fillCircle(x - 6, y - 24, 3);
      g.fillCircle(x + 6, y - 23, 3);
      banner(g, x + 26, y, ISO_COLORS.gold);
      return true;
    // --- Whispering Woods -------------------------------------------------
    case "corridor-restored":
      isoShadow(g, x, y + 1, 26, 6, 0.14);
      g.fillStyle(ISO_COLORS.pathDark, 0.9);
      isoDiamond(g, x, y - 4, 26, 12, ISO_COLORS.pathDark, 0.55);
      isoTree(g, x - 26, y, 0.6, "round");
      isoTree(g, x + 24, y, 0.55, "round");
      g.fillStyle(ISO_COLORS.woodLight, 1);
      g.fillRect(x - 3, y - 26, 6, 26);
      poly(
        g,
        [
          [x + 3, y - 26],
          [x + 18, y - 22],
          [x + 3, y - 16],
        ],
        ISO_COLORS.ecoGreen,
      );
      return true;
    // --- Silverstream River ----------------------------------------------
    case "citizen-monitoring":
      g.fillStyle(ISO_COLORS.woodDark, 1);
      g.fillRect(x - 2, y - 36, 4, 36);
      g.fillStyle(ISO_COLORS.paper, 1);
      g.fillRoundedRect(x - 10, y - 42, 20, 12, 2);
      g.fillStyle(0x4f8fb0, 1);
      for (let i = 0; i < 3; i += 1) g.fillRect(x - 7, y - 39 + i * 3, 14, 1.2);
      g.fillStyle(ISO_COLORS.waterLight, 0.9);
      g.fillCircle(x, y - 45, 3);
      return true;
    case "river-filter":
      isoShadow(g, x, y + 2, 19, 6, 0.18);
      g.fillStyle(ISO_COLORS.waterTankDark, 1);
      g.fillRoundedRect(x - 16, y - 34, 13, 34, 4);
      g.fillRoundedRect(x + 3, y - 34, 13, 34, 4);
      g.fillStyle(ISO_COLORS.waterTank, 1);
      g.fillRoundedRect(x - 14, y - 32, 9, 30, 3);
      g.fillRoundedRect(x + 5, y - 32, 9, 30, 3);
      g.fillStyle(ISO_COLORS.waterLight, 1);
      g.fillRect(x - 2, y - 20, 6, 3);
      g.fillCircle(x, y - 8, 3);
      return true;
    // --- Emberfield Town --------------------------------------------------
    case "compost-center":
      crates(g, x - 14, y, 3, 0x8a6a3a);
      g.fillStyle(0x5e8d42, 1);
      g.fillEllipse(x + 22, y - 8, 22, 12);
      g.fillStyle(ISO_COLORS.leafMid, 1);
      g.fillEllipse(x + 20, y - 12, 17, 9);
      g.fillStyle(ISO_COLORS.ecoLight, 0.9);
      g.fillCircle(x - 14, y - 18, 3);
      g.fillCircle(x + 2, y - 17, 3);
      return true;
    case "incineration":
      isoShadow(g, x, y + 2, 18, 6, 0.2);
      g.fillStyle(0x6a6a72, 1);
      g.fillRect(x - 12, y - 40, 24, 40);
      g.fillStyle(0x8a8a92, 1);
      g.fillRect(x - 9, y - 37, 8, 34);
      g.fillStyle(ISO_COLORS.danger, 0.9);
      g.fillEllipse(x, y - 40, 12, 6);
      g.fillStyle(0x4a4a52, 0.6);
      g.fillEllipse(x + 14, y - 48, 22, 9);
      g.fillEllipse(x + 24, y - 58, 16, 7);
      return true;
    // --- Sunpeak Highlands ------------------------------------------------
    case "community-solar":
      panelRow(g, x, y, 3, null);
      isoShadow(g, x - 30, y + 1, 9, 4, 0.14);
      g.fillStyle(ISO_COLORS.woodLight, 1);
      g.fillRect(x - 40, y - 8, 20, 3);
      g.fillRect(x - 39, y - 8, 2, 8);
      g.fillRect(x - 23, y - 8, 2, 8);
      return true;
    case "private-solar":
      panelRow(g, x, y, 5, 0x6a6a72);
      banner(g, x + 44, y, ISO_COLORS.solar);
      return true;
    // --- Forgotten Sanctuary ---------------------------------------------
    case "cooperation":
      isoShadow(g, x, y + 1, 24, 8, 0.18);
      g.lineStyle(3, ISO_COLORS.gold, 0.9);
      g.strokeCircle(x, y - 22, 20);
      for (let i = 0; i < 6; i += 1) {
        const angle = (Math.PI * 2 * i) / 6;
        g.fillStyle(0xbfe0ff, 1);
        g.fillCircle(x + Math.cos(angle) * 20, y - 22 + Math.sin(angle) * 20, 3);
      }
      g.fillStyle(ISO_COLORS.rock, 1);
      g.fillRect(x - 3, y - 22, 6, 22);
      return true;
    case "single-leader":
      isoShadow(g, x, y + 2, 13, 5, 0.22);
      g.fillStyle(ISO_COLORS.rockDark, 1);
      g.fillRoundedRect(x - 9, y - 40, 18, 40, 4);
      g.fillStyle(ISO_COLORS.rock, 1);
      g.fillRoundedRect(x - 6, y - 37, 10, 34, 3);
      g.fillStyle(ISO_COLORS.gold, 0.9);
      g.fillCircle(x - 1, y - 30, 3);
      banner(g, x + 22, y, ISO_COLORS.danger);
      return true;
    default:
      return false;
  }
}
