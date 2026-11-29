import type Phaser from "phaser";
import type { InteractableType } from "@/types";
import { ISO, ISO_COLORS, isoBlock, isoToScreen, isoWaterTile } from "@/game/art/iso";

/**
 * Shared level geometry for every playable district.
 *
 * All districts (river, market, energy) speak the same tile language: a 2:1
 * isometric grid with per-tile elevation, a collision set, and screen-space
 * projections. Only the layout data and props differ. Keeping the shape here
 * lets the single `WorldScene` render any district without special cases.
 */

export interface LevelTile {
  gx: number;
  gy: number;
  /** Free-form kind; districts decide which values they use. */
  kind: string;
  height: number;
}

export interface LevelGrid {
  cols: number;
  rows: number;
}

export interface LevelOrigin {
  x: number;
  y: number;
}

export interface LevelMap {
  tiles: LevelTile[][];
  origin: LevelOrigin;
  grid: LevelGrid;
  size: { width: number; height: number };
  /** Satu sumber collision untuk renderer, pemain, spawn, dan A*. */
  blocked: Set<string>;
  project: (gx: number, gy: number) => { x: number; y: number };
  groundAt: (gx: number, gy: number) => { x: number; y: number };
  tileAt: (gx: number, gy: number) => LevelTile | undefined;
  isWalkable: (gx: number, gy: number, border?: number) => boolean;
}

export interface LevelHotspot {
  id: string;
  type: InteractableType;
  label: string;
  prompt: string;
  /** Screen position used for proximity checks and prompts. */
  x: number;
  y: number;
  radius: number;
  once: boolean;
}

export interface LevelBuild {
  map: LevelMap;
  hotspots: LevelHotspot[];
  spawn: { x: number; y: number };
  npc: { x: number; y: number };
  eco: { x: number; y: number };
  waterCells: Array<{ x: number; y: number; phase: number }>;
  update: (time: number, delta: number) => void;
}

export function keyOf(gx: number, gy: number): string {
  return `${Math.round(gx)},${Math.round(gy)}`;
}

export function distanceToPolyline(px: number, py: number, points: Array<[number, number]>): number {
  let best = Number.POSITIVE_INFINITY;
  for (let i = 0; i < points.length - 1; i += 1) {
    const [ax, ay] = points[i];
    const [bx, by] = points[i + 1];
    const dx = bx - ax;
    const dy = by - ay;
    const lengthSquared = dx * dx + dy * dy;
    const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSquared));
    best = Math.min(best, Math.hypot(px - (ax + dx * t), py - (ay + dy * t)));
  }
  return best;
}

/** World pixel size for a grid: wide enough for the diamond plus margin. */
export function levelSize(cols: number, rows: number): { width: number; height: number } {
  return {
    width: (cols + rows) * (ISO.tileW / 2) + 80,
    height: (cols + rows) * (ISO.tileH / 2) + 300,
  };
}

interface CreateLevelMapOptions {
  grid: LevelGrid;
  origin: LevelOrigin;
  /** Classifies one grid cell into a tile kind and elevation. */
  classify: (gx: number, gy: number) => { kind: string; height?: number };
  /** Extra collision predicate. Defaults to "water" tiles only. */
  isBlocked?: (tile: LevelTile) => boolean;
}

/** Builds a district tile map with projections and a collision set. */
export function createLevelMap({ grid, origin, classify, isBlocked }: CreateLevelMapOptions): LevelMap {
  const tiles: LevelTile[][] = [];
  for (let gy = 0; gy < grid.rows; gy += 1) {
    const row: LevelTile[] = [];
    for (let gx = 0; gx < grid.cols; gx += 1) {
      const { kind, height = 1 } = classify(gx, gy);
      row.push({ gx, gy, kind, height });
    }
    tiles.push(row);
  }

  const blocked = new Set<string>();
  const blockTest = isBlocked ?? ((tile: LevelTile) => tile.kind === "water");
  for (const row of tiles) {
    for (const tile of row) {
      if (blockTest(tile)) blocked.add(keyOf(tile.gx, tile.gy));
    }
  }

  return {
    tiles,
    origin,
    grid,
    size: levelSize(grid.cols, grid.rows),
    blocked,
    project: (gx, gy) => isoToScreen(gx, gy, origin),
    groundAt: (gx, gy) => {
      const tile = tiles[Math.round(gy)]?.[Math.round(gx)];
      return isoToScreen(gx, gy, origin, (tile?.height ?? 1) * ISO.elevationStep);
    },
    tileAt: (gx, gy) => tiles[Math.round(gy)]?.[Math.round(gx)],
    isWalkable: (gx, gy, border = 1) => {
      const x = Math.round(gx);
      const y = Math.round(gy);
      if (x < border || y < border || x > grid.cols - 1 - border || y > grid.rows - 1 - border) return false;
      const tile = tiles[y]?.[x];
      return Boolean(tile && tile.kind !== "water" && !blocked.has(keyOf(x, y)));
    },
  };
}

interface PaintLevelOptions {
  /** Base color for a non-water tile. */
  colorFor: (tile: LevelTile) => number;
  /** Kinds that should get a subtle edge outline (paths / plazas). */
  edgedKinds?: string[];
}

/** Paints base terrain: water tiles plus elevated iso blocks for the rest. */
export function paintLevel(g: Phaser.GameObjects.Graphics, map: LevelMap, options: PaintLevelOptions): void {
  const { colorFor, edgedKinds = ["path", "plaza"] } = options;
  const tiles = map.tiles.flat().sort((a, b) => a.gx + a.gy - (b.gx + b.gy) || a.gx - b.gx);
  for (const tile of tiles) {
    const p = map.project(tile.gx, tile.gy);
    if (tile.kind === "water") {
      isoWaterTile(g, p.x, p.y, 0, tile.gx + tile.gy);
      continue;
    }
    const elevation = tile.height * ISO.elevationStep;
    isoBlock(g, p.x, p.y, colorFor(tile), elevation, ISO.tileThickness, {
      left: ISO_COLORS.soil,
      right: ISO_COLORS.soilDark,
    });
    if (edgedKinds.includes(tile.kind)) {
      g.lineStyle(1, ISO_COLORS.pathEdge, 0.4);
      g.strokeEllipse(p.x, p.y - elevation, ISO.tileW * 0.5, ISO.tileH * 0.5);
    }
  }
}

/** Adds a prop's collision footprint to the map. */
export function blockArea(map: LevelMap, gx: number, gy: number, rx: number, ry: number = rx): void {
  for (let y = Math.round(gy - ry); y <= Math.round(gy + ry); y += 1) {
    for (let x = Math.round(gx - rx); x <= Math.round(gx + rx); x += 1) {
      map.blocked.add(keyOf(x, y));
    }
  }
}
