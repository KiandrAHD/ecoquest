import type Phaser from "phaser";

/**
 * True 2.5D isometric art toolkit.
 *
 * World space is a tile grid. Every prop is projected with the classic 2:1
 * isometric transform, so all objects share one perspective:
 *
 *   screenX = originX + (gridX - gridY) * TILE_W / 2
 *   screenY = originY + (gridX + gridY) * TILE_H / 2 - elevation
 *
 * Draw order is painter's algorithm: props are sorted by their projected
 * baseline (screenY), so a character can walk behind and in front of objects.
 */

export const ISO = {
  tileW: 64,
  tileH: 32,
  elevationStep: 15,
  /** Visible cliff/soil thickness under every land tile. */
  tileThickness: 22,
} as const;

export const ISO_COLORS = {
  skyTop: 0xbfe7f4,
  skyMid: 0xdcf3ee,
  skyBottom: 0xf2f8e4,
  haze: 0xf7fbf1,
  grassTop: 0x9fd673,
  grassTopAlt: 0xa9dc7c,
  grassHigh: 0x8ccb67,
  grassLow: 0x7cbb5b,
  grassShade: 0x5f9f4c,
  sand: 0xf0dfb0,
  sandDark: 0xdcc596,
  soil: 0xc9a878,
  soilDark: 0xa9885c,
  soilDeep: 0x8a6c48,
  rock: 0xb9b3a4,
  rockDark: 0x8f8a7c,
  waterDeep: 0x2f86b0,
  waterMid: 0x49b3d1,
  waterLight: 0x93e0e8,
  waterFoam: 0xeafcff,
  path: 0xf3e5c2,
  pathDark: 0xdfcba0,
  pathEdge: 0xcbb488,
  ink: 0x203a2c,
  outline: 0x2b5740,
  outlineSoft: 0x3c6b4f,
  paper: 0xfffffb,
  cream: 0xfff8e6,
  shadow: 0x1d3f2e,
  roofTerracotta: 0xd4694f,
  roofTerracottaDark: 0xb05340,
  roofBlue: 0x4f86b8,
  roofBlueDark: 0x3b6a95,
  roofTeal: 0x3f8d84,
  roofTealDark: 0x2f6d66,
  roofGreen: 0x6aa25c,
  roofGreenDark: 0x4f8046,
  wallCream: 0xfdf0d5,
  wallWarm: 0xf7dcae,
  wallSand: 0xf2d7a8,
  wallBlue: 0xdceef7,
  wallMint: 0xdff0dd,
  wallGrey: 0xe8ecef,
  wood: 0xb07a44,
  woodDark: 0x8a5a2f,
  woodLight: 0xc99a63,
  leafLight: 0xa9e07a,
  leafMid: 0x62a84f,
  leafDark: 0x3f7f3b,
  leafDeep: 0x2f6631,
  palm: 0x74b95a,
  trunk: 0x8f5f33,
  trunkDark: 0x6b4320,
  gold: 0xe5bc50,
  goldDark: 0xbf942c,
  solar: 0x3f6fa8,
  solarLight: 0x7fb3df,
  kioskRed: 0xc9574a,
  kioskOrange: 0xe09a3c,
  binGreen: 0x4f9a5a,
  binBlue: 0x4a7fb5,
  binOrange: 0xc9763f,
  waterTank: 0xdfe9f2,
  waterTankDark: 0xb9c9d6,
  treatmentWater: 0x6fd4d4,
  dirtyWater: 0x9a8b4a,
  cleanWater: 0x6fd4d4,
  trash: 0x8c7b5f,
  trashDark: 0x6d5f48,
  danger: 0xc25a44,
  playerShirt: 0x2f7ad0,
  playerShirtDark: 0x255f9f,
  playerPants: 0x2f4a63,
  skin: 0xf3c9a3,
  skinDark: 0xd79f74,
  hairDark: 0x3a2a22,
  hairBrown: 0x6b4423,
  ecoGreen: 0x4d8b53,
  ecoDark: 0x246747,
  ecoLight: 0xa8c848,
} as const;

export interface IsoOrigin {
  x: number;
  y: number;
}

export function isoToScreen(gx: number, gy: number, origin: IsoOrigin, elevation = 0): { x: number; y: number } {
  return {
    x: origin.x + (gx - gy) * (ISO.tileW / 2),
    y: origin.y + (gx + gy) * (ISO.tileH / 2) - elevation,
  };
}

export function poly(
  g: Phaser.GameObjects.Graphics,
  points: Array<[number, number]>,
  color: number,
  alpha = 1,
): void {
  if (points.length < 3) return;
  g.fillStyle(color, alpha);
  g.beginPath();
  g.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) g.lineTo(points[i][0], points[i][1]);
  g.closePath();
  g.fillPath();
}

export function isoDiamond(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  halfW = ISO.tileW / 2,
  halfH = ISO.tileH / 2,
  color: number,
  alpha = 1,
): void {
  g.fillStyle(color, alpha);
  g.beginPath();
  g.moveTo(x, y - halfH);
  g.lineTo(x + halfW, y);
  g.lineTo(x, y + halfH);
  g.lineTo(x - halfW, y);
  g.closePath();
  g.fillPath();
}

/** Soft ground shadow, drawn as a squashed iso diamond. */
export function isoShadow(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  radiusX: number,
  radiusY = radiusX * 0.42,
  alpha = 0.2,
): void {
  g.fillStyle(ISO_COLORS.shadow, alpha);
  g.fillEllipse(x, y, radiusX * 2, radiusY * 2);
}

/**
 * One isometric ground block: top diamond plus the two visible side faces.
 * `elevation` is the height of the top surface above the base plane.
 */
