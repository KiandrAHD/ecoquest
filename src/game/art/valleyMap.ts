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

export const VALLEY_GRID = { cols: 40, rows: 40 } as const;

export const VALLEY_ORIGIN = {
  x: (VALLEY_GRID.rows * ISO.tileW) / 2 + 40,
  y: 150,
} as const;

/** World-space bounds used by the camera. */
export const VALLEY_SIZE = {
  width: (VALLEY_GRID.cols + VALLEY_GRID.rows) * (ISO.tileW / 2) + 80,
  height: (VALLEY_GRID.cols + VALLEY_GRID.rows) * (ISO.tileH / 2) + 320,
} as const;

const RIVER_PATH: Array<[number, number]> = [
  [17.4, -3],
  [18.6, 3],
  [17.2, 8],
  [18.8, 12],
  [17.4, 17],
  [19.2, 22],
  [22.2, 26.5],
  [24.6, 31],
  [26.4, 36],
  [28.6, 43],
];

const ROADS: Array<Array<[number, number]>> = [
  // Education -> market -> green loop (east bank)
  [
    [23.4, 12],
    [23.2, 16],
    [24.2, 20],
    [25, 24],
    [26.5, 28],
    [29, 28.5],
    [32, 24.5],
  ],
  // River district -> bridge -> market (crosses the river)
  [
    [9.5, 18.5],
    [12.5, 20.5],
    [15.5, 22],
    [18.6, 24.2],
    [24.2, 24.2],
  ],
  // Energy hill -> river district
  [
    [9.2, 10],
    [10.6, 13],
    [11.8, 16.5],
    [10.2, 18.4],
  ],
];

const BRIDGES = [
  { gx: 18.2, gy: 24.1 },
  { gx: 24.9, gy: 31.2 },
];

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

function distanceToPolyline(px: number, py: number, points: Array<[number, number]>): number {
  let best = Number.POSITIVE_INFINITY;
  for (let i = 0; i < points.length - 1; i += 1) {
    const [ax, ay] = points[i];
    const [bx, by] = points[i + 1];
    const dx = bx - ax;
    const dy = by - ay;
    const lengthSquared = dx * dx + dy * dy;
    const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSquared));
    const cx = ax + dx * t;
    const cy = ay + dy * t;
    best = Math.min(best, Math.hypot(px - cx, py - cy));
  }
  return best;
}

function islandField(gx: number, gy: number): number {
  const dx = (gx - 19.5) / 17.6;
  const dy = (gy - 19.5) / 17.4;
  const angle = Math.atan2(dy, dx);
  const coast = 1 + 0.055 * Math.sin(angle * 3.4 + 0.6) + 0.035 * Math.cos(angle * 5.2);
  return Math.hypot(dx, dy) / coast;
}

