import type Phaser from "phaser";

/**
 * Reusable 2.5D art primitives for ECOQUEST game scenes.
 *
 * The world is drawn with the Phaser Graphics API instead of loose rectangles
 * and circles: every prop is composed from several layered shapes (base,
 * body, highlight, outline, contact shadow) so the scene reads as an
 * illustrated isometric town. All helpers are pure draw routines on a shared
 * Graphics object and can be replaced by sprite atlases later without changing
 * scene or gameplay code.
 */

/** Shared palette for the game world. Numeric colors mirror design tokens. */
export const WORLD_COLORS = {
  skyTop: 0xbfe9f6,
  skyBottom: 0xe8f7f2,
  waterDeep: 0x2f86b0,
  waterMid: 0x49b3d1,
  waterLight: 0x93e0e8,
  grassLight: 0xa8d97a,
  grassMid: 0x86c565,
  grassDark: 0x619d52,
  grassDeep: 0x4b8544,
  soil: 0xd9bf92,
  soilDark: 0xb79a6d,
  path: 0xf1e2bf,
  pathEdge: 0xd8c49a,
  ink: 0x203a2c,
  outline: 0x2b5740,
  paper: 0xfffffb,
  cream: 0xfff8e6,
  roofTerracotta: 0xd4694f,
  roofTerracottaDark: 0xb5553f,
  roofBlue: 0x4f86b8,
  roofBlueDark: 0x3d6c97,
  wallCream: 0xfdf0d5,
  wallWarm: 0xf7dcae,
  wallBlue: 0xdceef7,
  wood: 0xa9713f,
  woodDark: 0x86562f,
  leafLight: 0x9edc6b,
  leafMid: 0x5aa24a,
  leafDark: 0x3c7f3b,
  trunk: 0x8a5a2b,
  trunkDark: 0x6b4320,
  sun: 0xffd764,
  solar: 0x3f6fa8,
  solarLight: 0x6ba3d6,
  kiosk: 0xe7a23d,
  kioskRed: 0xcf5c4a,
  shadow: 0x1d3f2e,
  player: 0x2e6fd0,
  playerLight: 0x5f9bff,
  skin: 0xf3c9a3,
  skinDark: 0xd79f74,
  npc: 0xb4577a,
  ecoGreen: 0x4d8b53,
  ecoDark: 0x246747,
  ecoLight: 0xa8c848,
  gold: 0xe5bc50,
  goldDark: 0xbf942c,
  warning: 0xd9822b,
  danger: 0xb8543f,
  cleanWater: 0x6fd4d4,
  dirtyWater: 0x9a8b4a,
  trash: 0x8c7b5f,
} as const;

/** Draw an isometric ground diamond centered at (cx, cy). */
export function drawIsoDiamond(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  halfWidth: number,
  halfHeight: number,
  color: number,
  alpha = 1,
): void {
  g.fillStyle(color, alpha);
  g.beginPath();
  g.moveTo(cx, cy - halfHeight);
  g.lineTo(cx + halfWidth, cy);
  g.lineTo(cx, cy + halfHeight);
  g.lineTo(cx - halfWidth, cy);
  g.closePath();
  g.fillPath();
}

/** Soft ellipse contact shadow underneath an object. */
export function drawShadow(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  rx: number,
  ry = rx * 0.42,
  alpha = 0.18,
): void {
  g.fillStyle(WORLD_COLORS.shadow, alpha);
  g.fillEllipse(x, y, rx * 2, ry * 2);
}

/** Rounded rectangle helper (Phaser removeRoundedRect + fill). */
export function fillRoundRect(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  color: number,
  alpha = 1,
): void {
  g.fillStyle(color, alpha);
  g.fillRoundedRect(x, y, w, h, radius);
}

export function strokeRoundRect(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  color: number,
  width = 2,
  alpha = 1,
): void {
  g.lineStyle(width, color, alpha);
  g.strokeRoundedRect(x, y, w, h, radius);
}

/**
 * Two-tone house with pitched roof, door, windows and shadow.
 * (x, y) is the bottom-center of the house footprint.
 */