export function isoBlock(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  topColor: number,
  elevation: number,
  thickness: number = ISO.tileThickness,
  sideColors: { left: number; right: number } = { left: ISO_COLORS.soil, right: ISO_COLORS.soilDark },
): void {
  const halfW = ISO.tileW / 2;
  const halfH = ISO.tileH / 2;
  const top = y - elevation;
  const bottom = top + thickness;

  // Left face (facing south-west, catches the warm light).
  poly(
    g,
    [
      [x - halfW, top],
      [x, top + halfH],
      [x, bottom + halfH],
      [x - halfW, bottom],
    ],
    sideColors.left,
  );
  // Right face (facing south-east, in shade).
  poly(
    g,
    [
      [x, top + halfH],
      [x + halfW, top],
      [x + halfW, bottom],
      [x, bottom + halfH],
    ],
    sideColors.right,
  );
  // Subtle strata line for readable volume.
  g.lineStyle(1.4, ISO_COLORS.soilDeep, 0.25);
  g.beginPath();
  g.moveTo(x - halfW + 3, top + halfH * 0.55);
  g.lineTo(x, top + halfH + halfH * 0.55);
  g.lineTo(x + halfW - 3, top + halfH * 0.55);
  g.strokePath();

  isoDiamond(g, x, top, halfW - 0.5, halfH - 0.5, topColor);
}

/** Rounded square pillar / tank body, useful for silos and water tanks. */
export function isoCylinder(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  radiusX: number,
  height: number,
  sideColor: number,
  topColor: number,
  radiusY = radiusX * 0.46,
): void {
  g.fillStyle(sideColor, 1);
  g.fillRect(x - radiusX, y - height, radiusX * 2, height);
  g.fillStyle(topColor, 1);
  g.fillEllipse(x, y - height, radiusX * 2, radiusY * 2);
  g.fillStyle(0xffffff, 0.18);
  g.fillRect(x - radiusX * 0.7, y - height + 3, radiusX * 0.34, height - 6);
}

interface BuildingWindow {
  side: "left" | "right";
  offset: number;
  y: number;
  width?: number;
  height?: number;
  lit?: boolean;
}

interface IsoBuildingOptions {
  wallW?: number;
  wallH?: number;
  roofH?: number;
  wall?: number;
  wallSide?: number;
  roof?: number;
  roofSide?: number;
  roofStyle?: "hip" | "flat";
  windows?: BuildingWindow[];
  door?: boolean;
  trim?: number;
}

/**
 * Family house / shop: iso box with a pitched hip roof, shadow, door and
 * windows on the two visible faces. (x, y) is the centre of the footprint.
 */
export function isoHouse(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  options: IsoBuildingOptions = {},
): void {
  const wallW = options.wallW ?? 44;
  const wallH = options.wallH ?? 34;
  const roofH = options.roofH ?? 22;
  const wall = options.wall ?? ISO_COLORS.wallCream;
  const wallSide = options.wallSide ?? ISO_COLORS.wallWarm;
  const roof = options.roof ?? ISO_COLORS.roofTerracotta;
  const roofSide = options.roofSide ?? ISO_COLORS.roofTerracottaDark;
  const trim = options.trim ?? ISO_COLORS.cream;
  const halfW = wallW / 2;
  const halfH = wallW / 4;
  const topY = y - wallH;

  isoShadow(g, x + 5, y + 4, halfW * 1.15, halfH * 0.7, 0.22);

  // Walls
  poly(
    g,
    [
      [x - halfW, topY],
      [x, topY + halfH],
      [x, y + halfH],
      [x - halfW, y],
    ],
    wall,
  );
  poly(
    g,
    [
      [x, topY + halfH],
      [x + halfW, topY],
      [x + halfW, y],
      [x, y + halfH],
    ],
    wallSide,
  );

  // Windows on both visible faces
  for (const win of options.windows ?? []) {
    const width = win.width ?? 9;
    const height = win.height ?? 10;
    const wx = win.offset;
    const wy = topY + halfH * 0.45 + win.y;
    const color = win.lit ? 0xffe29a : ISO_COLORS.wallBlue;
    if (win.side === "left") {
      poly(g, [
        [x - halfW + 4 + wx, wy],
        [x - halfW + 4 + wx + width, wy + width / 2],
        [x - halfW + 4 + wx + width, wy + width / 2 + height],
        [x - halfW + 4 + wx, wy + height],
      ], color);
      g.lineStyle(1.2, ISO_COLORS.outline, 0.35);
      g.strokeRect(x - halfW + 4 + wx, wy, width, height);
    } else {
      poly(g, [
        [x + halfW - 13 - wx, wy],
        [x + halfW - 13 - wx + width, wy - width / 2],
        [x + halfW - 13 - wx + width, wy - width / 2 + height],
        [x + halfW - 13 - wx, wy + height],
      ], color);
    }
  }

  if (options.door !== false) {
    poly(g, [
      [x - 5, y + halfH - 13],
      [x + 3, y + halfH - 9],
      [x + 3, y + halfH - 1],
      [x - 5, y + halfH - 5],
    ], ISO_COLORS.woodDark);
  }

  if (options.roofStyle === "flat") {
    isoDiamond(g, x, topY, halfW + 4, halfH + 2, roof);
    g.fillStyle(roofSide, 1);
    g.fillRect(x - halfW - 4, topY, (halfW + 4) * 2, 4);
    return;
  }

  // Hip roof: apex + four eaves, we draw the two camera-facing slopes.
  const apexY = topY - roofH;
  const eaveY = topY + 2;
  poly(g, [
    [x - halfW - 7, eaveY],
    [x, eaveY + halfH + 3],
    [x, apexY],
  ], roof);
  poly(g, [
    [x, eaveY + halfH + 3],
    [x + halfW + 7, eaveY],
    [x, apexY],
  ], roofSide);
  // Ridge highlight
  g.lineStyle(2, trim, 0.7);
  g.beginPath();
  g.moveTo(x, apexY + 2);
  g.lineTo(x, eaveY + halfH + 1);
  g.strokePath();
  // Eaves
  poly(g, [
    [x - halfW - 8, eaveY],
    [x, eaveY + halfH + 4],
    [x, eaveY + halfH + 8],
    [x - halfW - 8, eaveY + 4],
  ], roofSide);
  poly(g, [
    [x, eaveY + halfH + 4],
    [x + halfW + 8, eaveY],
    [x + halfW + 8, eaveY + 4],
    [x, eaveY + halfH + 8],
  ], roofSide);
}

