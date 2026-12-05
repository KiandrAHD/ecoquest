import type Phaser from "phaser";
import type { DistrictId } from "@/types";
import {
  ISO,
  ISO_COLORS,
  isoBarrels,
  isoBench,
  isoBlock,
  isoBridge,
  isoEco,
  isoFlowers,
  isoGrassTufts,
  isoHouse,
  isoInfoBoard,
  isoMarketStall,
  isoRock,
  isoSchool,
  isoShadow,
  isoSolarPanels,
  isoStreetLamp,
  isoTownHouse,
  isoTree,
  isoToScreen,
  isoWastePile,
  isoWaterTanks,
  isoWaterTile,
  isoCylinder,
  poly,
} from "@/game/art/iso";

/**
 * Nusantara Valley — a true isometric tile map.
 *
 * 40 × 40 tile grid, 64 × 32 tiles, 15 px elevation steps. The island is
 * generated deterministically (coastline wobble + height rings), the river is
 * carved along a winding polyline, roads are baked into the ground, and every
 * district is built from volumetric props placed on tile coordinates. Nothing
 * is positioned by hand-tuned screen percentages any more.
 */

import {
  BRIDGES,
  DISTRICT_SPECS,
  RIVER_PATH,
  ROADS,
  VALLEY_GRID,
  VALLEY_ORIGIN,
  distanceToPolyline,
  islandField,
  targetHeight,
} from "@/game/art/valleyGeography";

export {
  BRIDGES,
  DISTRICT_SPECS,
  RIVER_PATH,
  ROADS,
  VALLEY_GRID,
  VALLEY_ORIGIN,
  VALLEY_SIZE,
} from "@/game/art/valleyGeography";

export interface MapTile {
  gx: number;
  gy: number;
  land: boolean;
  water: boolean;
  beach: boolean;
  road: boolean;
  height: number;
}

export interface ValleyMap {
  tiles: MapTile[][];
  origin: { x: number; y: number };
  project: (gx: number, gy: number) => { x: number; y: number };
  groundAt: (gx: number, gy: number) => { x: number; y: number };
}

export function buildValleyMap(): ValleyMap {
  const tiles: MapTile[][] = [];
  for (let gy = 0; gy < VALLEY_GRID.rows; gy += 1) {
    const row: MapTile[] = [];
    for (let gx = 0; gx < VALLEY_GRID.cols; gx += 1) {
      const field = islandField(gx, gy);
      const land = field < 1;
      const riverDistance = distanceToPolyline(gx, gy, RIVER_PATH);
      const water = land && riverDistance < 1.28;
      const road =
        land &&
        !water &&
        ROADS.some((path) => distanceToPolyline(gx, gy, path) < 0.62);
      const height = land ? (water ? 0 : targetHeight(gx, gy, field)) : 0;
      const beach = land && !water && field > 0.9 && !road;
      row.push({ gx, gy, land, water, beach, road, height });
    }
    tiles.push(row);
  }

  const origin = { x: VALLEY_ORIGIN.x, y: VALLEY_ORIGIN.y };
  const project = (gx: number, gy: number) => isoToScreen(gx, gy, origin);
  const groundAt = (gx: number, gy: number) => {
    const tile = tiles[Math.round(gy)]?.[Math.round(gx)];
    const elevation = (tile?.height ?? 0) * ISO.elevationStep;
    return isoToScreen(gx, gy, origin, elevation);
  };

  return { tiles, origin, project, groundAt };
}

export interface MapBounds {
  x: number;
  y: number;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
  right: number;
  bottom: number;
}

/**
 * Actual visible island bounds in world space.
 *
 * The camera must frame the island, not `VALLEY_SIZE`, because the latter also
 * contains the sky/atmosphere margin. Bounds include tile diamonds, cliff
 * thickness, district props and (optionally) their floating labels so an
 * initial fit never clips a landmark.
 */