export function drawHouse(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  options: {
    scale?: number;
    roof?: number;
    roofDark?: number;
    wall?: number;
    windowLight?: boolean;
    floors?: 1 | 2;
  } = {},
): void {
  const s = options.scale ?? 1;
  const wall = options.wall ?? WORLD_COLORS.wallCream;
  const roof = options.roof ?? WORLD_COLORS.roofTerracotta;
  const roofDark = options.roofDark ?? WORLD_COLORS.roofTerracottaDark;
  const bodyW = 74 * s;
  const bodyH = 52 * s * (options.floors === 2 ? 1.7 : 1);
  const left = x - bodyW / 2;
  const top = y - bodyH;

  drawShadow(g, x, y + 3 * s, bodyW * 0.6, 10 * s, 0.16);

  // wall
  fillRoundRect(g, left, top, bodyW, bodyH, 6 * s, wall);
  // side shade
  g.fillStyle(WORLD_COLORS.soil, 0.35);
  g.fillRect(left + bodyW - 12 * s, top + 4 * s, 10 * s, bodyH - 6 * s);
  strokeRoundRect(g, left, top, bodyW, bodyH, 6 * s, WORLD_COLORS.outline, 2 * s, 0.55);

  // roof
  const roofH = 30 * s;
  g.fillStyle(roof);
  g.beginPath();
  g.moveTo(x - bodyW / 2 - 8 * s, top + 2 * s);
  g.lineTo(x, top - roofH);
  g.lineTo(x + bodyW / 2 + 8 * s, top + 2 * s);
  g.closePath();
  g.fillPath();
  g.fillStyle(roofDark);
  g.beginPath();
  g.moveTo(x, top - roofH);
  g.lineTo(x + bodyW / 2 + 8 * s, top + 2 * s);
  g.lineTo(x + bodyW / 2 - 6 * s, top + 2 * s);
  g.closePath();
  g.fillPath();
  g.lineStyle(2 * s, WORLD_COLORS.outline, 0.5);
  g.beginPath();
  g.moveTo(x - bodyW / 2 - 8 * s, top + 2 * s);
  g.lineTo(x, top - roofH);
  g.lineTo(x + bodyW / 2 + 8 * s, top + 2 * s);
  g.strokePath();

  // door
  fillRoundRect(g, x - 8 * s, y - 22 * s, 16 * s, 22 * s, 3 * s, WORLD_COLORS.wood);
  fillRoundRect(g, x - 8 * s, y - 22 * s, 16 * s, 5 * s, 3 * s, WORLD_COLORS.woodDark);

  // windows
  const windowY = top + 14 * s;
  for (const offset of [-bodyW * 0.28, bodyW * 0.28]) {
    fillRoundRect(g, x + offset - 8 * s, windowY, 16 * s, 14 * s, 3 * s, options.windowLight ? 0xfff1b0 : WORLD_COLORS.wallBlue);
    strokeRoundRect(g, x + offset - 8 * s, windowY, 16 * s, 14 * s, 3 * s, WORLD_COLORS.outline, 1.5 * s, 0.4);
  }
}

/** Rounded-canopy tree with trunk, layered foliage and shadow. */
export function drawTree(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  scale = 1,
  variant: "round" | "pine" | "palm" = "round",
): void {
  drawShadow(g, x, y + 2, 20 * scale, 7 * scale, 0.16);
  g.fillStyle(WORLD_COLORS.trunkDark);
  g.fillRect(x - 4 * scale, y - 22 * scale, 8 * scale, 22 * scale);

  if (variant === "pine") {
    g.fillStyle(WORLD_COLORS.leafDark);
    g.beginPath();
    g.moveTo(x, y - 78 * scale);
    g.lineTo(x + 22 * scale, y - 30 * scale);
    g.lineTo(x - 22 * scale, y - 30 * scale);
    g.closePath();
    g.fillPath();
    g.fillStyle(WORLD_COLORS.leafMid);
    g.beginPath();
    g.moveTo(x, y - 62 * scale);
    g.lineTo(x + 26 * scale, y - 18 * scale);
    g.lineTo(x - 26 * scale, y - 18 * scale);
    g.closePath();
    g.fillPath();
    return;
  }

  if (variant === "palm") {
    g.fillStyle(WORLD_COLORS.leafMid);
    for (let i = 0; i < 6; i += 1) {
      const angle = (Math.PI * 2 * i) / 6;
      const cx = x + Math.cos(angle) * 17 * scale;
      const cy = y - 44 * scale + Math.sin(angle) * 11 * scale;
      g.fillEllipse(cx, cy, 30 * scale, 15 * scale);
    }
    g.fillStyle(WORLD_COLORS.leafDark);
    g.fillEllipse(x, y - 44 * scale, 22 * scale, 12 * scale);
    return;
  }

  g.fillStyle(WORLD_COLORS.leafDark);
  g.fillCircle(x - 12 * scale, y - 40 * scale, 18 * scale);
  g.fillCircle(x + 12 * scale, y - 40 * scale, 18 * scale);
  g.fillStyle(WORLD_COLORS.leafMid);
  g.fillCircle(x, y - 52 * scale, 20 * scale);
  g.fillStyle(WORLD_COLORS.leafLight);
  g.fillCircle(x - 6 * scale, y - 58 * scale, 9 * scale);
}