/** Multi-storey shop/house with balcony, used to vary the skyline. */
export function isoTownHouse(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  options: { wall?: number; roof?: number; roofSide?: number; floors?: 2 | 3; awning?: number } = {},
): void {
  const floors = options.floors ?? 2;
  const wall = options.wall ?? ISO_COLORS.wallSand;
  const roof = options.roof ?? ISO_COLORS.roofBlue;
  const roofSide = options.roofSide ?? ISO_COLORS.roofBlueDark;
  const wallW = 46;
  const floorH = 26;
  const wallH = floorH * floors;
  const halfW = wallW / 2;
  const halfH = wallW / 4;
  const topY = y - wallH;

  isoShadow(g, x + 5, y + 4, halfW * 1.1, halfH * 0.72, 0.22);

  poly(g, [
    [x - halfW, topY],
    [x, topY + halfH],
    [x, y + halfH],
    [x - halfW, y],
  ], wall);
  poly(g, [
    [x, topY + halfH],
    [x + halfW, topY],
    [x + halfW, y],
    [x, y + halfH],
  ], ISO_COLORS.wallWarm);

  // Floor lines + window rows
  for (let floor = 0; floor < floors; floor += 1) {
    const baseY = y - floor * floorH;
    g.lineStyle(1.4, ISO_COLORS.outline, 0.22);
    g.beginPath();
    g.moveTo(x - halfW, baseY);
    g.lineTo(x, baseY + halfH);
    g.lineTo(x + halfW, baseY);
    g.strokePath();

    for (const slot of [-13, -3, 7]) {
      const wy = baseY - 15;
      poly(g, [
        [x - halfW + 6 + slot + 12, wy],
        [x - halfW + 6 + slot + 17, wy + 2.5],
        [x - halfW + 6 + slot + 17, wy + 10],
        [x - halfW + 6 + slot + 12, wy + 7.5],
      ], ISO_COLORS.wallBlue);
    }
    for (const slot of [-12, -2, 8]) {
      const wy = baseY - 22 - slot;
      poly(g, [
        [x + halfW - 20 - slot, wy],
        [x + halfW - 20 - slot + 5, wy - 2.5],
        [x + halfW - 20 - slot + 5, wy + 5],
        [x + halfW - 20 - slot, wy + 7.5],
      ], 0xffe9ad);
    }
  }

  if (options.awning != null) {
    poly(g, [
      [x - halfW, y - 8],
      [x, y - 8 + halfH],
      [x + halfW, y - 8],
      [x + halfW, y - 15],
      [x, y - 15 + halfH],
      [x - halfW, y - 15],
    ], options.awning);
  }

  // Flat roof with parapet
  isoDiamond(g, x, topY, halfW + 3, halfH + 1.5, roof);
  g.fillStyle(roofSide, 1);
  g.fillRect(x - halfW - 3, topY, (halfW + 3) * 2, 5);
  poly(g, [
    [x - halfW - 3, topY],
    [x, topY + halfH + 2],
    [x, topY + halfH + 6],
    [x - halfW - 3, topY + 4],
  ], roofSide);
  poly(g, [
    [x, topY + halfH + 2],
    [x + halfW + 3, topY],
    [x + halfW + 3, topY + 4],
    [x, topY + halfH + 6],
  ], roofSide);
}

/** School with a clock gable, flag and playground edge. */
export function isoSchool(g: Phaser.GameObjects.Graphics, x: number, y: number, scale = 1): void {
  const wallW = 88 * scale;
  const wallH = 44 * scale;
  const halfW = wallW / 2;
  const halfH = wallW / 4;
  const topY = y - wallH;

  isoShadow(g, x + 6, y + 4, halfW * 1.05, halfH * 0.8, 0.22);

  poly(g, [
    [x - halfW, topY],
    [x, topY + halfH],
    [x, y + halfH],
    [x - halfW, y],
  ], 0xfdeccb);
  poly(g, [
    [x, topY + halfH],
    [x + halfW, topY],
    [x + halfW, y],
    [x, y + halfH],
  ], 0xf2dcae);

  // Tall windows
  for (let i = 0; i < 4; i += 1) {
    const wx = -halfW + 14 + i * 20 * scale;
    poly(g, [
      [x + wx, topY + halfH * 0.4 + 4],
      [x + wx + 10 * scale, topY + halfH * 0.4 + 4 + 5],
      [x + wx + 10 * scale, topY + halfH * 0.4 + 26],
      [x + wx, topY + halfH * 0.4 + 21],
    ], ISO_COLORS.wallBlue);
    poly(g, [
      [x + halfW - 2 - 14 - i * 20 * scale, topY + halfH * 0.4 + 4 - i * 0],
      [x + halfW - 2 - 14 - i * 20 * scale + 10 * scale, topY + halfH * 0.4 + 4 - 5],
      [x + halfW - 2 - 14 - i * 20 * scale + 10 * scale, topY + halfH * 0.4 + 26 - 5],
      [x + halfW - 2 - 14 - i * 20 * scale, topY + halfH * 0.4 + 21],
    ], 0xffe9ad);
  }

  // Door
  poly(g, [
    [x - 9, y + halfH - 20],
    [x + 4, y + halfH - 12],
    [x + 4, y + halfH - 1],
    [x - 9, y + halfH - 9],
  ], ISO_COLORS.woodDark);

  // Gable roof with clock
  const roofH = 34 * scale;
  const apexY = topY - roofH;
  poly(g, [
    [x - halfW - 10 * scale, topY + 2],
    [x, topY + halfH + 4],
    [x, apexY],
  ], ISO_COLORS.roofBlue);
  poly(g, [
    [x, topY + halfH + 4],
    [x + halfW + 10 * scale, topY + 2],
    [x, apexY],
  ], ISO_COLORS.roofBlueDark);
  g.fillStyle(ISO_COLORS.cream, 1);
  g.fillCircle(x, apexY + 15 * scale, 6 * scale);
  g.lineStyle(1.6, ISO_COLORS.outline, 0.7);
  g.strokeCircle(x, apexY + 15 * scale, 6 * scale);
  g.beginPath();
  g.moveTo(x, apexY + 15 * scale);
  g.lineTo(x, apexY + 11 * scale);
  g.moveTo(x, apexY + 15 * scale);
  g.lineTo(x + 3 * scale, apexY + 15 * scale);
  g.strokePath();

  // Flag pole
  g.fillStyle(ISO_COLORS.outline, 1);
  g.fillRect(x + halfW - 10 * scale, y - wallH - roofH - 26 * scale, 3 * scale, 34 * scale);
  poly(g, [
    [x + halfW - 7 * scale, y - wallH - roofH - 26 * scale],
    [x + halfW + 16 * scale, y - wallH - roofH - 22 * scale],
    [x + halfW - 7 * scale, y - wallH - roofH - 14 * scale],
  ], ISO_COLORS.roofTerracotta);
}