export function getValleyContentBounds(
  map: ValleyMap,
  options: { includeLabels?: boolean } = {},
): MapBounds {
  const includeLabels = options.includeLabels ?? true;
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;

  for (const row of map.tiles) {
    for (const tile of row) {
      if (!tile.land) continue;
      const p = map.project(tile.gx, tile.gy);
      const elevation = tile.height * ISO.elevationStep;
      const thickness = tile.beach ? ISO.tileThickness + 12 : ISO.tileThickness;
      minX = Math.min(minX, p.x - ISO.tileW / 2);
      maxX = Math.max(maxX, p.x + ISO.tileW / 2);
      minY = Math.min(minY, p.y - elevation - ISO.tileH / 2);
      maxY = Math.max(maxY, p.y - elevation + ISO.tileH / 2 + thickness);
    }
  }

  if (includeLabels) {
    for (const anchor of getDistrictAnchors(map)) {
      minX = Math.min(minX, anchor.x - anchor.hitWidth / 2);
      maxX = Math.max(maxX, anchor.x + anchor.hitWidth / 2);
      minY = Math.min(minY, anchor.y - anchor.hitHeight * 0.66 - 30);
      maxY = Math.max(maxY, anchor.y + 24);
    }
  }

  const paddingX = 34;
  const paddingY = 26;
  minX -= paddingX;
  maxX += paddingX;
  minY -= paddingY;
  maxY += paddingY;

  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY,
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
    right: maxX,
    bottom: maxY,
  };
}

/** Paints every ground tile, water tile, river bank and road in painter order. */
export function paintValleyTerrain(g: Phaser.GameObjects.Graphics, map: ValleyMap): void {
  // Distant haze shadow under the floating island gives the world volume.
  const islandCenter = map.project(19.5, 19.5);
  g.fillStyle(0x2b5740, 0.09);
  g.fillEllipse(islandCenter.x, islandCenter.y + 210, 1700, 300);

  const order: MapTile[] = [];
  for (const row of map.tiles) order.push(...row);
  order.sort((a, b) => a.gx + a.gy - (b.gx + b.gy) || a.gx - b.gx);

  for (const tile of order) {
    const p = map.project(tile.gx, tile.gy);
    if (tile.land) {
      if (tile.water) {
        isoWaterTile(g, p.x, p.y, 0, tile.gx + tile.gy);
        continue;
      }
      const elevation = tile.height * ISO.elevationStep;
      const coast = tile.beach;
      const topColor = coast
        ? ISO_COLORS.sand
        : tile.road
          ? ISO_COLORS.path
          : tile.height >= 3
            ? ISO_COLORS.grassHigh
            : tile.height === 2
              ? (tile.gx + tile.gy) % 2 === 0
                ? ISO_COLORS.grassTop
                : ISO_COLORS.grassTopAlt
              : ISO_COLORS.grassLow;
      const thickness = coast ? ISO.tileThickness + 12 : ISO.tileThickness;
      isoBlock(
        g,
        p.x,
        p.y,
        topColor,
        elevation,
        thickness,
        coast
          ? { left: ISO_COLORS.sandDark, right: ISO_COLORS.soil }
          : { left: ISO_COLORS.soil, right: ISO_COLORS.soilDark },
      );

      // Road edge stitching.
      if (tile.road) {
        g.lineStyle(1.2, ISO_COLORS.pathEdge, 0.5);
        g.strokeEllipse(p.x, p.y - elevation, ISO.tileW * 0.52, ISO.tileH * 0.52);
      }
    } else {
      // Open sky beyond the island edge: soft cloud sea instead of empty void.
      g.fillStyle(0xffffff, 0.4);
      g.fillEllipse(p.x, p.y + 40, ISO.tileW * 1.1, ISO.tileH * 0.75);
    }
  }

  // River bank foam where water meets land.
  for (const tile of order) {
    if (!tile.water) continue;
    const p = map.project(tile.gx, tile.gy);
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ] as const) {
      const neighbor = map.tiles[tile.gy + dy]?.[tile.gx + dx];
      if (neighbor?.land && !neighbor.water) {
        g.lineStyle(3, ISO_COLORS.waterFoam, 0.55);
        g.beginPath();
        g.moveTo(p.x + (neighbor.gx - tile.gx) * ISO.tileW * 0.5, p.y - 2 + (neighbor.gy - tile.gy) * ISO.tileH * 0.5);
        g.lineTo(p.x + (neighbor.gx - tile.gx) * ISO.tileW * 0.1, p.y + 6 + (neighbor.gy - tile.gy) * ISO.tileH * 0.1);
        g.strokePath();
      }
    }
  }
}