/** Simple bridge over water. */
export function drawBridge(g: Phaser.GameObjects.Graphics, x: number, y: number, width: number, height: number): void {
  fillRoundRect(g, x - width / 2, y - height / 2, width, height, 6, WORLD_COLORS.wood);
  for (let i = -width / 2 + 6; i < width / 2; i += 12) {
    g.fillStyle(WORLD_COLORS.woodDark, 0.7);
    g.fillRect(x + i, y - height / 2 + 3, 3, height - 6);
  }
  strokeRoundRect(g, x - width / 2, y - height / 2, width, height, 6, WORLD_COLORS.outline, 2, 0.5);
}

/** Solar panel array (used by Energy District). */
export function drawSolarFarm(g: Phaser.GameObjects.Graphics, x: number, y: number, scale = 1): void {
  drawShadow(g, x, y + 2, 44 * scale, 12 * scale, 0.15);
  for (const offset of [-22, 0, 22]) {
    g.fillStyle(WORLD_COLORS.woodDark);
    g.fillRect(x + offset * scale - 2, y - 12 * scale, 4 * scale, 14 * scale);
    g.fillStyle(WORLD_COLORS.solar);
    g.beginPath();
    g.moveTo(x + offset * scale - 17 * scale, y - 16 * scale);
    g.lineTo(x + offset * scale + 17 * scale, y - 16 * scale);
    g.lineTo(x + offset * scale + 13 * scale, y - 34 * scale);
    g.lineTo(x + offset * scale - 21 * scale, y - 34 * scale);
    g.closePath();
    g.fillPath();
    g.fillStyle(WORLD_COLORS.solarLight, 0.75);
    g.beginPath();
    g.moveTo(x + offset * scale - 14 * scale, y - 19 * scale);
    g.lineTo(x + offset * scale + 12 * scale, y - 19 * scale);
    g.lineTo(x + offset * scale + 9 * scale, y - 30 * scale);
    g.lineTo(x + offset * scale - 17 * scale, y - 30 * scale);
    g.closePath();
    g.fillPath();
  }
}

/** Waste bins — used as a landmark and interactable in Market District. */
export function drawBins(g: Phaser.GameObjects.Graphics, x: number, y: number, scale = 1): void {
  drawShadow(g, x, y + 1, 26 * scale, 8 * scale, 0.15);
  const bins = [
    { dx: -22, color: 0x4f9a5a, label: "organic" },
    { dx: 0, color: 0x4a7fb5, label: "paper" },
    { dx: 22, color: 0xc9763f, label: "plastic" },
  ];
  for (const bin of bins) {
    fillRoundRect(g, x + bin.dx * scale - 11 * scale, y - 26 * scale, 22 * scale, 26 * scale, 4 * scale, bin.color);
    fillRoundRect(g, x + bin.dx * scale - 13 * scale, y - 30 * scale, 26 * scale, 6 * scale, 3 * scale, WORLD_COLORS.paper);
    strokeRoundRect(g, x + bin.dx * scale - 11 * scale, y - 26 * scale, 22 * scale, 26 * scale, 4 * scale, WORLD_COLORS.outline, 1.5 * scale, 0.4);
  }
}