/** Market stall: canopy on posts, crates and produce. */
export function isoMarketStall(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  options: { canopy?: number; canopyAlt?: number; scale?: number } = {},
): void {
  const s = options.scale ?? 1;
  const canopy = options.canopy ?? ISO_COLORS.kioskRed;
  const canopyAlt = options.canopyAlt ?? ISO_COLORS.cream;
  const w = 54 * s;
  const halfW = w / 2;
  const halfH = w / 4;
  const postH = 34 * s;

  isoShadow(g, x + 4, y + 4, halfW * 1.02, halfH * 0.7, 0.2);

  // Counter
  poly(g, [
    [x - halfW + 4, y - 18 * s],
    [x, y - 18 * s + halfH - 4],
    [x, y + halfH - 3],
    [x - halfW + 4, y - 3],
  ], ISO_COLORS.woodLight);
  poly(g, [
    [x, y - 18 * s + halfH - 4],
    [x + halfW - 4, y - 18 * s],
    [x + halfW - 4, y - 3],
    [x, y + halfH - 3],
  ], ISO_COLORS.woodDark);

  // Posts
  g.fillStyle(ISO_COLORS.woodDark, 1);
  g.fillRect(x - halfW + 3, y - postH - 6, 3, postH);
  g.fillRect(x + halfW - 6, y - postH - 6, 3, postH);
  g.fillRect(x - 2, y - postH + halfH - 8, 3, postH * 0.6);

  // Striped canopy
  const stripes = 6;
  for (let i = 0; i < stripes; i += 1) {
    const t0 = i / stripes;
    const t1 = (i + 1) / stripes;
    const x0 = x - halfW - 6 + w * t0;
    const x1 = x - halfW - 6 + w * t1;
    const color = i % 2 === 0 ? canopy : canopyAlt;
    poly(g, [
      [x0, y - postH - 8],
      [x1, y - postH - 8],
      [x1 + halfH * 0.55, y - postH + halfH * 0.55],
      [x0 + halfH * 0.55, y - postH + halfH * 0.55],
    ], color);
  }
  // Canopy valance
  poly(g, [
    [x - halfW - 6, y - postH - 8],
    [x + halfW + 6, y - postH - 8],
    [x + halfW + 6 + halfH * 0.55, y - postH + halfH * 0.55],
    [x - halfW - 6 + halfH * 0.55, y - postH + halfH * 0.55],
  ], canopy, 0.25);

  // Produce
  const produce = [ISO_COLORS.leafMid, ISO_COLORS.gold, ISO_COLORS.roofTerracotta];
  for (let i = 0; i < 3; i += 1) {
    g.fillStyle(produce[i], 1);
    g.fillCircle(x - 16 * s + i * 16 * s, y - 24 * s + 3, 5 * s);
  }
}

/** Winding river tile water with layered tones. */
export function isoWaterTile(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  elevation: number,
  variant: number,
): void {
  const top = y - elevation;
  isoDiamond(g, x, top, ISO.tileW / 2 - 0.5, ISO.tileH / 2 - 0.5, ISO_COLORS.waterDeep);
  isoDiamond(g, x, top + 2, ISO.tileW / 2 - 7, ISO.tileH / 2 - 3.5, ISO_COLORS.waterMid);
  if (variant % 3 === 0) {
    g.fillStyle(ISO_COLORS.waterLight, 0.55);
    g.fillEllipse(x - 8, top + 1, 16, 4);
  }
}

/** Wooden bridge that spans a river along the iso X axis. */
export function isoBridge(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  span = 96,
  depth = 34,
): void {
  const half = span / 2;
  const deckH = depth / 2;

  // Support shadow on the water
  g.fillStyle(ISO_COLORS.shadow, 0.2);
  g.fillEllipse(x, y + 6, span * 1.02, depth * 0.5);

  // Deck
  poly(g, [
    [x - half, y],
    [x, y + deckH],
    [x + half, y],
    [x, y - deckH],
  ], ISO_COLORS.woodLight);

  // Planks
  g.lineStyle(1.4, ISO_COLORS.woodDark, 0.5);
  for (let i = 1; i < 8; i += 1) {
    const t = i / 8;
    g.beginPath();
    g.moveTo(x - half + span * t, y + depth / 2 * (1 - Math.abs(2 * t - 1)) * 0.9);
    g.lineTo(x - half + span * t, y - depth / 2 * (1 - Math.abs(2 * t - 1)) * 0.9 + depth * (Math.abs(2 * t - 1)) * 0.9);
    g.strokePath();
  }

  // Side rails (front edge)
  poly(g, [
    [x - half, y],
    [x, y + deckH],
    [x, y + deckH + 4],
    [x - half, y + 4],
  ], ISO_COLORS.woodDark, 0.9);
  poly(g, [
    [x, y - deckH],
    [x + half, y],
    [x + half, y + 4],
    [x, y - deckH + 4],
  ], ISO_COLORS.wood, 0.9);

  // Posts
  for (const t of [0.04, 0.96]) {
    const px = x - half + span * t;
    const py = y + (t < 0.5 ? depth / 2 * (1 - Math.abs(2 * t - 1)) : -depth / 2 * (1 - Math.abs(2 * t - 1)));
    g.fillStyle(ISO_COLORS.woodDark, 1);
    g.fillRect(px - 2, py - 20, 4, 22);
    g.fillStyle(ISO_COLORS.woodLight, 1);
    g.fillRect(px - 3, py - 22, 6, 3);
  }
}

