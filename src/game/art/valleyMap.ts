import type Phaser from "phaser";
import type { DistrictId } from "@/types";
import {
  WORLD_COLORS,
  drawBins,
  drawBridge,
  drawCleanupCamp,
  drawEnergyFacility,
  drawHouse,
  drawIsoDiamond,
  drawMarketStall,
  drawPark,
  drawRoad,
  drawRiverBand,
  drawSchool,
  drawShadow,
  drawSolarFarm,
  drawSolarSchool,
  drawSortingStation,
  drawTree,
  drawTreatmentPlant,
  fillRoundRect,
  strokeRoundRect,
} from "@/game/art/primitives";

/** World size of the Nusantara Valley map in world pixels. */
export const VALLEY_SIZE = { width: 1560, height: 1020 } as const;

export interface DistrictAnchor {
  id: DistrictId;
  name: string;
  x: number;
  y: number;
  accent: number;
}

/** Positions of the five districts inside the map world. */
export const DISTRICT_ANCHORS: DistrictAnchor[] = [
  { id: "river", name: "Distrik Sungai", x: 300, y: 790, accent: 0x079ac4 },
  { id: "market", name: "Distrik Pasar", x: 690, y: 820, accent: 0xbc8617 },
  { id: "education", name: "Distrik Pendidikan", x: 900, y: 470, accent: 0x4d8b53 },
  { id: "green", name: "Distrik Hijau", x: 1220, y: 690, accent: 0x6aa84f },
  { id: "energy", name: "Distrik Energi", x: 470, y: 330, accent: 0xb78000 },
];

export function getDistrictAnchor(id: DistrictId): DistrictAnchor {
  return DISTRICT_ANCHORS.find((anchor) => anchor.id === id) ?? DISTRICT_ANCHORS[0];
}

/**
 * Paints the static Nusantara Valley map: sky gradient, layered terrain,
 * winding river with banks and a bridge, roads, and district landmarks.
 * Everything is drawn into one Graphics object for a single draw call.
 */
export function paintValleyBase(g: Phaser.GameObjects.Graphics): void {
  const { width, height } = VALLEY_SIZE;

  // ---- sky / distant atmosphere -----------------------------------------
  const bands = 26;
  for (let i = 0; i < bands; i += 1) {
    const t = i / bands;
    const color = mixColor(WORLD_COLORS.skyTop, WORLD_COLORS.skyBottom, t);
    g.fillStyle(color, 1);
    g.fillRect(0, (height / 4 / bands) * i, width, height / 4 / bands + 1);
  }
  // sun
  g.fillStyle(WORLD_COLORS.sun, 0.35);
  g.fillCircle(1290, 120, 78);
  g.fillStyle(WORLD_COLORS.sun, 0.9);
  g.fillCircle(1290, 120, 46);

  // ---- distant hills -----------------------------------------------------
  g.fillStyle(0x8fc98b, 1);
  g.fillEllipse(240, 330, 720, 340);
  g.fillStyle(0x7bbd7c, 1);
  g.fillEllipse(820, 300, 900, 320);
  g.fillStyle(0x6fb072, 1);
  g.fillEllipse(1330, 340, 700, 300);
  g.fillStyle(0x9ed49a, 0.7);
  g.fillEllipse(500, 250, 420, 170);

  // ---- main landmass: layered isometric terraces -------------------------
  drawIsoDiamond(g, width / 2, 640, 820, 400, WORLD_COLORS.grassDeep);
  drawIsoDiamond(g, width / 2, 620, 800, 388, WORLD_COLORS.grassDark);
  drawIsoDiamond(g, width / 2, 600, 772, 372, WORLD_COLORS.grassMid);
  drawIsoDiamond(g, width / 2, 580, 740, 352, WORLD_COLORS.grassLight);

  // terraced fields (rice-paddy style strips)
  for (let i = 0; i < 7; i += 1) {
    const y = 430 + i * 44;
    g.fillStyle(i % 2 === 0 ? 0xa6d97c : 0x94cf6d, 0.55);
    g.fillRect(150 + i * 30, y, 480 - i * 34, 16);
    g.fillStyle(0x6dae57, 0.5);
    g.fillRect(820 + i * 22, y + 30, 460 - i * 30, 12);
  }

  // scattered grass tufts for texture
  for (let i = 0; i < 120; i += 1) {
    const x = 120 + ((i * 137) % 1320);
    const y = 300 + ((i * 89) % 620);
    g.fillStyle(i % 3 === 0 ? 0x5f9f50 : 0x8fce6c, 0.5);
    g.fillRect(x, y, 3, 7);
    g.fillRect(x + 4, y + 2, 3, 5);
  }

  // ---- river -------------------------------------------------------------
  const riverPoints = [
    { x: 150, y: 300 },
    { x: 360, y: 470 },
    { x: 470, y: 640 },
    { x: 620, y: 760 },
    { x: 840, y: 880 },
    { x: 1120, y: 930 },
    { x: 1420, y: 900 },
  ];
  drawRiverBand(g, riverPoints, 66);
  // small tributary
  drawRiverBand(g, [{ x: 960, y: 430 }, { x: 860, y: 600 }, { x: 820, y: 780 }], 30);

  // ---- roads -------------------------------------------------------------
  drawRoad(g, [
    { x: 340, y: 900 },
    { x: 560, y: 850 },
    { x: 760, y: 760 },
    { x: 920, y: 640 },
    { x: 1080, y: 720 },
    { x: 1260, y: 780 },
  ], 32);
  drawRoad(g, [
    { x: 690, y: 860 },
    { x: 660, y: 700 },
    { x: 640, y: 540 },
    { x: 620, y: 400 },
    { x: 520, y: 330 },
  ], 26);
  drawRoad(g, [
    { x: 940, y: 560 },
    { x: 1040, y: 470 },
    { x: 1180, y: 420 },
  ], 22);

  // ---- bridges -----------------------------------------------------------
  drawBridge(g, 604, 752, 96, 26);
  drawBridge(g, 828, 456, 74, 20);
}