/** Market stalls with striped awnings. */
export function drawMarketStall(g: Phaser.GameObjects.Graphics, x: number, y: number, scale = 1): void {
  drawShadow(g, x, y + 3, 46 * scale, 12 * scale, 0.16);
  fillRoundRect(g, x - 38 * scale, y - 26 * scale, 76 * scale, 26 * scale, 4 * scale, WORLD_COLORS.wallWarm);
  // posts
  g.fillStyle(WORLD_COLORS.woodDark);
  g.fillRect(x - 36 * scale, y - 52 * scale, 5 * scale, 28 * scale);
  g.fillRect(x + 31 * scale, y - 52 * scale, 5 * scale, 28 * scale);
  // striped awning
  const stripes = 6;
  const w = 84 * scale;
  for (let i = 0; i < stripes; i += 1) {
    g.fillStyle(i % 2 === 0 ? WORLD_COLORS.kioskRed : WORLD_COLORS.cream);
    g.fillRect(x - w / 2 + (w / stripes) * i, y - 62 * scale, w / stripes, 12 * scale);
  }
  g.fillStyle(WORLD_COLORS.kioskRed, 0.25);
  g.fillRect(x - w / 2, y - 50 * scale, w, 3 * scale);
  // goods
  g.fillStyle(WORLD_COLORS.leafMid);
  g.fillCircle(x - 18 * scale, y - 31 * scale, 6 * scale);
  g.fillStyle(WORLD_COLORS.gold);
  g.fillCircle(x - 2 * scale, y - 31 * scale, 6 * scale);
  g.fillStyle(WORLD_COLORS.roofTerracotta);
  g.fillCircle(x + 15 * scale, y - 31 * scale, 6 * scale);
}

/** School building with flag (Education District). */
export function drawSchool(g: Phaser.GameObjects.Graphics, x: number, y: number, scale = 1): void {
  drawShadow(g, x, y + 3, 78 * scale, 14 * scale, 0.16);
  fillRoundRect(g, x - 62 * scale, y - 78 * scale, 124 * scale, 78 * scale, 8 * scale, 0xfde9c2);
  strokeRoundRect(g, x - 62 * scale, y - 78 * scale, 124 * scale, 78 * scale, 8 * scale, WORLD_COLORS.outline, 2 * scale, 0.45);
  // roof
  g.fillStyle(WORLD_COLORS.roofBlue);
  g.beginPath();
  g.moveTo(x - 72 * scale, y - 76 * scale);
  g.lineTo(x, y - 108 * scale);
  g.lineTo(x + 72 * scale, y - 76 * scale);
  g.closePath();
  g.fillPath();
  // windows
  for (let i = 0; i < 3; i += 1) {
    fillRoundRect(g, x - 48 * scale + i * 34 * scale, y - 62 * scale, 22 * scale, 18 * scale, 3 * scale, WORLD_COLORS.wallBlue);
    fillRoundRect(g, x - 48 * scale + i * 34 * scale, y - 38 * scale, 22 * scale, 18 * scale, 3 * scale, WORLD_COLORS.wallBlue);
  }
  fillRoundRect(g, x - 10 * scale, y - 28 * scale, 20 * scale, 28 * scale, 3 * scale, WORLD_COLORS.wood);
  // flag pole
  g.fillStyle(WORLD_COLORS.outline);
  g.fillRect(x + 58 * scale, y - 118 * scale, 3 * scale, 42 * scale);
  g.fillStyle(WORLD_COLORS.danger);
  g.fillRect(x + 61 * scale, y - 118 * scale, 18 * scale, 11 * scale);
}

/** Public park with bench and pond (Green District). */
export function drawPark(g: Phaser.GameObjects.Graphics, x: number, y: number, scale = 1): void {
  g.fillStyle(WORLD_COLORS.grassLight);
  g.fillEllipse(x, y, 190 * scale, 78 * scale);
  g.fillStyle(WORLD_COLORS.cleanWater, 0.9);
  g.fillEllipse(x + 28 * scale, y + 6 * scale, 72 * scale, 30 * scale);
  g.lineStyle(2 * scale, WORLD_COLORS.paper, 0.8);
  g.strokeEllipse(x + 28 * scale, y + 6 * scale, 72 * scale, 30 * scale);
  // bench
  g.fillStyle(WORLD_COLORS.wood);
  g.fillRect(x - 52 * scale, y - 8 * scale, 34 * scale, 6 * scale);
  g.fillStyle(WORLD_COLORS.woodDark);
  g.fillRect(x - 52 * scale, y - 18 * scale, 34 * scale, 5 * scale);
  g.fillRect(x - 50 * scale, y - 4 * scale, 3 * scale, 8 * scale);
  g.fillRect(x - 24 * scale, y - 4 * scale, 3 * scale, 8 * scale);
  drawTree(g, x - 60 * scale, y - 6 * scale, 0.8 * scale);
  drawTree(g, x + 74 * scale, y - 2 * scale, 0.9 * scale, "palm");
}