/** Water cells used by the animated shine layer. */
export function collectWaterTiles(map: ValleyMap): Array<{ x: number; y: number; phase: number }> {
  const cells: Array<{ x: number; y: number; phase: number }> = [];
  for (const row of map.tiles) {
    for (const tile of row) {
      if (!tile.water) continue;
      const p = map.project(tile.gx, tile.gy);
      cells.push({ x: p.x, y: p.y, phase: (tile.gx * 2.1 + tile.gy * 3.7) % (Math.PI * 2) });
    }
  }
  return cells;
}

export interface DistrictAnchor {
  id: DistrictId;
  name: string;
  /** Screen position of the district's main landmark baseline. */
  x: number;
  y: number;
  /** Camera focus target. */
  focusX: number;
  focusY: number;
  accent: number;
  hitWidth: number;
  hitHeight: number;
}

export function getDistrictAnchors(map: ValleyMap): DistrictAnchor[] {
  return DISTRICT_SPECS.map((spec) => {
    const p = map.groundAt(spec.gx, spec.gy);
    return {
      id: spec.id,
      name: spec.name,
      x: p.x,
      y: p.y,
      focusX: p.x,
      focusY: p.y + spec.focusOffsetY,
      accent: spec.accent,
      hitWidth: spec.hitWidth,
      hitHeight: spec.hitHeight,
    };
  });
}

/**
 * Physical landmark cluster per district.
 *
 * Every prop is authored on tile coordinates inside the district footprint and
 * published as an ordered list, so the world map paints the cluster behind the
 * depth-sorted layer (trees can overlap rooflines) while the static landing
 * preview paints the very same list.
 */
export interface DistrictProp {
  gx: number;
  gy: number;
  /** Extra baseline offset so a prop can sit slightly behind another. */
  depthOffset?: number;
  /** Camera-facing badge published for the landing preview. */
  icon?: DistrictId | "bridge" | "tree" | "water";
  draw: (g: Phaser.GameObjects.Graphics, x: number, y: number) => void;
}

const house = (
  options: Parameters<typeof isoHouse>[3] = {},
): DistrictProp["draw"] => (g, x, y) => isoHouse(g, x, y, options);
const tree =
  (scale: number, variant: "round" | "pine" | "palm" | "bush" = "round"): DistrictProp["draw"] =>
  (g, x, y) =>
    isoTree(g, x, y, scale, variant);
const bench = (scale = 1): DistrictProp["draw"] => (g, x, y) => isoBench(g, x, y, scale);
const flowers = (seed: number): DistrictProp["draw"] => (g, x, y) => isoFlowers(g, x, y, seed);
const lamp = (scale = 1.15): DistrictProp["draw"] => (g, x, y) => isoStreetLamp(g, x, y, scale);
const board = (scale = 1.3): DistrictProp["draw"] => (g, x, y) => isoInfoBoard(g, x, y, scale);
const rock = (scale = 1.2): DistrictProp["draw"] => (g, x, y) => isoRock(g, x, y, scale);
const barrels = (scale = 1.2): DistrictProp["draw"] => (g, x, y) => isoBarrels(g, x, y, scale);

const S = 1.45;

