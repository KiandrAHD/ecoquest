import type Phaser from "phaser";
import { ISO_COLORS, isoDiamond, isoShadow, isoTree, poly } from "@/game/art/iso";

/**
 * Persistent, visible world consequences of a committed choice.
 *
 * Every committed state paints a broad, distinctive area intervention around
 * its existing region anchor. `regionStates` remains sole source of truth;
 * these props are presentation-only and never alter collision or save data.
 */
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
  poly(g, [[x + 2, y - 52], [x + 26, y - 47], [x + 2, y - 38]], color);
}

function paperBoard(g: Phaser.GameObjects.Graphics, x: number, y: number, pin: number): void {
  g.fillStyle(ISO_COLORS.woodDark, 1);
  g.fillRect(x - 15, y - 44, 3, 44);
  g.fillRect(x + 12, y - 44, 3, 44);
  poly(g, [[x - 18, y - 44], [x, y - 39], [x + 18, y - 44], [x + 18, y - 30], [x, y - 25], [x - 18, y - 30]], ISO_COLORS.woodLight);
  g.fillStyle(ISO_COLORS.paper, 1);
  g.fillRect(x - 13, y - 42, 11, 13);
  g.fillRect(x + 2, y - 41, 10, 12);
  g.fillStyle(pin, 1);
  g.fillCircle(x - 8, y - 41, 1.5);
  g.fillCircle(x + 7, y - 40, 1.5);
}

function crate(g: Phaser.GameObjects.Graphics, x: number, y: number, color: number): void {
  isoShadow(g, x, y + 1, 8, 3, 0.14);
  g.fillStyle(color, 1);
  g.fillRoundedRect(x - 8, y - 16, 16, 16, 2);
  g.lineStyle(1, ISO_COLORS.woodDark, 0.8);
  g.strokeRect(x - 7, y - 15, 14, 14);
  g.lineBetween(x - 6, y - 14, x + 6, y - 2);
  g.lineBetween(x + 6, y - 14, x - 6, y - 2);
}

function shrub(g: Phaser.GameObjects.Graphics, x: number, y: number, scale = 1, color: number = ISO_COLORS.leafMid): void {
  isoShadow(g, x, y + 1, 13 * scale, 4 * scale, 0.14);
  g.fillStyle(ISO_COLORS.leafDark, 1);
  g.fillEllipse(x, y - 7 * scale, 24 * scale, 15 * scale);
  g.fillStyle(color, 1);
  g.fillEllipse(x - 4 * scale, y - 11 * scale, 15 * scale, 11 * scale);
  g.fillEllipse(x + 5 * scale, y - 9 * scale, 14 * scale, 12 * scale);
}

function solarPanel(g: Phaser.GameObjects.Graphics, x: number, y: number, scale = 1): void {
  g.fillStyle(ISO_COLORS.woodDark, 1);
  g.fillRect(x - 2 * scale, y - 15 * scale, 4 * scale, 15 * scale);
  poly(g, [[x - 13 * scale, y - 23 * scale], [x + 13 * scale, y - 28 * scale], [x + 13 * scale, y - 15 * scale], [x - 13 * scale, y - 10 * scale]], ISO_COLORS.solar);
  g.lineStyle(1, ISO_COLORS.solarLight, 0.8);
  g.lineBetween(x - 7 * scale, y - 19 * scale, x + 7 * scale, y - 22 * scale);
}

function broadCanopy(g: Phaser.GameObjects.Graphics, x: number, y: number, offset: number): void {
  for (let i = -2; i <= 2; i += 1) {
    const tx = x + i * 42;
    const ty = y + ((i + offset) % 2) * 13;
    isoTree(g, tx, ty, i === 0 ? 0.82 : 0.65, "round");
  }
  for (let i = -1; i <= 1; i += 1) shrub(g, x + i * 58, y + 20, 0.78, 0x6caa54);
}

function pathRibbon(g: Phaser.GameObjects.Graphics, x: number, y: number, width: number, color: number): void {
  isoShadow(g, x, y + 3, width + 8, 10, 0.15);
  isoDiamond(g, x, y - 2, width, 16, color, 0.94);
  g.lineStyle(2, ISO_COLORS.cream, 0.7);
  g.lineBetween(x - width * 0.42, y - 2, x + width * 0.42, y - 2);
}

function workArea(g: Phaser.GameObjects.Graphics, x: number, y: number, accent: number): void {
  pathRibbon(g, x, y + 12, 150, ISO_COLORS.pathDark);
  paperBoard(g, x - 72, y + 24, accent);
  table(g, x - 4, y + 20);
  for (let i = 0; i < 3; i += 1) crate(g, x + 35 + i * 20, y + 20, i % 2 ? ISO_COLORS.woodLight : ISO_COLORS.wood);
  banner(g, x + 76, y + 24, accent);
  shrub(g, x - 105, y + 15, 0.8);
  shrub(g, x + 110, y + 13, 0.8, 0x78b95c);
}