/** Small solar/energy facility with turbine (Energy District). */
export function drawEnergyFacility(g: Phaser.GameObjects.Graphics, x: number, y: number, scale = 1): void {
  drawShadow(g, x, y + 3, 60 * scale, 14 * scale, 0.16);
  fillRoundRect(g, x - 52 * scale, y - 54 * scale, 104 * scale, 54 * scale, 8 * scale, 0xe9eef6);
  strokeRoundRect(g, x - 52 * scale, y - 54 * scale, 104 * scale, 54 * scale, 8 * scale, WORLD_COLORS.outline, 2 * scale, 0.4);
  g.fillStyle(WORLD_COLORS.solar);
  g.fillRect(x - 44 * scale, y - 46 * scale, 40 * scale, 16 * scale);
  g.fillStyle(WORLD_COLORS.gold);
  g.fillRect(x - 44 * scale, y - 46 * scale, 40 * scale, 5 * scale);
  fillRoundRect(g, x + 20 * scale, y - 36 * scale, 22 * scale, 36 * scale, 3 * scale, WORLD_COLORS.woodDark);
  // turbine
  g.fillStyle(WORLD_COLORS.paper);
  g.fillRect(x + 28 * scale, y - 96 * scale, 6 * scale, 54 * scale);
  g.fillStyle(WORLD_COLORS.paper);
  for (let i = 0; i < 3; i += 1) {
    const angle = (Math.PI * 2 * i) / 3;
    g.fillEllipse(x + 31 * scale + Math.cos(angle) * 16 * scale, y - 96 * scale + Math.sin(angle) * 16 * scale, 26 * scale, 8 * scale);
  }
  g.fillStyle(WORLD_COLORS.gold);
  g.fillCircle(x + 31 * scale, y - 96 * scale, 5 * scale);
}

/** Wastewater treatment plant (River District solution visual). */
export function drawTreatmentPlant(g: Phaser.GameObjects.Graphics, x: number, y: number, scale = 1): void {
  drawShadow(g, x, y + 3, 62 * scale, 14 * scale, 0.16);
  fillRoundRect(g, x - 56 * scale, y - 40 * scale, 112 * scale, 40 * scale, 8 * scale, 0xdfe9f2);
  for (const offset of [-36, 0, 36]) {
    g.fillStyle(WORLD_COLORS.cleanWater, 0.95);
    g.fillEllipse(x + offset * scale, y - 40 * scale, 30 * scale, 16 * scale);
    g.lineStyle(2 * scale, WORLD_COLORS.paper, 0.9);
    g.strokeEllipse(x + offset * scale, y - 40 * scale, 30 * scale, 16 * scale);
  }
  strokeRoundRect(g, x - 56 * scale, y - 40 * scale, 112 * scale, 40 * scale, 8 * scale, WORLD_COLORS.outline, 2 * scale, 0.4);
}

/** Community clean-up camp: tent + stacked sacks. */
export function drawCleanupCamp(g: Phaser.GameObjects.Graphics, x: number, y: number, scale = 1): void {
  drawShadow(g, x, y + 2, 42 * scale, 11 * scale, 0.16);
  g.fillStyle(WORLD_COLORS.leafMid);
  g.beginPath();
  g.moveTo(x - 32 * scale, y - 6 * scale);
  g.lineTo(x, y - 52 * scale);
  g.lineTo(x + 32 * scale, y - 6 * scale);
  g.closePath();
  g.fillPath();
  g.fillStyle(WORLD_COLORS.paper);
  g.beginPath();
  g.moveTo(x, y - 52 * scale);
  g.lineTo(x + 32 * scale, y - 6 * scale);
  g.lineTo(x + 14 * scale, y - 6 * scale);
  g.closePath();
  g.fillPath();
  for (const offset of [-18, 0, 18]) {
    g.fillStyle(WORLD_COLORS.trash);
    g.fillEllipse(x + offset * scale, y - 4 * scale, 16 * scale, 12 * scale);
    g.fillStyle(WORLD_COLORS.soil, 0.6);
    g.fillRect(x + offset * scale - 4 * scale, y - 12 * scale, 8 * scale, 8 * scale);
  }
}