export const DISTRICT_PROPS: Record<DistrictId, DistrictProp[]> = {
  river: [
    {
      gx: 9.6,
      gy: 19.4,
      icon: "river",
      draw: house({
        wallW: 46 * S,
        wallH: 36 * S,
        roofH: 24 * S,
        roof: ISO_COLORS.roofTerracotta,
        roofSide: ISO_COLORS.roofTerracottaDark,
        windows: [
          { side: "left", offset: 6, y: 4 },
          { side: "right", offset: 6, y: 4, lit: true },
        ],
      }),
    },
    {
      gx: 12.2,
      gy: 20.4,
      draw: house({
        wallW: 42 * S,
        wallH: 40 * S,
        roofH: 24 * S,
        roof: ISO_COLORS.roofTeal,
        roofSide: ISO_COLORS.roofTealDark,
        windows: [
          { side: "left", offset: 6, y: 4 },
          { side: "right", offset: 6, y: 4 },
        ],
      }),
    },
    {
      gx: 10.4,
      gy: 22.4,
      draw: (g, x, y) =>
        isoTownHouse(g, x, y, {
          wall: ISO_COLORS.wallSand,
          roof: ISO_COLORS.roofBlue,
          roofSide: ISO_COLORS.roofBlueDark,
          floors: 2,
          awning: ISO_COLORS.roofTerracotta,
        }),
    },
    {
      gx: 13.2,
      gy: 22.6,
      draw: house({
        wallW: 40 * S,
        wallH: 32 * S,
        roofH: 22 * S,
        roof: ISO_COLORS.roofBlue,
        roofSide: ISO_COLORS.roofBlueDark,
      }),
    },
    { gx: 8.6, gy: 21.2, icon: "tree", draw: tree(1.5) },
    { gx: 14.4, gy: 18.4, icon: "tree", draw: tree(1.35, "palm") },
    { gx: 14.6, gy: 24.8, icon: "tree", draw: tree(1.3, "pine") },
    { gx: 11.8, gy: 24.2, draw: bench(1.15) },
    { gx: 7.8, gy: 23.6, draw: (g, x, y) => isoWaterTanks(g, x, y, 1.2) },
    {
      gx: 16.2,
      gy: 22.6,
      draw: (g, x, y) => {
        // Drainage outlet pipe that empties straight into the river.
        isoShadow(g, x, y, 18, 8, 0.2);
        isoCylinder(g, x, y, 12, 16, ISO_COLORS.waterTankDark, ISO_COLORS.waterTank, 6);
        g.fillStyle(ISO_COLORS.dirtyWater, 0.95);
        g.fillEllipse(x, y - 16, 18, 8);
        g.fillStyle(ISO_COLORS.trashDark, 0.5);
        g.fillEllipse(x + 14, y + 6, 18, 6);
      },
    },
    {
      gx: BRIDGES[0].gx,
      gy: BRIDGES[0].gy + 0.2,
      depthOffset: 2,
      icon: "bridge",
      draw: (g, x, y) => isoBridge(g, x, y, BRIDGES[0].span, BRIDGES[0].depth),
    },
  ],
  market: [
    {
      gx: 23.6,
      gy: 26.6,
      icon: "market",
      draw: (g, x, y) => isoMarketStall(g, x, y, { canopy: ISO_COLORS.kioskRed, scale: 1.4 }),
    },
    {
      gx: 26.4,
      gy: 25.6,
      draw: (g, x, y) => isoMarketStall(g, x, y, { canopy: ISO_COLORS.kioskOrange, scale: 1.25 }),
    },
    {
      gx: 28.4,
      gy: 28.2,
      draw: (g, x, y) =>
        isoTownHouse(g, x, y, {
          wall: ISO_COLORS.wallWarm,
          roof: ISO_COLORS.roofTerracotta,
          roofSide: ISO_COLORS.roofTerracottaDark,
          floors: 2,
          awning: ISO_COLORS.roofBlue,
        }),
    },
    {
      gx: 23.4,
      gy: 23.8,
      draw: house({
        wallW: 40 * S,
        wallH: 32 * S,
        roofH: 22 * S,
        roof: ISO_COLORS.roofGreen,
        roofSide: ISO_COLORS.roofGreenDark,
      }),
    },
    {
      gx: 26.4,
      gy: 29.4,
      draw: (g, x, y) => {
        // Sorting station shelter with three category bins.
        isoShadow(g, x + 2, y + 2, 46, 16, 0.2);
        poly(g, [
          [x - 42, y - 30],
          [x, y - 15],
          [x + 42, y - 30],
          [x + 42, y - 43],
          [x, y - 28],
          [x - 42, y - 43],
        ], ISO_COLORS.kioskOrange);
        g.fillStyle(ISO_COLORS.woodDark, 1);
        g.fillRect(x - 36, y - 32, 4, 22);
        g.fillRect(x + 32, y - 32, 4, 22);
        for (const [i, color] of [ISO_COLORS.binGreen, ISO_COLORS.binBlue, ISO_COLORS.binOrange].entries()) {
          const bx = x - 26 + i * 26;
          g.fillStyle(color, 1);
          g.fillRoundedRect(bx - 9, y - 27, 18, 22, 4);
          g.fillStyle(ISO_COLORS.paper, 0.85);
          g.fillRect(bx - 10, y - 30, 20, 4);
        }
      },
    },
    { gx: 30.2, gy: 24.4, icon: "tree", draw: tree(1.3, "palm") },
    { gx: 21.8, gy: 28.6, draw: barrels(1.2) },
    { gx: 24.8, gy: 24.6, draw: lamp(1.1) },
    { gx: 30, gy: 30, draw: (g, x, y) => isoWastePile(g, x, y, 1.15) },
  ],
  education: [
    { gx: 23.4, gy: 12.2, icon: "education", draw: (g, x, y) => isoSchool(g, x, y, 1.5) },
    { gx: 26.6, gy: 14.4, draw: board(1.4) },
    { gx: 20.4, gy: 13.4, icon: "tree", draw: tree(1.45) },
    { gx: 27.2, gy: 10.4, draw: tree(1.25, "pine") },
    { gx: 25.2, gy: 15.8, draw: bench(1.15) },
    { gx: 21.4, gy: 16.2, draw: lamp(1.1) },
    { gx: 24.8, gy: 15.4, draw: (g, x, y) => isoEco(g, x, y, 1.25, false, 2) },
    { gx: 21.8, gy: 10.8, draw: flowers(4) },
  ],
  green: [
    {
      gx: 32,
      gy: 21.8,
      icon: "water",
      draw: (g, x, y) => {
        // Pond with layered water and a foam rim.
        g.fillStyle(ISO_COLORS.leafMid, 0.55);
        g.fillEllipse(x + 6, y + 6, 158, 76);
        g.fillStyle(ISO_COLORS.waterMid, 1);
        g.fillEllipse(x + 6, y, 132, 62);
        g.fillStyle(ISO_COLORS.waterLight, 0.85);
        g.fillEllipse(x + 6, y - 6, 96, 38);
        g.lineStyle(3.2, ISO_COLORS.waterFoam, 0.6);
        g.strokeEllipse(x + 6, y, 132, 62);
        g.fillStyle(ISO_COLORS.leafLight, 0.7);
        g.fillEllipse(x - 44, y - 4, 28, 14);
      },
    },
    { gx: 28.6, gy: 19.6, icon: "tree", draw: tree(1.5) },
    { gx: 34.6, gy: 19.6, draw: tree(1.25, "palm") },
    { gx: 34.6, gy: 24, draw: tree(1.35, "pine") },
    { gx: 29.6, gy: 24.4, draw: tree(1.05, "bush") },
    { gx: 29.2, gy: 22.4, draw: bench(1.2) },
    { gx: 34, gy: 17.8, draw: bench(1.05) },
    { gx: 33, gy: 25.4, draw: board(1.2) },
    { gx: 30.6, gy: 18.6, draw: flowers(3) },
    { gx: 33.4, gy: 23, draw: flowers(8) },
    { gx: 30.4, gy: 20.6, draw: lamp(1.1) },
  ],
  energy: [
    {
      gx: 9.2,
      gy: 8.2,
      icon: "energy",
      draw: (g, x, y) => {
        // Turbine tower.
        isoShadow(g, x, y, 44, 17, 0.2);
        g.fillStyle(ISO_COLORS.wallGrey, 1);
        g.fillRect(x - 8, y - 92, 16, 92);
        g.fillStyle(ISO_COLORS.waterTankDark, 1);
        g.fillRect(x + 3, y - 92, 5, 92);
        g.fillStyle(ISO_COLORS.paper, 1);
        g.fillCircle(x, y - 94, 9);
        for (let i = 0; i < 3; i += 1) {
          const angle = (Math.PI * 2 * i) / 3 + 0.4;
          poly(g, [
            [x, y - 94],
            [x + Math.cos(angle) * 56, y - 94 + Math.sin(angle) * 33],
            [x + Math.cos(angle) * 50, y - 94 + Math.sin(angle) * 28 + 6],
          ], ISO_COLORS.wallGrey);
        }
        g.fillStyle(ISO_COLORS.gold, 1);
        g.fillCircle(x, y - 94, 5);
      },
    },
    { gx: 6.8, gy: 11.4, draw: (g, x, y) => isoSolarPanels(g, x, y, 3, 2, 1.35) },
    { gx: 11.8, gy: 6.8, draw: (g, x, y) => isoSolarPanels(g, x, y, 2, 2, 1.2) },
    {
      gx: 12,
      gy: 10.6,
      draw: house({
        wallW: 40 * S,
        wallH: 28 * S,
        roofStyle: "flat",
        wall: ISO_COLORS.wallGrey,
        roof: ISO_COLORS.solar,
        windows: [{ side: "right", offset: 2, y: 4, lit: true }],
      }),
    },
    { gx: 5.4, gy: 8.6, draw: tree(1.2, "pine") },
    { gx: 12.6, gy: 12.6, draw: tree(1.05, "bush") },
    { gx: 6.8, gy: 5.8, draw: rock(1.5) },
  ],
  waste: [
    {
      gx: 19.6,
      gy: 32.2,
      icon: "waste",
      draw: (g, x, y) => {
        // Material recovery facility: industrial hall with a chimney stack.
        isoShadow(g, x, y, 96, 36, 0.22);
        isoCylinder(g, x + 34, y - 8, 14, 72, ISO_COLORS.wallGrey, ISO_COLORS.waterTankDark, 8);
        g.fillStyle(ISO_COLORS.binBlue, 1);
        g.fillRoundedRect(x - 58, y - 52, 96, 52, 6);
        g.fillStyle(ISO_COLORS.waterTankDark, 1);
        g.fillRect(x - 58, y - 52, 96, 10);
        poly(g, [
          [x - 52, y - 52],
          [x, y - 72],
          [x + 44, y - 52],
        ], ISO_COLORS.kioskOrange);
        g.fillStyle(ISO_COLORS.cleanWater, 0.95);
        g.fillRoundedRect(x - 40, y - 36, 26, 22, 3);
        g.fillStyle(ISO_COLORS.wallCream, 1);
        g.fillRoundedRect(x + 2, y - 36, 22, 22, 3);
      },
    },
    {
      gx: 15.8,
      gy: 34.4,
      draw: (g, x, y) => {
        // Circular-economy conveyor: belt feeding stacked material bales.
        isoShadow(g, x, y, 66, 22, 0.2);
        g.fillStyle(ISO_COLORS.wallGrey, 1);
        g.fillRoundedRect(x - 30, y - 26, 60, 10, 3);
        g.fillStyle(ISO_COLORS.trashDark, 1);
        for (let i = 0; i < 4; i += 1) {
          g.fillRoundedRect(x - 26 + i * 14, y - 32, 11, 9, 2);
        }
        g.fillStyle(ISO_COLORS.leafMid, 1);
        g.fillRect(x - 30, y - 16, 60, 6);
      },
    },
    {
      gx: 23.8,
      gy: 34.2,
      draw: (g, x, y) => {
        isoWastePile(g, x, y, 1.35);
        g.fillStyle(ISO_COLORS.binGreen, 0.9);
        g.fillEllipse(x - 4, y - 10, 20, 8);
      },
    },
    { gx: 16.6, gy: 31.4, draw: barrels(1.3) },
    { gx: 22.8, gy: 31.2, draw: barrels(1.15) },
    { gx: 21.2, gy: 35.6, draw: board(1.2) },
    { gx: 24.4, gy: 33, draw: lamp(1.1) },
    { gx: 15.2, gy: 33.2, draw: tree(1.2, "bush") },
    { gx: 24.6, gy: 35.8, draw: tree(1.05, "pine") },
  ],
};