function restoredCorridor(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
  // A broad connected habitat strip: canopy on both banks, planted undergrowth,
  // and a visibly reopened route for wildlife through the center.
  pathRibbon(g, x, y + 15, 178, 0x9cbd78);
  broadCanopy(g, x - 78, y - 2, 0);
  broadCanopy(g, x + 86, y - 4, 1);
  for (let i = -3; i <= 3; i += 1) {
    shrub(g, x + i * 25, y + 29 + (i % 2) * 4, 0.54, 0x75b966);
  }
  g.fillStyle(ISO_COLORS.woodLight, 1);
  g.fillRect(x - 3, y - 42, 6, 31);
  poly(g, [[x + 3, y - 42], [x + 23, y - 37], [x + 3, y - 29]], ISO_COLORS.ecoGreen);
}

function riverMonitoring(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
  // Measurement station + repeated clean-water markers make improvement legible
  // across the riverbank, not just at a single pole.
  pathRibbon(g, x, y + 16, 164, ISO_COLORS.pathDark);
  for (const dx of [-66, 0, 66]) {
    g.fillStyle(ISO_COLORS.woodDark, 1);
    g.fillRect(x + dx - 2, y - 30, 4, 46);
    g.fillStyle(ISO_COLORS.paper, 1);
    g.fillRoundedRect(x + dx - 12, y - 38, 24, 15, 2);
    g.fillStyle(0x4f8fb0, 1);
    for (let i = 0; i < 3; i += 1) g.fillRect(x + dx - 8, y - 34 + i * 4, 16, 1.5);
    g.fillStyle(ISO_COLORS.waterLight, 0.9);
    g.fillCircle(x + dx, y - 43, 3);
  }
  for (const dx of [-42, 42]) {
    g.fillStyle(0x3e9dc0, 0.5);
    g.fillEllipse(x + dx, y + 8, 34, 7);
  }
  shrub(g, x - 100, y + 15, 0.7, 0x6aab70);
  shrub(g, x + 101, y + 13, 0.7, 0x6aab70);
}

function filterStation(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
  // Broad filtration beds, tanks, pipes, and planted buffer strip.
  pathRibbon(g, x, y + 22, 180, 0xb9d9c9);
  for (let i = -1; i <= 1; i += 1) {
    const tx = x + i * 48;
    isoShadow(g, tx, y + 19, 22, 7, 0.17);
    g.fillStyle(ISO_COLORS.waterTankDark, 1);
    g.fillRoundedRect(tx - 16, y - 20, 32, 39, 5);
    g.fillStyle(i === 0 ? ISO_COLORS.waterLight : ISO_COLORS.waterTank, 1);
    g.fillRoundedRect(tx - 12, y - 16, 24, 30, 4);
    g.fillStyle(ISO_COLORS.paper, 0.7);
    g.fillRect(tx - 10, y - 5, 20, 2);
  }
  g.lineStyle(4, 0x80959a, 1);
  g.lineBetween(x - 62, y + 1, x + 62, y + 1);
  shrub(g, x - 105, y + 21, 0.6, 0x70b878);
  shrub(g, x + 105, y + 20, 0.6, 0x70b878);
}

function compostHub(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
  pathRibbon(g, x, y + 22, 174, 0x8fbd75);
  for (let i = -1; i <= 1; i += 1) {
    const bx = x + i * 45;
    g.fillStyle(ISO_COLORS.woodDark, 1);
    g.fillRect(bx - 19, y - 10, 38, 29);
    g.fillRect(bx - 21, y - 13, 42, 4);
    g.fillStyle([0x5e8d42, 0x77623d, 0x9b7a46][i + 1], 1);
    g.fillEllipse(bx, y - 11, 32, 12);
  }
  for (let i = -2; i <= 2; i += 1) shrub(g, x + i * 45, y + 32, 0.45, 0x78b95c);
  banner(g, x + 88, y + 22, ISO_COLORS.ecoGreen);
}

function incineratorSite(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
  pathRibbon(g, x, y + 19, 148, 0x8d8a82);
  isoShadow(g, x, y + 17, 42, 10, 0.22);
  g.fillStyle(0x66666d, 1);
  g.fillRect(x - 28, y - 38, 56, 55);
  g.fillStyle(0x8a8a92, 1);
  g.fillRect(x - 21, y - 33, 18, 48);
  g.fillStyle(0x4a4a52, 1);
  g.fillRect(x + 9, y - 52, 13, 31);
  g.fillStyle(ISO_COLORS.danger, 0.9);
  g.fillEllipse(x, y - 39, 17, 8);
  g.fillStyle(0x4a4a52, 0.55);
  g.fillEllipse(x + 21, y - 65, 34, 12);
  g.fillEllipse(x + 39, y - 78, 24, 9);
  banner(g, x + 86, y + 19, ISO_COLORS.danger);
}