/** Broadleaf / pine / palm tree with layered canopy and contact shadow. */
export function isoTree(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  scale = 1,
  variant: "round" | "pine" | "palm" | "bush" = "round",
  tint?: number,
): void {
  const leafMid = tint ?? ISO_COLORS.leafMid;
  if (variant === "bush") {
    isoShadow(g, x, y + 2, 15 * scale, 6 * scale, 0.18);
    g.fillStyle(ISO_COLORS.leafDark, 1);
    g.fillEllipse(x, y - 10 * scale, 30 * scale, 22 * scale);
    g.fillStyle(leafMid, 1);
    g.fillEllipse(x - 4 * scale, y - 14 * scale, 20 * scale, 15 * scale);
    g.fillStyle(ISO_COLORS.leafLight, 0.9);
    g.fillEllipse(x - 7 * scale, y - 17 * scale, 9 * scale, 6 * scale);
    return;
  }

  isoShadow(g, x + 3, y + 2, 17 * scale, 7 * scale, 0.2);

  if (variant === "palm") {
    g.fillStyle(ISO_COLORS.trunk, 1);
    g.beginPath();
    g.moveTo(x - 3 * scale, y);
    g.lineTo(x + 4 * scale, y - 40 * scale);
    g.lineTo(x + 8 * scale, y - 40 * scale);
    g.lineTo(x + 2 * scale, y);
    g.closePath();
    g.fillPath();
    g.lineStyle(1, ISO_COLORS.trunkDark, 0.5);
    for (let i = 1; i < 5; i += 1) {
      g.beginPath();
      g.moveTo(x - 2 * scale + i * 0.6 * scale, y - 8 * i * scale);
      g.lineTo(x + 2 * scale + i * 0.6 * scale, y - 8 * i * scale);
      g.strokePath();
    }
    const crownY = y - 42 * scale;
    g.fillStyle(ISO_COLORS.palm, 1);
    for (let i = 0; i < 6; i += 1) {
      const angle = (Math.PI * 2 * i) / 6 + 0.3;
      const cx = x + Math.cos(angle) * 15 * scale;
      const cy = crownY + Math.sin(angle) * 7 * scale;
      g.fillEllipse(cx, cy, 26 * scale, 10 * scale);
    }
    g.fillStyle(ISO_COLORS.leafDark, 1);
    g.fillCircle(x, crownY, 5 * scale);
    return;
  }

  g.fillStyle(ISO_COLORS.trunk, 1);
  g.fillRect(x - 3.5 * scale, y - 22 * scale, 7 * scale, 22 * scale);
  g.fillStyle(ISO_COLORS.trunkDark, 1);
  g.fillRect(x + 1 * scale, y - 22 * scale, 2.5 * scale, 22 * scale);

  if (variant === "pine") {
    for (let layer = 0; layer < 3; layer += 1) {
      const baseY = y - 20 * scale - layer * 15 * scale;
      const w = (34 - layer * 7) * scale;
      const h = 26 * scale;
      g.fillStyle(layer === 2 ? ISO_COLORS.leafMid : ISO_COLORS.leafDark, 1);
      g.beginPath();
      g.moveTo(x, baseY - h);
      g.lineTo(x + w / 2, baseY);
      g.lineTo(x - w / 2, baseY);
      g.closePath();
      g.fillPath();
      g.fillStyle(ISO_COLORS.leafMid, layer === 2 ? 0.55 : 0.35);
      g.beginPath();
      g.moveTo(x, baseY - h);
      g.lineTo(x + w / 2, baseY);
      g.lineTo(x + w * 0.1, baseY);
      g.closePath();
      g.fillPath();
    }
    return;
  }

  // Rounded layered canopy
  g.fillStyle(ISO_COLORS.leafDeep, 1);
  g.fillEllipse(x, y - 40 * scale, 46 * scale, 34 * scale);
  g.fillStyle(ISO_COLORS.leafDark, 1);
  g.fillEllipse(x - 8 * scale, y - 44 * scale, 36 * scale, 28 * scale);
  g.fillStyle(leafMid, 1);
  g.fillEllipse(x - 10 * scale, y - 48 * scale, 28 * scale, 22 * scale);
  g.fillStyle(ISO_COLORS.leafLight, 0.95);
  g.fillEllipse(x - 13 * scale, y - 51 * scale, 14 * scale, 9 * scale);
}

export function isoRock(g: Phaser.GameObjects.Graphics, x: number, y: number, scale = 1): void {
  isoShadow(g, x + 2, y + 1, 11 * scale, 4.5 * scale, 0.2);
  g.fillStyle(ISO_COLORS.rockDark, 1);
  g.fillEllipse(x, y - 4 * scale, 20 * scale, 13 * scale);
  g.fillStyle(ISO_COLORS.rock, 1);
  g.fillEllipse(x - 2 * scale, y - 7 * scale, 15 * scale, 9 * scale);
  g.fillStyle(0xffffff, 0.28);
  g.fillEllipse(x - 4 * scale, y - 9 * scale, 7 * scale, 4 * scale);
}

export function isoFlowers(g: Phaser.GameObjects.Graphics, x: number, y: number, seed = 1): void {
  const palette = [0xf2a9c0, 0xffe07a, 0xf6f2ff, 0xe98c7a];
  for (let i = 0; i < 7; i += 1) {
    const dx = Math.sin(seed * 3.1 + i * 1.7) * 14;
    const dy = Math.cos(seed * 2.3 + i * 2.1) * 6;
    g.fillStyle(ISO_COLORS.leafDark, 0.9);
    g.fillRect(x + dx, y + dy - 3, 1.4, 4);
    g.fillStyle(palette[i % palette.length], 1);
    g.fillCircle(x + dx, y + dy - 4, 2.2);
  }
}

