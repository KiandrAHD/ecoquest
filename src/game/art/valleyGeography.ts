import type { DistrictId } from "@/types";
import { ISO } from "@/game/art/iso";

/**
 * Single source of truth for Nusantara Valley geography.
 *
 * Both the Phaser world map, the River District gameplay scene and the static
 * landing-page preview consume this module. It is deliberately free of Phaser
 * runtime imports so React can render the miniature map without downloading or
 * booting the game engine.
 */

export const VALLEY_GRID = { cols: 40, rows: 40 } as const;

export const VALLEY_ORIGIN = {
  x: (VALLEY_GRID.rows * ISO.tileW) / 2 + 40,
  y: 150,
} as const;

/** World-space bounds used by the atmosphere/backdrop. */
export const VALLEY_SIZE = {
  width: (VALLEY_GRID.cols + VALLEY_GRID.rows) * (ISO.tileW / 2) + 80,
  height: (VALLEY_GRID.cols + VALLEY_GRID.rows) * (ISO.tileH / 2) + 320,
} as const;

export const ISLAND_SHAPE = {
  centerX: 19.5,
  centerY: 19.5,
  radiusX: 17.6,
  radiusY: 17.4,
} as const;

export const RIVER_PATH: Array<[number, number]> = [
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

/**
 * Roads are authored as one connected network. The river crossing sits exactly
 * on the river polyline so the bridge deck, road and collision-free crossing
 * all line up instead of floating beside the water.
 */
export const ROADS: Array<Array<[number, number]>> = [
  // Education -> market: the east-bank main street.
  [
    [23.4, 12.2],
    [23.8, 16],
    [24.6, 20],
    [25.4, 24],
    [26, 27],
  ],
  // River district -> bridge -> market. The third point is the river crossing.
  [
    [9.6, 18.8],
    [12.4, 20.6],
    [15.6, 22.1],
    [18.2, 23.2],
    [20.7, 24.2],
    [24.4, 24.2],
    [26, 27],
  ],
  // Energy hill -> river district.
  [
    [9.2, 10],
    [10.4, 13],
    [11.4, 16.2],
    [10.4, 18.4],
    [9.6, 18.8],
  ],
  // Market -> green district loop.
  [
    [26, 27],
    [28.6, 25.8],
    [30.6, 24.4],
    [32, 23],
  ],
  // Education -> green district secondary path.
  [
    [23.4, 12.2],
    [27, 15],
    [30, 18],
    [32, 21],
  ],
];

export interface ValleyBridge {
  gx: number;
  gy: number;
  span: number;
  depth: number;
}

export const BRIDGES: ValleyBridge[] = [
  // The only road crossing: River District (west bank) to Market (east bank).
  { gx: 20.7, gy: 24.2, span: 148, depth: 54 },
];

export interface DistrictSpec {
  id: DistrictId;
  name: string;
  gx: number;
  gy: number;
  accent: number;
  hitWidth: number;
  hitHeight: number;
  focusOffsetY: number;
}

export const DISTRICT_SPECS: DistrictSpec[] = [
  {
    id: "river",
    name: "Distrik Sungai",
    gx: 12,
    gy: 20,
    accent: 0x1f93bd,
    hitWidth: 250,
    hitHeight: 190,
    focusOffsetY: -74,
  },
  {
    id: "market",
    name: "Distrik Pasar",
    gx: 26,
    gy: 27,
    accent: 0xbc8617,
    hitWidth: 230,
    hitHeight: 180,
    focusOffsetY: -74,
  },
  {
    id: "education",
    name: "Distrik Pendidikan",
    gx: 23.6,
    gy: 12.6,
    accent: 0x4d8b53,
    hitWidth: 250,
    hitHeight: 195,
    focusOffsetY: -74,
  },
  {
    id: "green",
    name: "Distrik Hijau",
    gx: 32,
    gy: 21.5,
    accent: 0x6aa84f,
    hitWidth: 230,
    hitHeight: 185,
    focusOffsetY: -74,
  },
  {
    id: "energy",
    name: "Distrik Energi",
    gx: 9.2,
    gy: 8.4,
    accent: 0xb78000,
    hitWidth: 240,
    hitHeight: 190,
    focusOffsetY: -84,
  },
  {
    id: "waste",
    name: "Distrik Sampah",
    gx: 19.6,
    gy: 32.4,
    accent: 0x8c5a3c,
    hitWidth: 250,
    hitHeight: 190,
    focusOffsetY: -74,
  },
];

export function distanceToPolyline(
  px: number,
  py: number,
  points: Array<[number, number]>,
): number {
  let best = Number.POSITIVE_INFINITY;
  for (let i = 0; i < points.length - 1; i += 1) {
    const [ax, ay] = points[i];
    const [bx, by] = points[i + 1];
    const dx = bx - ax;
    const dy = by - ay;
    const lengthSquared = dx * dx + dy * dy;
    const t =
      lengthSquared === 0
        ? 0
        : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSquared));
    const cx = ax + dx * t;
    const cy = ay + dy * t;
    best = Math.min(best, Math.hypot(px - cx, py - cy));
  }
  return best;
}

export function islandField(gx: number, gy: number): number {
  const dx = (gx - ISLAND_SHAPE.centerX) / ISLAND_SHAPE.radiusX;
  const dy = (gy - ISLAND_SHAPE.centerY) / ISLAND_SHAPE.radiusY;
  const angle = Math.atan2(dy, dx);
  const coast = 1 + 0.055 * Math.sin(angle * 3.4 + 0.6) + 0.035 * Math.cos(angle * 5.2);
  return Math.hypot(dx, dy) / coast;
}

export function targetHeight(gx: number, gy: number, field: number): number {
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