function solarFarm(g: Phaser.GameObjects.Graphics, x: number, y: number, count: number, fence: number | null): void {
  pathRibbon(g, x, y + 20, count * 39 + 72, ISO_COLORS.pathDark);
  const start = x - ((count - 1) * 34) / 2;
  for (let row = 0; row < 2; row += 1) {
    for (let i = 0; i < count; i += 1) solarPanel(g, start + i * 34, y + row * 22, 0.9);
  }
  g.fillStyle(ISO_COLORS.woodDark, 1);
  g.fillRoundedRect(x - 15, y - 4, 30, 24, 3);
  g.fillStyle(0x7b8790, 1);
  g.fillRect(x - 11, y, 22, 15);
  if (fence !== null) {
    g.lineStyle(2, fence, 0.9);
    g.strokeRect(x - count * 22, y - 32, count * 44, 57);
  }
  shrub(g, x - count * 25, y + 30, 0.6, 0x8eb866);
  shrub(g, x + count * 25, y + 30, 0.6, 0x8eb866);
  if (fence !== null) banner(g, x + count * 24, y + 20, ISO_COLORS.solar);
}

function cooperationSanctuary(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
  // Shared stewardship site with broad ring, seating stones, planted grove.
  pathRibbon(g, x, y + 23, 180, 0x9eaa79);
  g.lineStyle(5, ISO_COLORS.gold, 0.95);
  g.strokeCircle(x, y - 12, 48);
  g.lineStyle(2, ISO_COLORS.cream, 0.8);
  g.strokeCircle(x, y - 12, 39);
  for (let i = 0; i < 8; i += 1) {
    const angle = (Math.PI * 2 * i) / 8;
    const sx = x + Math.cos(angle) * 48;
    const sy = y - 12 + Math.sin(angle) * 35;
    g.fillStyle(0xbfe0ff, 1);
    g.fillEllipse(sx, sy, 9, 7);
  }
  isoTree(g, x, y + 14, 0.48, "round");
  for (const dx of [-78, 78]) broadCanopy(g, x + dx, y - 4, dx > 0 ? 1 : 0);
}

function leaderMonument(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
  pathRibbon(g, x, y + 20, 130, 0x9b927c);
  isoShadow(g, x, y + 2, 30, 10, 0.23);
  g.fillStyle(ISO_COLORS.rockDark, 1);
  g.fillRoundedRect(x - 20, y - 44, 40, 48, 5);
  g.fillStyle(ISO_COLORS.rock, 1);
  g.fillRoundedRect(x - 14, y - 39, 28, 38, 4);
  g.fillStyle(ISO_COLORS.gold, 1);
  g.fillCircle(x, y - 25, 6);
  g.fillStyle(ISO_COLORS.rockDark, 1);
  g.fillRect(x - 4, y - 20, 8, 15);
  banner(g, x + 48, y + 20, ISO_COLORS.danger);
  shrub(g, x - 70, y + 19, 0.62, 0x788d52);
}

/**
 * Draw full area consequence. Existing anchor remains stable; scenery extends
 * around it as one deterministic painter, so reload/re-entry never duplicates.
 */
export function drawWorldConsequence(
  g: Phaser.GameObjects.Graphics,
  state: string,
  x: number,
  y: number,
): boolean {
  switch (state) {
    case "official-report":
      workArea(g, x, y, ISO_COLORS.danger);
      paperBoard(g, x, y, ISO_COLORS.danger);
      banner(g, x + 88, y + 24, 0x4f86b8);
      return true;
    case "community-mobilized":
      workArea(g, x, y, ISO_COLORS.ecoGreen);
      for (let i = -2; i <= 2; i += 1) shrub(g, x + i * 32, y - 24, 0.5, 0x78b95c);
      return true;
    case "evidence-team":
      workArea(g, x, y, ISO_COLORS.gold);
      for (const dx of [-45, 45]) {
        g.fillStyle(ISO_COLORS.paper, 1);
        g.fillRect(x + dx - 8, y - 17, 16, 9);
        g.fillStyle(ISO_COLORS.waterLight, 1);
        g.fillCircle(x + dx, y - 23, 3);
      }
      return true;
    case "corridor-restored":
      restoredCorridor(g, x, y);
      return true;
    case "citizen-monitoring":
      riverMonitoring(g, x, y);
      return true;
    case "river-filter":
      filterStation(g, x, y);
      return true;
    case "compost-center":
      compostHub(g, x, y);
      return true;
    case "incineration":
      incineratorSite(g, x, y);
      return true;
    case "community-solar":
      solarFarm(g, x, y, 5, null);
      return true;
    case "private-solar":
      solarFarm(g, x, y, 7, 0x6a6a72);
      return true;
    case "cooperation":
      cooperationSanctuary(g, x, y);
      return true;
    case "single-leader":
      leaderMonument(g, x, y);
      return true;
    default:
      return false;
  }
}