/** Paints the physical landmark cluster for one district into a Graphics object. */
export function paintDistrictLandmark(
  g: Phaser.GameObjects.Graphics,
  map: ValleyMap,
  districtId: DistrictId,
): void {
  const at = (gx: number, gy: number) => map.groundAt(gx, gy);

  for (const prop of DISTRICT_PROPS[districtId]) {
    const p = at(prop.gx, prop.gy);
    prop.draw(g, p.x, p.y);
  }
}

/** Scatters deterministic vegetation, rocks and flower patches across the island. */
export function paintValleyScenery(map: ValleyMap, scene: Phaser.Scene): Phaser.GameObjects.Graphics[] {
  const layered: Phaser.GameObjects.Graphics[] = [];
  const reserved = new Set<string>();
  const reserve = (gx: number, gy: number, radius: number): void => {
    for (let y = Math.round(gy - radius); y <= Math.round(gy + radius); y += 1) {
      for (let x = Math.round(gx - radius); x <= Math.round(gx + radius); x += 1) {
        reserved.add(`${x},${y}`);
      }
    }
  };
  // Keep every landmark footprint and the whole road network clear of
  // scattered vegetation so paths never look overgrown or blocked.
  for (const spec of DISTRICT_SPECS) reserve(spec.gx, spec.gy, 6);
  for (const bridge of BRIDGES) reserve(bridge.gx, bridge.gy, 2);
  for (const path of ROADS) {
    for (const [gx, gy] of path) reserve(gx, gy, 2);
  }

  let seed = 11;
  const rnd = (): number => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  const waterBridgeTiles = new Set(BRIDGES.map((bridge) => `${Math.round(bridge.gx)},${Math.round(bridge.gy)}`));

  for (const row of map.tiles) {
    for (const tile of row) {
      if (!tile.land || tile.water || tile.road || tile.beach) continue;
      const key = `${tile.gx},${tile.gy}`;
      if (reserved.has(key)) continue;
      if (waterBridgeTiles.has(key)) continue;
      const roll = rnd();
      if (roll > 0.2) continue;

      const p = map.groundAt(tile.gx + (rnd() - 0.5) * 0.5, tile.gy + (rnd() - 0.5) * 0.5);
      const g = scene.add.graphics();
      if (roll < 0.085) {
        isoTree(g, p.x, p.y, 0.85 + rnd() * 0.75, rnd() > 0.7 ? "pine" : "round");
      } else if (roll < 0.125) {
        isoTree(g, p.x, p.y, 0.7 + rnd() * 0.45, "bush");
      } else if (roll < 0.155) {
        isoRock(g, p.x, p.y, 0.7 + rnd() * 0.7);
      } else if (roll < 0.185) {
        isoFlowers(g, p.x, p.y, tile.gx + tile.gy);
      } else {
        isoGrassTufts(g, p.x, p.y, tile.gx * 1.3 + tile.gy);
      }
      g.setDepth(p.y - 4);
      layered.push(g);
    }
  }

  return layered;
}