/** Sorting station (Market District): shelters with category bins. */
export function drawSortingStation(g: Phaser.GameObjects.Graphics, x: number, y: number, scale = 1): void {
  drawShadow(g, x, y + 2, 54 * scale, 13 * scale, 0.15);
  fillRoundRect(g, x - 50 * scale, y - 34 * scale, 100 * scale, 34 * scale, 6 * scale, WORLD_COLORS.cream);
  g.fillStyle(WORLD_COLORS.kiosk);
  g.beginPath();
  g.moveTo(x - 58 * scale, y - 34 * scale);
  g.lineTo(x, y - 56 * scale);
  g.lineTo(x + 58 * scale, y - 34 * scale);
  g.closePath();
  g.fillPath();
  drawBins(g, x, y - 4 * scale, 0.62 * scale);
}

/** Solar school (Energy District solution visual). */
export function drawSolarSchool(g: Phaser.GameObjects.Graphics, x: number, y: number, scale = 1): void {
  drawSchool(g, x, y, scale);
  g.fillStyle(WORLD_COLORS.solar);
  g.fillRect(x - 48 * scale, y - 100 * scale, 36 * scale, 14 * scale);
  g.fillRect(x - 4 * scale, y - 100 * scale, 36 * scale, 14 * scale);
  g.fillStyle(WORLD_COLORS.solarLight);
  g.fillRect(x - 46 * scale, y - 98 * scale, 32 * scale, 5 * scale);
  g.fillRect(x - 2 * scale, y - 98 * scale, 32 * scale, 5 * scale);
}

/** Character: a small rounded figure with head, body, arms, and shadow. */
export function drawCharacter(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  options: {
    scale?: number;
    shirt?: number;
    pants?: number;
    skin?: number;
    hat?: number | null;
    facing?: 1 | -1;
    step?: number;
  } = {},
): void {
  const s = options.scale ?? 1;
  const shirt = options.shirt ?? WORLD_COLORS.player;
  const pants = options.pants ?? 0x2f4a63;
  const skin = options.skin ?? WORLD_COLORS.skin;
  const step = options.step ?? 0;
  const facing = options.facing ?? 1;

  drawShadow(g, x, y + 1, 13 * s, 5 * s, 0.22);

  // legs
  g.fillStyle(pants);
  g.fillRoundedRect(x - 7 * s + step * 2 * s, y - 14 * s, 6 * s, 14 * s, 3 * s);
  g.fillRoundedRect(x + 1 * s - step * 2 * s, y - 14 * s, 6 * s, 14 * s, 3 * s);
  // body
  g.fillStyle(shirt);
  g.fillRoundedRect(x - 10 * s, y - 32 * s, 20 * s, 20 * s, 7 * s);
  g.fillStyle(0xffffff, 0.25);
  g.fillRoundedRect(x - 10 * s, y - 32 * s, 20 * s, 8 * s, 7 * s);
  // arms
  g.fillStyle(skin);
  g.fillRoundedRect(x - 14 * s, y - 30 * s, 5 * s, 13 * s, 2.5 * s);
  g.fillRoundedRect(x + 9 * s, y - 30 * s - step * 2 * s, 5 * s, 13 * s, 2.5 * s);
  // head
  g.fillStyle(skin);
  g.fillCircle(x + facing * 0.6 * s, y - 39 * s, 8.4 * s);
  g.fillStyle(WORLD_COLORS.ink, 0.85);
  g.fillCircle(x + facing * 3 * s, y - 40 * s, 1.4 * s);
  g.fillCircle(x - facing * 0.4 * s, y - 40 * s + 0 * s, 1.4 * s);
  // hair
  g.fillStyle(0x3a2a22);
  g.fillEllipse(x + facing * 0.3 * s, y - 45 * s, 18 * s, 10 * s);
  // hat
  if (options.hat != null) {
    g.fillStyle(options.hat);
    g.fillRoundedRect(x - 10 * s, y - 51 * s, 20 * s, 6 * s, 2 * s);
    g.fillRoundedRect(x - 6 * s, y - 57 * s, 12 * s, 7 * s, 3 * s);
  }
  // outline
  g.lineStyle(1.6 * s, WORLD_COLORS.outline, 0.35);
  g.strokeRoundedRect(x - 10 * s, y - 32 * s, 20 * s, 20 * s, 7 * s);
}