export function isoGrassTufts(g: Phaser.GameObjects.Graphics, x: number, y: number, seed = 1): void {
  for (let i = 0; i < 4; i += 1) {
    const dx = Math.sin(seed + i * 2.2) * 10;
    const dy = Math.cos(seed * 1.7 + i * 1.9) * 4;
    g.lineStyle(1.6, ISO_COLORS.grassShade, 0.55);
    g.beginPath();
    g.moveTo(x + dx, y + dy);
    g.lineTo(x + dx - 2, y + dy - 6);
    g.moveTo(x + dx + 2, y + dy);
    g.lineTo(x + dx + 3, y + dy - 5);
    g.strokePath();
  }
}

/** Solar panel array, aligned to the iso plane. */
export function isoSolarPanels(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  columns = 3,
  rows = 2,
  scale = 1,
): void {
  const panelW = 30 * scale;
  const panelH = 20 * scale;
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < columns; col += 1) {
      const px = x + (col - (columns - 1) / 2) * (panelW * 0.78) + (row % 2) * 4;
      const py = y + (row - (rows - 1) / 2) * (panelH * 0.55) + (col % 2) * 2;
      g.fillStyle(ISO_COLORS.woodDark, 1);
      g.fillRect(px - 1.5, py - 10 * scale, 3, 12 * scale);
      poly(g, [
        [px - panelW / 2, py - 6 * scale],
        [px + 2, py - 6 * scale + panelW / 4],
        [px + panelW / 2, py - 6 * scale],
        [px, py - 6 * scale - panelW / 4],
      ], ISO_COLORS.solar);
      poly(g, [
        [px - panelW / 2 + 3, py - 8 * scale],
        [px, py - 8 * scale - panelW / 4 + 2],
        [px + panelW / 2 - 3, py - 8 * scale],
        [px, py - 8 * scale + panelW / 4 - 2],
      ], ISO_COLORS.solarLight, 0.55);
    }
  }
}

/** Water treatment tanks (cylinders) with pipes. */
export function isoWaterTanks(g: Phaser.GameObjects.Graphics, x: number, y: number, scale = 1): void {
  isoShadow(g, x + 4, y + 2, 40 * scale, 14 * scale, 0.2);
  isoCylinder(g, x - 16 * scale, y, 14 * scale, 24 * scale, ISO_COLORS.waterTankDark, ISO_COLORS.waterTank);
  isoCylinder(g, x + 14 * scale, y + 6 * scale, 12 * scale, 20 * scale, ISO_COLORS.waterTankDark, ISO_COLORS.waterTank);
  g.fillStyle(ISO_COLORS.treatmentWater, 1);
  g.fillEllipse(x - 16 * scale, y - 24 * scale, 24 * scale, 10 * scale);
  g.fillEllipse(x + 14 * scale, y - 14 * scale, 20 * scale, 8 * scale);
  g.fillStyle(ISO_COLORS.woodDark, 1);
  g.fillRect(x - 2 * scale, y - 12 * scale, 18 * scale, 4 * scale);
  g.fillStyle(ISO_COLORS.paper, 1);
  g.fillRect(x - 18 * scale, y - 34 * scale, 4 * scale, 12 * scale);
}

/** Bench for parks / community plaza. */
export function isoBench(g: Phaser.GameObjects.Graphics, x: number, y: number, scale = 1): void {
  isoShadow(g, x, y + 1, 14 * scale, 5 * scale, 0.16);
  poly(g, [
    [x - 16 * scale, y - 6 * scale],
    [x, y - 2 * scale],
    [x + 16 * scale, y - 6 * scale],
    [x, y - 10 * scale],
  ], ISO_COLORS.woodLight);
  g.fillStyle(ISO_COLORS.woodDark, 1);
  g.fillRect(x - 14 * scale, y - 4 * scale, 2.5 * scale, 6 * scale);
  g.fillRect(x + 12 * scale, y - 4 * scale, 2.5 * scale, 6 * scale);
  g.fillStyle(ISO_COLORS.wood, 1);
  g.fillRect(x - 15 * scale, y - 15 * scale, 30 * scale, 3 * scale);
}

/** Public information board used in the education district. */
export function isoInfoBoard(g: Phaser.GameObjects.Graphics, x: number, y: number, scale = 1): void {
  isoShadow(g, x + 1, y + 1, 17 * scale, 6 * scale, 0.18);
  g.fillStyle(ISO_COLORS.woodDark, 1);
  g.fillRect(x - 13 * scale, y - 26 * scale, 3 * scale, 26 * scale);
  g.fillRect(x + 10 * scale, y - 26 * scale, 3 * scale, 26 * scale);
  poly(g, [
    [x - 17 * scale, y - 33 * scale],
    [x, y - 28 * scale],
    [x + 17 * scale, y - 33 * scale],
    [x + 17 * scale, y - 46 * scale],
    [x, y - 41 * scale],
    [x - 17 * scale, y - 46 * scale],
  ], ISO_COLORS.woodLight);
  poly(g, [
    [x - 14 * scale, y - 35 * scale],
    [x, y - 31 * scale],
    [x + 14 * scale, y - 35 * scale],
    [x + 14 * scale, y - 43 * scale],
    [x, y - 39 * scale],
    [x - 14 * scale, y - 43 * scale],
  ], ISO_COLORS.cream);
  g.fillStyle(ISO_COLORS.ecoGreen, 1);
  g.fillCircle(x - 6 * scale, y - 39 * scale, 3 * scale);
  g.fillStyle(ISO_COLORS.gold, 1);
  g.fillCircle(x, y - 40 * scale, 3 * scale);
  g.fillStyle(ISO_COLORS.waterMid, 1);
  g.fillCircle(x + 6 * scale, y - 41 * scale, 3 * scale);
}

/** Waste pile evidence object. */
export function isoWastePile(g: Phaser.GameObjects.Graphics, x: number, y: number, scale = 1): void {
  isoShadow(g, x + 2, y + 1, 17 * scale, 6 * scale, 0.2);
  g.fillStyle(ISO_COLORS.trashDark, 1);
  g.fillEllipse(x, y - 5 * scale, 30 * scale, 14 * scale);
  g.fillStyle(ISO_COLORS.trash, 1);
  g.fillEllipse(x - 5 * scale, y - 8 * scale, 20 * scale, 10 * scale);
  g.fillStyle(0xd8cfae, 1);
  poly(g, [
    [x + 3 * scale, y - 11 * scale],
    [x + 11 * scale, y - 13 * scale],
    [x + 12 * scale, y - 6 * scale],
    [x + 4 * scale, y - 5 * scale],
  ], 0xe6ddc0);
  g.fillStyle(ISO_COLORS.danger, 1);
  g.fillCircle(x - 9 * scale, y - 9 * scale, 3.4 * scale);
  g.fillStyle(0x7fb3df, 1);
  g.fillCircle(x + 1 * scale, y - 12 * scale, 2.6 * scale);
}