/** Small ambient props that make the map feel inhabited. */
export function paintValleyAmbientProps(map: ValleyMap, scene: Phaser.Scene): Phaser.GameObjects.Graphics[] {
  const props: Phaser.GameObjects.Graphics[] = [];

  const add = (gx: number, gy: number, draw: (g: Phaser.GameObjects.Graphics, x: number, y: number) => void): void => {
    const p = map.groundAt(gx, gy);
    const g = scene.add.graphics();
    draw(g, p.x, p.y);
    g.setDepth(p.y);
    props.push(g);
  };

  // The road bridge is painted with the River District landmark so the deck,
  // road and river crossing share one position.

  // Boats and reeds along the river.
  add(18.4, 12.6, (g, x, y) => {
    g.fillStyle(ISO_COLORS.woodDark, 1);
    g.fillEllipse(x, y - 3, 26, 10);
    g.fillStyle(ISO_COLORS.woodLight, 1);
    g.fillEllipse(x, y - 5, 22, 8);
    g.fillStyle(ISO_COLORS.roofTerracotta, 1);
    g.fillEllipse(x + 3, y - 8, 10, 4);
  });

  // Laundry lines and yard details near the river district.
  add(11.6, 17.6, (g, x, y) => {
    g.fillStyle(ISO_COLORS.woodDark, 1);
    g.fillRect(x - 14, y - 22, 2, 22);
    g.fillRect(x + 14, y - 22, 2, 22);
    g.lineStyle(1.2, ISO_COLORS.outline, 0.6);
    g.beginPath();
    g.moveTo(x - 14, y - 22);
    g.lineTo(x + 14, y - 22);
    g.strokePath();
    for (const [i, color] of [ISO_COLORS.paper, ISO_COLORS.wallBlue, ISO_COLORS.roofTerracotta].entries()) {
      poly(g, [
        [x - 10 + i * 9, y - 22],
        [x - 4 + i * 9, y - 22],
        [x - 4 + i * 9, y - 13],
        [x - 10 + i * 9, y - 13],
      ], color);
    }
  });

  // ECO companion waving near the education district.
  add(25.6, 12.4, (g, x, y) => isoEco(g, x, y, 0.9, false, 2));

  // Waste evidence behind the market.
  add(29.8, 30.8, (g, x, y) => isoWastePile(g, x, y, 1));

  return props;
}

/** Creates all scattered vegetation and ambient props, depth-sorted by baseline. */
export function createValleyDecorations(map: ValleyMap, scene: Phaser.Scene): Phaser.GameObjects.Graphics[] {
  return [...paintValleyScenery(map, scene), ...paintValleyAmbientProps(map, scene)];
}

export { ISO, ISO_COLORS };