/**
 * Paints district landmarks for the world map. Groups are returned so the
 * map scene can animate them (hover, selection) individually.
 */
export function paintDistrictLandmarks(g: Phaser.GameObjects.Graphics, hidden: Set<DistrictId> = new Set()): void {
  if (!hidden.has("river")) {
    drawHouse(g, 232, 856, { scale: 1, roof: WORLD_COLORS.roofTerracotta });
    drawHouse(g, 312, 880, { scale: 0.88, roof: WORLD_COLORS.roofBlue, roofDark: WORLD_COLORS.roofBlueDark });
    drawHouse(g, 376, 846, { scale: 1.05, roof: WORLD_COLORS.roofTerracotta, floors: 2 });
    drawTree(g, 190, 900, 1);
    drawTree(g, 420, 890, 0.85, "pine");
    drawBridge(g, 500, 812, 70, 18);
  }

  if (!hidden.has("market")) {
    drawMarketStall(g, 640, 880, 0.95);
    drawMarketStall(g, 730, 900, 0.9);
    drawBins(g, 690, 826, 0.9);
    drawHouse(g, 596, 800, { scale: 0.8, roof: WORLD_COLORS.roofBlue });
    drawTree(g, 790, 860, 0.9, "palm");
  }

  if (!hidden.has("education")) {
    drawSchool(g, 900, 500, 0.95);
    drawTree(g, 820, 520, 0.9);
    drawTree(g, 980, 512, 0.8, "round");
    drawHouse(g, 840, 570, { scale: 0.7, roof: WORLD_COLORS.roofBlue });
  }

  if (!hidden.has("green")) {
    drawPark(g, 1210, 730, 1);
    drawTree(g, 1130, 760, 1.05);
    drawTree(g, 1310, 760, 0.95, "palm");
    drawTree(g, 1260, 640, 1.15, "pine");
  }

  if (!hidden.has("energy")) {
    drawEnergyFacility(g, 470, 380, 0.95);
    drawSolarFarm(g, 330, 300, 0.9);
    drawSolarFarm(g, 560, 250, 0.78);
    drawTree(g, 250, 380, 0.8, "pine");
    drawHouse(g, 620, 350, { scale: 0.75, roof: WORLD_COLORS.roofBlue });
  }
}

/** Draws clouds; returns them so the scene can animate drifting. */
export function createClouds(scene: Phaser.Scene): Phaser.GameObjects.Container[] {
  const clouds: Phaser.GameObjects.Container[] = [];
  const specs = [
    { x: 220, y: 130, s: 1.1, speed: 0.012 },
    { x: 700, y: 90, s: 0.85, speed: 0.008 },
    { x: 1180, y: 170, s: 1.25, speed: 0.015 },
    { x: 1460, y: 260, s: 0.7, speed: 0.01 },
    { x: 520, y: 210, s: 0.62, speed: 0.017 },
  ];
  for (const spec of specs) {
    const cloud = scene.add.container(spec.x, spec.y);
    const graphics = scene.add.graphics();
    graphics.fillStyle(0xffffff, 0.86);
    graphics.fillEllipse(0, 0, 130 * spec.s, 44 * spec.s);
    graphics.fillEllipse(-34 * spec.s, -12 * spec.s, 74 * spec.s, 40 * spec.s);
    graphics.fillEllipse(26 * spec.s, -16 * spec.s, 84 * spec.s, 46 * spec.s);
    graphics.fillStyle(0xffffff, 0.55);
    graphics.fillEllipse(10 * spec.s, 8 * spec.s, 150 * spec.s, 30 * spec.s);
    cloud.add(graphics);
    cloud.setData("speed", spec.speed);
    clouds.push(cloud);
  }
  return clouds;
}

/** Ambient floating pollen/leaf particles for the map scene. */
export function createAmbientParticles(scene: Phaser.Scene): Phaser.GameObjects.Graphics[] {
  const particles: Phaser.GameObjects.Graphics[] = [];
  for (let i = 0; i < 14; i += 1) {
    const graphics = scene.add.graphics();
    const size = 2 + (i % 4);
    graphics.fillStyle(i % 3 === 0 ? WORLD_COLORS.gold : WORLD_COLORS.leafLight, 0.75);
    graphics.fillEllipse(0, 0, size * 2.4, size);
    graphics.x = 120 + ((i * 271) % 1320);
    graphics.y = 220 + ((i * 163) % 700);
    graphics.setData("baseX", graphics.x);
    graphics.setData("baseY", graphics.y);
    graphics.setData("phase", i * 0.9);
    graphics.setData("speed", 0.4 + (i % 5) * 0.12);
    particles.push(graphics);
  }
  return particles;
}

function mixColor(a: number, b: number, t: number): number {
  const ar = (a >> 16) & 0xff;
  const ag = (a >> 8) & 0xff;
  const ab = a & 0xff;
  const br = (b >> 16) & 0xff;
  const bg = (b >> 8) & 0xff;
  const bb = b & 0xff;
  const r = Math.round(ar + (br - ar) * t);
  const gr = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return (r << 16) | (gr << 8) | bl;
}

export { drawTreatmentPlant, drawSolarSchool, drawCleanupCamp, drawSortingStation, drawShadow, fillRoundRect, strokeRoundRect };