/** Decorative barrel/crate cluster. */
export function isoBarrels(g: Phaser.GameObjects.Graphics, x: number, y: number, scale = 1): void {
  isoShadow(g, x + 1, y + 1, 14 * scale, 5 * scale, 0.16);
  isoCylinder(g, x - 6 * scale, y, 6 * scale, 12 * scale, ISO_COLORS.woodDark, ISO_COLORS.woodLight, 3 * scale);
  isoCylinder(g, x + 6 * scale, y + 2 * scale, 5 * scale, 10 * scale, ISO_COLORS.woodDark, ISO_COLORS.woodLight, 2.5 * scale);
}

/** Street lamp with a warm glow. */
export function isoStreetLamp(g: Phaser.GameObjects.Graphics, x: number, y: number, scale = 1): void {
  isoShadow(g, x, y + 1, 6 * scale, 2.5 * scale, 0.18);
  g.fillStyle(ISO_COLORS.outline, 1);
  g.fillRect(x - 1.5 * scale, y - 34 * scale, 3 * scale, 34 * scale);
  g.fillStyle(ISO_COLORS.gold, 1);
  g.fillCircle(x, y - 36 * scale, 3.4 * scale);
  g.fillStyle(ISO_COLORS.gold, 0.22);
  g.fillCircle(x, y - 36 * scale, 8 * scale);
}

/**
 * Character sprite built from layered vector parts.
 *
 * Direction changes the head/face and limb arrangement; `phase` drives a
 * two-frame walk cycle and `bob` lifts the whole body. This is a real animated
 * character, not a scaled rectangle.
 */
export function isoCharacter(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  options: {
    direction?: "down" | "up" | "left" | "right";
    phase?: number;
    moving?: boolean;
    scale?: number;
    shirt?: number;
    shirtDark?: number;
    pants?: number;
    skin?: number;
    hair?: number;
    hat?: number | null;
    backpack?: number | null;
  } = {},
): void {
  const s = options.scale ?? 1;
  const dir = options.direction ?? "down";
  const moving = options.moving ?? false;
  const phase = options.phase ?? 0;
  const swing = moving ? Math.sin(phase) : 0;
  const bob = moving ? Math.abs(Math.sin(phase)) * 1.6 * s : Math.sin(phase * 0.4) * 0.7 * s;
  const shirt = options.shirt ?? ISO_COLORS.playerShirt;
  const shirtDark = options.shirtDark ?? ISO_COLORS.playerShirtDark;
  const pants = options.pants ?? ISO_COLORS.playerPants;
  const skin = options.skin ?? ISO_COLORS.skin;
  const hair = options.hair ?? ISO_COLORS.hairDark;
  const baseY = y - bob;

  isoShadow(g, x + 2, y + 1, 11 * s, 4.5 * s, 0.24);

  const legOffset = swing * 3.4 * s;
  // Legs
  g.fillStyle(pants, 1);
  g.fillRoundedRect(x - 6.4 * s + legOffset, baseY - 14 * s, 5.4 * s, 14 * s, 2.4 * s);
  g.fillRoundedRect(x + 1 * s - legOffset, baseY - 14 * s, 5.4 * s, 14 * s, 2.4 * s);
  // Shoes
  g.fillStyle(ISO_COLORS.ink, 0.92);
  g.fillRoundedRect(x - 6.8 * s + legOffset, baseY - 3 * s, 6.2 * s, 3.2 * s, 1.4 * s);
  g.fillRoundedRect(x + 0.6 * s - legOffset, baseY - 3 * s, 6.2 * s, 3.2 * s, 1.4 * s);

  // Backpack
  if (options.backpack != null) {
    g.fillStyle(options.backpack, 1);
    if (dir === "up") {
      g.fillRoundedRect(x - 9 * s, baseY - 32 * s, 18 * s, 17 * s, 5 * s);
    } else if (dir !== "down") {
      g.fillRoundedRect(x + (dir === "left" ? 6 : -12) * s, baseY - 29 * s, 7 * s, 15 * s, 3 * s);
    } else {
      g.fillRoundedRect(x - 4 * s, baseY - 30 * s, 8 * s, 16 * s, 3 * s);
    }
  }

  // Torso
  g.fillStyle(shirt, 1);
  g.fillRoundedRect(x - 9 * s, baseY - 31 * s, 18 * s, 18 * s, 6 * s);
  g.fillStyle(shirtDark, 1);
  if (dir === "left" || dir === "right") {
    g.fillRoundedRect(x + (dir === "left" ? 4 : -9) * s, baseY - 30 * s, 5 * s, 16 * s, 3 * s);
  } else {
    g.fillRoundedRect(x - 9 * s, baseY - 30 * s, 18 * s, 3.4 * s, 1.7 * s);
  }

  // Arms
  const armSwing = swing * 3 * s;
  g.fillStyle(shirt, 1);
  if (dir === "left") {
    g.fillRoundedRect(x - 12 * s, baseY - 29 * s + armSwing, 5 * s, 14 * s, 2.4 * s);
  } else if (dir === "right") {
    g.fillRoundedRect(x + 7 * s, baseY - 29 * s - armSwing, 5 * s, 14 * s, 2.4 * s);
  } else {
    g.fillRoundedRect(x - 12.5 * s, baseY - 29 * s + armSwing, 4.6 * s, 14 * s, 2.2 * s);
    g.fillRoundedRect(x + 8 * s, baseY - 29 * s - armSwing, 4.6 * s, 14 * s, 2.2 * s);
  }
  g.fillStyle(skin, 1);
  if (dir === "left") {
    g.fillCircle(x - 9.5 * s, baseY - 14 * s + armSwing, 2.6 * s);
  } else if (dir === "right") {
    g.fillCircle(x + 9.5 * s, baseY - 14 * s - armSwing, 2.6 * s);
  } else {
    g.fillCircle(x - 10.2 * s, baseY - 14 * s + armSwing, 2.6 * s);
    g.fillCircle(x + 10.2 * s, baseY - 14 * s - armSwing, 2.6 * s);
  }

  // Neck + head
  const headX = x + (dir === "left" ? -1.4 : dir === "right" ? 1.4 : 0) * s;
  const headY = baseY - 40 * s;
  g.fillStyle(skin, 1);
  g.fillCircle(headX, headY, 8.6 * s);

  // Hair by direction
  g.fillStyle(hair, 1);
  if (dir === "up") {
    g.fillCircle(headX, headY - 1.2 * s, 8.8 * s);
  } else if (dir === "left") {
    g.fillEllipse(headX - 1 * s, headY - 4.6 * s, 17 * s, 9.4 * s);
    g.fillEllipse(headX - 7 * s, headY - 0.6 * s, 7 * s, 10 * s);
  } else if (dir === "right") {
    g.fillEllipse(headX + 1 * s, headY - 4.6 * s, 17 * s, 9.4 * s);
    g.fillEllipse(headX + 7 * s, headY - 0.6 * s, 7 * s, 10 * s);
  } else {
    g.fillEllipse(headX, headY - 4.2 * s, 18 * s, 10 * s);
    g.fillEllipse(headX - 7.4 * s, headY, 4.4 * s, 7 * s);
    g.fillEllipse(headX + 7.4 * s, headY, 4.4 * s, 7 * s);
  }

  // Face
  if (dir !== "up") {
    g.fillStyle(ISO_COLORS.ink, 0.9);
    if (dir === "down") {
      g.fillCircle(headX - 3.1 * s, headY + 1 * s, 1.35 * s);
      g.fillCircle(headX + 3.1 * s, headY + 1 * s, 1.35 * s);
      g.fillStyle(ISO_COLORS.skinDark, 0.5);
      g.fillEllipse(headX - 5.4 * s, headY + 3.4 * s, 3.2 * s, 2 * s);
      g.fillEllipse(headX + 5.4 * s, headY + 3.4 * s, 3.2 * s, 2 * s);
    } else {
      const fx = dir === "left" ? -3.4 : 3.4;
      g.fillCircle(headX + fx * s, headY + 1.2 * s, 1.35 * s);
      g.fillStyle(ISO_COLORS.skinDark, 0.45);
      g.fillEllipse(headX + fx * 1.4 * s, headY + 3.6 * s, 3 * s, 1.8 * s);
    }
  }

  // Straw hat (optional)
  if (options.hat != null) {
    g.fillStyle(options.hat, 1);
    g.fillEllipse(headX, headY - 7.4 * s, 24 * s, 8 * s);
    g.fillRoundedRect(headX - 7 * s, headY - 14 * s, 14 * s, 8 * s, 3 * s);
    g.fillStyle(ISO_COLORS.woodDark, 0.8);
    g.fillRect(headX - 7 * s, headY - 10.5 * s, 14 * s, 2 * s);
  }
}