/** Leaf-robot ECO companion (stylized after the official mascot). */
export function drawEcoCompanion(g: Phaser.GameObjects.Graphics, x: number, y: number, scale = 1, blink = false): void {
  const s = scale;
  drawShadow(g, x, y + 1, 10 * s, 4 * s, 0.22);
  g.fillStyle(WORLD_COLORS.ecoGreen);
  g.fillRoundedRect(x - 9 * s, y - 12 * s, 18 * s, 12 * s, 5 * s);
  g.fillStyle(WORLD_COLORS.paper);
  g.fillEllipse(x, y - 22 * s, 22 * s, 18 * s);
  g.fillStyle(WORLD_COLORS.ink);
  g.fillEllipse(x, y - 22 * s, 15 * s, 12 * s);
  if (!blink) {
    g.fillStyle(WORLD_COLORS.paper);
    g.fillCircle(x - 3.5 * s, y - 23 * s, 1.9 * s);
    g.fillCircle(x + 3.5 * s, y - 23 * s, 1.9 * s);
  } else {
    g.lineStyle(1.4 * s, WORLD_COLORS.paper, 1);
    g.beginPath();
    g.moveTo(x - 5 * s, y - 23 * s);
    g.lineTo(x - 2 * s, y - 23 * s);
    g.moveTo(x + 2 * s, y - 23 * s);
    g.lineTo(x + 5 * s, y - 23 * s);
    g.strokePath();
  }
  g.fillStyle(WORLD_COLORS.gold);
  g.fillCircle(x - 5.4 * s, y - 19.6 * s, 1.5 * s);
  g.fillCircle(x + 5.4 * s, y - 19.6 * s, 1.5 * s);
  // sprout
  g.fillStyle(WORLD_COLORS.ecoLight);
  g.fillEllipse(x + 6 * s, y - 36 * s, 12 * s, 7 * s);
  g.fillStyle(WORLD_COLORS.leafMid);
  g.fillEllipse(x - 3 * s, y - 34 * s, 9 * s, 6 * s);
}

/** Draw a soft river path between two points with banks. */
export function drawRiverBand(
  g: Phaser.GameObjects.Graphics,
  points: Array<{ x: number; y: number }>,
  width: number,
): void {
  // banks
  g.lineStyle(width + 16, WORLD_COLORS.soil, 1);
  drawSmoothLine(g, points);
  g.lineStyle(width + 8, WORLD_COLORS.grassDark, 1);
  drawSmoothLine(g, points);
  // water
  g.lineStyle(width, WORLD_COLORS.waterDeep, 1);
  drawSmoothLine(g, points);
  g.lineStyle(width * 0.72, WORLD_COLORS.waterMid, 1);
  drawSmoothLine(g, points);
  g.lineStyle(width * 0.28, WORLD_COLORS.waterLight, 0.9);
  drawSmoothLine(g, points);
}

/** Draw a smooth polyline through points using quadratic segments. */
export function drawSmoothLine(
  g: Phaser.GameObjects.Graphics,
  points: Array<{ x: number; y: number }>,
): void {
  if (points.length < 2) return;
  g.beginPath();
  g.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) {
    const prev = points[i - 1];
    const current = points[i];
    const midX = (prev.x + current.x) / 2;
    const midY = (prev.y + current.y) / 2;
    g.lineTo(midX, midY);
    g.lineTo(current.x, current.y);
  }
  g.strokePath();
}

/** Winding road: wide underlay + dashed center line. */
export function drawRoad(g: Phaser.GameObjects.Graphics, points: Array<{ x: number; y: number }>, width = 30): void {
  g.lineStyle(width + 8, WORLD_COLORS.pathEdge, 1);
  drawSmoothLine(g, points);
  g.lineStyle(width, WORLD_COLORS.path, 1);
  drawSmoothLine(g, points);
  g.lineStyle(2, WORLD_COLORS.paper, 0.65);
  for (let i = 0; i < points.length - 1; i += 1) {
    const a = points[i];
    const b = points[i + 1];
    g.beginPath();
    g.moveTo((a.x + b.x) / 2, (a.y + b.y) / 2);
    g.lineTo(b.x, b.y);
    g.strokePath();
  }
}