function targetHeight(gx: number, gy: number, field: number): number {
  let height = 1;
  if (field < 0.78) height = 2;
  if (field < 0.46) height = 3;
  // Energy hill: a deliberate high plateau in the north-west.
  const energyHill = Math.hypot(gx - 9, gy - 8.5);
  if (energyHill < 5.4) height = Math.max(height, 3);
  else if (energyHill < 8) height = Math.max(height, 2);
  // Gentle ridge behind the green district.
  if (Math.hypot(gx - 32, gy - 17) < 5) height = 2;
  return height;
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

interface DistrictSpec {
  id: DistrictId;
  name: string;
  gx: number;
  gy: number;
  accent: number;
  hitWidth: number;
  hitHeight: number;
  focusOffsetY: number;
}

const DISTRICT_SPECS: DistrictSpec[] = [
  { id: "river", name: "Distrik Sungai", gx: 12, gy: 20, accent: 0x1f93bd, hitWidth: 250, hitHeight: 190, focusOffsetY: -74 },
  { id: "market", name: "Distrik Pasar", gx: 26, gy: 27, accent: 0xbc8617, hitWidth: 230, hitHeight: 180, focusOffsetY: -74 },
  { id: "education", name: "Distrik Pendidikan", gx: 23.6, gy: 12.6, accent: 0x4d8b53, hitWidth: 250, hitHeight: 195, focusOffsetY: -74 },
  { id: "green", name: "Distrik Hijau", gx: 32, gy: 21.5, accent: 0x6aa84f, hitWidth: 230, hitHeight: 185, focusOffsetY: -74 },
  { id: "energy", name: "Distrik Energi", gx: 9.2, gy: 8.4, accent: 0xb78000, hitWidth: 240, hitHeight: 190, focusOffsetY: -84 },
];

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

/** Paints the physical landmark cluster for one district into a Graphics object. */
export function paintDistrictLandmark(
  g: Phaser.GameObjects.Graphics,
  map: ValleyMap,
  districtId: DistrictId,
): void {
  const at = (gx: number, gy: number) => map.groundAt(gx, gy);
  const S = 1.45;

  if (districtId === "river") {
    const a = at(10.2, 18.6);
    isoHouse(g, a.x, a.y, { wallW: 46 * S, wallH: 36 * S, roofH: 24 * S, roof: ISO_COLORS.roofTerracotta, roofSide: ISO_COLORS.roofTerracottaDark, windows: [{ side: "left", offset: 6, y: 4 }, { side: "right", offset: 6, y: 4, lit: true }] });
    const b = at(13.2, 19.8);
    isoHouse(g, b.x, b.y, { wallW: 42 * S, wallH: 40 * S, roofH: 24 * S, roof: ISO_COLORS.roofTeal, roofSide: ISO_COLORS.roofTealDark, windows: [{ side: "left", offset: 6, y: 4 }, { side: "right", offset: 6, y: 4 }] });
    const c = at(10.6, 22.8);
    isoTownHouse(g, c.x, c.y, { wall: ISO_COLORS.wallSand, roof: ISO_COLORS.roofBlue, roofSide: ISO_COLORS.roofBlueDark, floors: 2, awning: ISO_COLORS.roofTerracotta });
    const d = at(13.8, 23.2);
    isoHouse(g, d.x, d.y, { wallW: 40 * S, wallH: 32 * S, roofH: 22 * S, roof: ISO_COLORS.roofBlue, roofSide: ISO_COLORS.roofBlueDark });
    const t1 = at(9.2, 21);
    isoTree(g, t1.x, t1.y, 1.5);
    const t2 = at(14.6, 17.4);
    isoTree(g, t2.x, t2.y, 1.35, "palm");
    const t3 = at(15.4, 25.6);
    isoTree(g, t3.x, t3.y, 1.4, "pine");
    const bench = at(15.4, 22.4);
    isoBench(g, bench.x, bench.y, 1.2);
    const tank = at(8.4, 24.6);
    isoWaterTanks(g, tank.x, tank.y, 1.25);
    const drain = at(16.4, 22.2);
    // Drainage outlet pipe into the river.
    isoShadow(g, drain.x, drain.y, 18, 8, 0.2);
    isoCylinder(g, drain.x, drain.y, 12, 16, ISO_COLORS.waterTankDark, ISO_COLORS.waterTank, 6);
    g.fillStyle(ISO_COLORS.dirtyWater, 0.95);
    g.fillEllipse(drain.x, drain.y - 16, 18, 8);
    g.fillStyle(ISO_COLORS.trashDark, 0.5);
    g.fillEllipse(drain.x + 16, drain.y + 6, 18, 6);
    const bridge = map.project(BRIDGES[0].gx, BRIDGES[0].gy);
    isoBridge(g, bridge.x, bridge.y, 150, 54);
  }

  if (districtId === "market") {
    const s1 = at(23.8, 27);
    isoMarketStall(g, s1.x, s1.y, { canopy: ISO_COLORS.kioskRed, scale: 1.4 });
    const s2 = at(26.8, 25.8);
    isoMarketStall(g, s2.x, s2.y, { canopy: ISO_COLORS.kioskOrange, scale: 1.25 });
    const shop = at(28.8, 28.8);
    isoTownHouse(g, shop.x, shop.y, { wall: ISO_COLORS.wallWarm, roof: ISO_COLORS.roofTerracotta, roofSide: ISO_COLORS.roofTerracottaDark, floors: 2, awning: ISO_COLORS.roofBlue });
    const shop2 = at(23.2, 23.6);
    isoHouse(g, shop2.x, shop2.y, { wallW: 40 * S, wallH: 32 * S, roofH: 22 * S, roof: ISO_COLORS.roofGreen, roofSide: ISO_COLORS.roofGreenDark });
    const sort = at(26, 30);
    // Sorting station shelter with three category bins.
    isoShadow(g, sort.x + 2, sort.y + 2, 46, 16, 0.2);
    poly(g, [
      [sort.x - 42, sort.y - 30],
      [sort.x, sort.y - 15],
      [sort.x + 42, sort.y - 30],
      [sort.x + 42, sort.y - 43],
      [sort.x, sort.y - 28],
      [sort.x - 42, sort.y - 43],
    ], ISO_COLORS.kioskOrange);
    g.fillStyle(ISO_COLORS.woodDark, 1);
    g.fillRect(sort.x - 36, sort.y - 32, 4, 22);
    g.fillRect(sort.x + 32, sort.y - 32, 4, 22);
    for (const [i, color] of [ISO_COLORS.binGreen, ISO_COLORS.binBlue, ISO_COLORS.binOrange].entries()) {
      const bx = sort.x - 26 + i * 26;
      g.fillStyle(color, 1);
      g.fillRoundedRect(bx - 9, sort.y - 27, 18, 22, 4);
      g.fillStyle(ISO_COLORS.paper, 0.85);
      g.fillRect(bx - 10, sort.y - 30, 20, 4);
    }
    const tree = at(30, 24);
    isoTree(g, tree.x, tree.y, 1.3, "palm");
    const crates = at(22, 29.4);
    isoBarrels(g, crates.x, crates.y, 1.25);
    const lamp = at(25.2, 23.6);
    isoStreetLamp(g, lamp.x, lamp.y, 1.15);
    const waste = at(30.2, 30.4);
    isoWastePile(g, waste.x, waste.y, 1.15);
  }

  if (districtId === "education") {
    const school = at(23.6, 12.4);
    isoSchool(g, school.x, school.y, 1.55);
    const board = at(27.4, 14.6);
    isoInfoBoard(g, board.x, board.y, 1.5);
    const t1 = at(20.6, 13.8);
    isoTree(g, t1.x, t1.y, 1.5);
    const t2 = at(27.6, 10.2);
    isoTree(g, t2.x, t2.y, 1.3, "pine");
    const bench = at(26, 15.6);
    isoBench(g, bench.x, bench.y, 1.15);
    const lamp = at(21.6, 16.6);
    isoStreetLamp(g, lamp.x, lamp.y, 1.15);
    const eco = at(25.6, 15.4);
    isoEco(g, eco.x, eco.y, 1.3, false, 2);
  }

  if (districtId === "green") {
    const park = at(32, 21.8);
    // Pond with layered water and foam rim.
    g.fillStyle(ISO_COLORS.leafMid, 0.55);
    g.fillEllipse(park.x + 6, park.y + 6, 178, 86);
    g.fillStyle(ISO_COLORS.waterMid, 1);
    g.fillEllipse(park.x + 6, park.y, 146, 68);
    g.fillStyle(ISO_COLORS.waterLight, 0.85);
    g.fillEllipse(park.x + 6, park.y - 6, 104, 42);
    g.lineStyle(3.2, ISO_COLORS.waterFoam, 0.6);
    g.strokeEllipse(park.x + 6, park.y, 146, 68);
    g.fillStyle(ISO_COLORS.leafLight, 0.7);
    g.fillEllipse(park.x - 50, park.y - 4, 30, 16);

    const treeA = at(28.4, 19.6);
    isoTree(g, treeA.x, treeA.y, 1.55);
    const treeB = at(35.2, 19.8);
    isoTree(g, treeB.x, treeB.y, 1.3, "palm");
    const treeC = at(35, 24.4);
    isoTree(g, treeC.x, treeC.y, 1.45, "pine");
    const treeD = at(29.4, 24.8);
    isoTree(g, treeD.x, treeD.y, 1.1, "bush");
    const b1 = at(29.2, 22.6);
    isoBench(g, b1.x, b1.y, 1.2);
    const b2 = at(34.4, 17.6);
    isoBench(g, b2.x, b2.y, 1.05);
    const board = at(33.2, 25.6);
    isoInfoBoard(g, board.x, board.y, 1.25);
    const flowers = at(30.4, 18.6);
    isoFlowers(g, flowers.x, flowers.y, 3);
    const flowers2 = at(33.6, 23.4);
    isoFlowers(g, flowers2.x, flowers2.y, 8);
    const lamp = at(30, 20.6);
    isoStreetLamp(g, lamp.x, lamp.y, 1.15);
  }

  if (districtId === "energy") {
    const hill = at(9.2, 8.2);
    // Turbine tower
    isoShadow(g, hill.x, hill.y, 44, 17, 0.2);
    g.fillStyle(ISO_COLORS.wallGrey, 1);
    g.fillRect(hill.x - 8, hill.y - 92, 16, 92);
    g.fillStyle(ISO_COLORS.waterTankDark, 1);
    g.fillRect(hill.x + 3, hill.y - 92, 5, 92);
    g.fillStyle(ISO_COLORS.paper, 1);
    g.fillCircle(hill.x, hill.y - 94, 9);
    for (let i = 0; i < 3; i += 1) {
      const angle = (Math.PI * 2 * i) / 3 + 0.4;
      poly(g, [
        [hill.x, hill.y - 94],
        [hill.x + Math.cos(angle) * 56, hill.y - 94 + Math.sin(angle) * 33],
        [hill.x + Math.cos(angle) * 50, hill.y - 94 + Math.sin(angle) * 28 + 6],
      ], ISO_COLORS.wallGrey);
    }
    g.fillStyle(ISO_COLORS.gold, 1);
    g.fillCircle(hill.x, hill.y - 94, 5);

    const solarA = at(6.6, 11.6);
    isoSolarPanels(g, solarA.x, solarA.y, 3, 2, 1.45);
    const solarB = at(12, 6.8);
    isoSolarPanels(g, solarB.x, solarB.y, 2, 2, 1.3);
    const substation = at(12.4, 10.8);
    isoHouse(g, substation.x, substation.y, { wallW: 40 * S, wallH: 28 * S, roofStyle: "flat", wall: ISO_COLORS.wallGrey, roof: ISO_COLORS.solar, windows: [{ side: "right", offset: 2, y: 4, lit: true }] });
    const t1 = at(5.4, 8.6);
    isoTree(g, t1.x, t1.y, 1.25, "pine");
    const t2 = at(13.2, 13);
    isoTree(g, t2.x, t2.y, 1.1, "bush");
    const rock = at(6.6, 5.8);
    isoRock(g, rock.x, rock.y, 1.6);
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
  for (const spec of DISTRICT_SPECS) reserve(spec.gx, spec.gy, 6);
  for (const bridge of BRIDGES) reserve(bridge.gx, bridge.gy, 2);
  for (const [gx, gy] of [
    [9.5, 18.5],
    [12.5, 20.5],
    [18.6, 24.2],
    [23.8, 24.2],
  ]) {
    reserve(gx, gy, 3);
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

  // Bridge on the southern road.
  add(BRIDGES[1].gx, BRIDGES[1].gy, (g, x, y) => isoBridge(g, x, y, 144, 48));
  // Market access bridge across the river.
  add(20.4, 24.4, (g, x, y) => isoBridge(g, x, y, 124, 44));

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
  add(13.8, 16.6, (g, x, y) => {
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
  add(25.2, 12.2, (g, x, y) => isoEco(g, x, y, 0.9, false, 2));

  // Waste evidence behind the market.
  add(30.4, 30.6, (g, x, y) => isoWastePile(g, x, y, 1));

  return props;
}

/** Creates all scattered vegetation and ambient props, depth-sorted by baseline. */
export function createValleyDecorations(map: ValleyMap, scene: Phaser.Scene): Phaser.GameObjects.Graphics[] {
  return [...paintValleyScenery(map, scene), ...paintValleyAmbientProps(map, scene)];
}

export { ISO, ISO_COLORS };