/** ECO companion: small leaf robot with glowing eyes. */
export function isoEco(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  scale = 1,
  blink = false,
  bob = 0,
): void {
  const s = scale;
  const baseY = y - bob;
  isoShadow(g, x + 1, y + 1, 9 * s, 3.6 * s, 0.24);
  g.fillStyle(ISO_COLORS.ecoGreen, 1);
  g.fillRoundedRect(x - 8 * s, baseY - 11 * s, 16 * s, 11 * s, 4.5 * s);
  g.fillStyle(ISO_COLORS.paper, 1);
  g.fillEllipse(x, baseY - 20 * s, 20 * s, 17 * s);
  g.fillStyle(ISO_COLORS.ecoDark, 1);
  g.fillEllipse(x, baseY - 20 * s, 14 * s, 11.4 * s);
  if (!blink) {
    g.fillStyle(ISO_COLORS.paper, 1);
    g.fillCircle(x - 3.2 * s, baseY - 21 * s, 1.7 * s);
    g.fillCircle(x + 3.2 * s, baseY - 21 * s, 1.7 * s);
  } else {
    g.lineStyle(1.3 * s, ISO_COLORS.paper, 1);
    g.beginPath();
    g.moveTo(x - 4.6 * s, baseY - 21 * s);
    g.lineTo(x - 1.8 * s, baseY - 21 * s);
    g.moveTo(x + 1.8 * s, baseY - 21 * s);
    g.lineTo(x + 4.6 * s, baseY - 21 * s);
    g.strokePath();
  }
  g.fillStyle(ISO_COLORS.gold, 1);
  g.fillCircle(x - 5 * s, baseY - 18 * s, 1.4 * s);
  g.fillCircle(x + 5 * s, baseY - 18 * s, 1.4 * s);
  g.fillStyle(ISO_COLORS.ecoLight, 1);
  g.fillEllipse(x + 5 * s, baseY - 32 * s, 11 * s, 6 * s);
  g.fillStyle(ISO_COLORS.leafMid, 1);
  g.fillEllipse(x - 3 * s, baseY - 30 * s, 8 * s, 5 * s);
}

/** Interaction marker ring drawn on the ground under a hotspot. */
export function isoGroundRing(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  radiusX: number,
  color: number,
  alpha = 0.9,
  lineWidth = 2.4,
): void {
  g.lineStyle(lineWidth, color, alpha);
  g.strokeEllipse(x, y, radiusX * 2, radiusX);
}

/** Floating rounded label chip with pointer, drawn into a Graphics object. */
export function isoLabelChip(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  fill: number,
  border: number,
  alpha = 0.95,
): void {
  g.fillStyle(fill, alpha);
  g.fillRoundedRect(x - width / 2, y - height / 2, width, height, height / 2);
  g.lineStyle(2, border, 0.9);
  g.strokeRoundedRect(x - width / 2, y - height / 2, width, height, height / 2);
}