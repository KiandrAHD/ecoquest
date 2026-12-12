import type { StoryProp, StoryPropKind, StoryRegionMap } from "./regionMaps";

/**
 * Deterministic world-detail scatter for Story Mode.
 *
 * Hand-authored props give each region its composition (districts, landmarks,
 * gates). This module fills the remaining open ground with *seeded*, biome
 * correct detail so a region reads as a living environment instead of a grass
 * field. It is fully deterministic: the same map always produces the same
 * layout, never `Math.random`, never per-frame placement.
 *
 * Safety contract:
 *   - Ground lanes only place non-blocking decor, so they can never seal a
 *     corridor or hide an objective.
 *   - "Detail" lanes may place small blocking props, but only on tiles that do
 *     not touch an authored path and stay clear of interactables, exits and
 *     landmarks, so a walking route is never covered.
 *   - Placement never lands on water, bridges, authored paths, blockers, or an
 *     already-placed prop.
 */

export interface ScatterEntry {
  kind: StoryPropKind;
  /** Relative pick weight within its lane. */
  weight: number;
  /** Drawn below actors (decor). Defaults to false. */
  ground?: boolean;
  scale?: number;
  /** Variants 0..spread-1 are picked deterministically. */
  variantSpread?: number;
}

interface ScatterLane {
  /** How many props this lane adds. */
  target: number;
  entries: ScatterEntry[];
}

export interface RegionScatterSpec {
  seed: number;
  /** Non-blocking ground cover on open grass. */
  ground?: ScatterLane;
  /** Small blocking/medium props on tiles away from paths. */
  detail?: ScatterLane;
  /** Canopy fill placed on tiles already blocked by an authored tree block. */
  canopy?: ScatterLane;
  /** Water-edge vegetation on land tiles within `shoreWidth` of water. */
  shore?: { target: number; entries: ScatterEntry[]; width?: number };
}

/** Stable 0..1 hash for (x, y, seed). Deterministic across reloads/platforms. */
export function scatterHash(x: number, y: number, seed: number): number {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 2246822519)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function pickEntry(entries: ScatterEntry[], h: number): ScatterEntry {
  const total = entries.reduce((sum, entry) => sum + entry.weight, 0);
  let cursor = h * total;
  for (const entry of entries) {
    cursor -= entry.weight;
    if (cursor <= 0) return entry;
  }
  return entries[entries.length - 1];
}

interface TileKeySet {
  has(x: number, y: number): boolean;
  add(x: number, y: number): void;
}

function tileSet(): TileKeySet & { add(x: number, y: number): void } {
  const keys = new Set<string>();
  return {
    has: (x, y) => keys.has(`${x},${y}`),
    add: (x, y) => void keys.add(`${x},${y}`),
  };
}

function markRect(used: TileKeySet, x: number, y: number, w: number, h: number): void {
  for (let ty = y; ty < y + h; ty += 1) {
    for (let tx = x; tx < x + w; tx += 1) used.add(tx, ty);
  }
}

/** Tiles that must stay clear of any scattered detail (in tiles). */
const OBJECT_CLEARANCE = 2;
/** Tiles around a walking path that blocking detail may never occupy. */
const PATH_CLEARANCE = 1;

/**
 * Expands a region with its authored props + deterministic scatter detail.
 * Pure: it never mutates the input map.
 */
export function expandStoryRegionMap(map: StoryRegionMap, spec: RegionScatterSpec): StoryRegionMap {
  const used = tileSet();
  // Authoritative "not open grass" tiles: blockers, water, paths, bridges.
  for (const block of map.blockers) markRect(used, block.x, block.y, block.w, block.h);
  for (const block of map.water) markRect(used, block.x, block.y, block.w, block.h);
  for (const block of map.paths) markRect(used, block.x, block.y, block.w, block.h);
  for (const bridge of map.bridges) markRect(used, bridge.x, bridge.y, bridge.w, bridge.h);

  // Authored props claim their own anchor tiles so scatter never stacks on them.
  for (const prop of map.props) {
    markRect(used, prop.x, prop.y, prop.w ?? 1, prop.h ?? 1);
    // Reserve the row beneath tall props (their visual foot) too.
    markRect(used, prop.x, prop.y - 1, prop.w ?? 1, 1);
  }

  // Keep interactables, exits and landmarks clear so detail never covers a hotspot.
  const centres: Array<{ x: number; y: number }> = [
    ...map.interactables.map((item) => ({ x: item.x / map.tileSize, y: item.y / map.tileSize })),
    ...map.exits.map((exit) => ({ x: exit.x / map.tileSize, y: exit.y / map.tileSize })),
    ...map.landmarks.map((l) => ({ x: l.x, y: l.y })),
    ...map.discoveryZones.map((z) => ({ x: z.x / map.tileSize, y: z.y / map.tileSize })),
  ];
  for (const centre of centres) {
    for (let dy = -OBJECT_CLEARANCE - 1; dy <= OBJECT_CLEARANCE + 1; dy += 1) {
      for (let dx = -OBJECT_CLEARANCE - 1; dx <= OBJECT_CLEARANCE + 1; dx += 1) {
        used.add(Math.round(centre.x + dx), Math.round(centre.y + dy));
      }
    }
  }

  const pathTiles = tileSet();
  for (const block of map.paths) markRect(pathTiles, block.x, block.y, block.w, block.h);

  const additions: StoryProp[] = [];
  const free = (x: number, y: number): boolean =>
    x >= 1 && y >= 1 && x < map.cols - 1 && y < map.rows - 1 && !used.has(x, y);

  const nearPath = (x: number, y: number): boolean => {
    for (let dy = -PATH_CLEARANCE; dy <= PATH_CLEARANCE; dy += 1) {
      for (let dx = -PATH_CLEARANCE; dx <= PATH_CLEARANCE; dx += 1) {
        if (pathTiles.has(x + dx, y + dy)) return true;
      }
    }
    return false;
  };

  const nearWater = (x: number, y: number, width: number): boolean => {
    for (let dy = -width; dy <= width; dy += 1) {
      for (let dx = -width; dx <= width; dx += 1) {
        const tx = x + dx;
        const ty = y + dy;
        if (tx < 0 || ty < 0 || tx >= map.cols || ty >= map.rows) continue;
        // Only water tiles count; bridge tiles are walkable land.
        for (const block of map.water) {
          if (tx >= block.x && tx < block.x + block.w && ty >= block.y && ty < block.y + block.h) {
            const bridged = map.bridges.some(
              (b) => tx >= b.x && tx < b.x + b.w && ty >= b.y && ty < b.y + b.h,
            );
            if (!bridged) return true;
          }
        }
      }
    }
    return false;
  };

  const placeLane = (
    lane: ScatterLane | undefined,
    eligible: (x: number, y: number) => boolean,
  ): void => {
    if (!lane || lane.target <= 0 || lane.entries.length === 0) return;
    const candidates: Array<{ x: number; y: number; score: number }> = [];
    for (let y = 1; y < map.rows - 1; y += 1) {
      for (let x = 1; x < map.cols - 1; x += 1) {
        if (!free(x, y)) continue;
        if (!eligible(x, y)) continue;
        candidates.push({ x, y, score: scatterHash(x, y, spec.seed) });
      }
    }
    // Deterministic order: lowest hash wins, ties broken by position.
    candidates.sort((a, b) => a.score - b.score || a.y - b.y || a.x - b.x);
    let placed = 0;
    for (const tile of candidates) {
      if (placed >= lane.target) break;
      if (used.has(tile.x, tile.y)) continue;
      const entry = pickEntry(lane.entries, scatterHash(tile.x, tile.y, spec.seed + 9157));
      const spread = entry.variantSpread ?? 1;
      const variant = spread > 1 ? Math.floor(scatterHash(tile.x, tile.y, spec.seed + 41) * spread) : 0;
      additions.push({
        kind: entry.kind,
        x: tile.x,
        y: tile.y,
        w: 1,
        h: 1,
        scattered: true,
        ...(entry.ground ? { ground: true } : {}),
        ...(spread > 1 ? { variant } : {}),
        ...(entry.scale ? { scale: entry.scale } : {}),
      });
      used.add(tile.x, tile.y);
      placed += 1;
    }
  };

  // Canopy fill: prop already sits on a blocked forest tile, so it adds mass
  // without changing walkability.
  if (spec.canopy) {
    const canopyCandidates: Array<{ x: number; y: number }> = [];
    for (const block of map.blockers) {
      if (block.kind !== "tree") continue;
      for (let y = block.y; y < block.y + block.h; y += 1) {
        for (let x = block.x; x < block.x + block.w; x += 1) canopyCandidates.push({ x, y });
      }
    }
    canopyCandidates.sort(
      (a, b) =>
        scatterHash(a.x, a.y, spec.seed + 7) - scatterHash(b.x, b.y, spec.seed + 7) ||
        a.y - b.y ||
        a.x - b.x,
    );
    const canopyUsed = new Set<string>();
    let placed = 0;
    for (const tile of canopyCandidates) {
      if (placed >= spec.canopy.target) break;
      const key = `${tile.x},${tile.y}`;
      if (canopyUsed.has(key)) continue;
      canopyUsed.add(key);
      const entry = pickEntry(spec.canopy.entries, scatterHash(tile.x, tile.y, spec.seed + 33));
      const spread = entry.variantSpread ?? 1;
      const variant = spread > 1 ? Math.floor(scatterHash(tile.x, tile.y, spec.seed + 5) * spread) : 0;
      additions.push({
        kind: entry.kind,
        x: tile.x,
        y: tile.y,
        w: 1,
        h: 1,
        scattered: true,
        ...(spread > 1 ? { variant } : {}),
        ...(entry.scale ? { scale: entry.scale } : {}),
      });
      placed += 1;
    }
  }

  // Water-edge vegetation.
  if (spec.shore) {
    const width = spec.shore.width ?? 2;
    placeLane(
      { target: spec.shore.target, entries: spec.shore.entries },
      (x, y) => nearWater(x, y, width) && !nearPath(x, y),
    );
  }

  // Ground cover: safe everywhere on open grass.
  placeLane(spec.ground, () => true);

  // Medium detail: kept off walking paths so it can never seal a route.
  placeLane(spec.detail, (x, y) => !nearPath(x, y) && !nearWater(x, y, 1));

  if (additions.length === 0) return map;
  return { ...map, props: [...map.props, ...additions] };
}

/** Props a region will render, for density tests/audits. */
export function countRegionProps(map: StoryRegionMap): number {
  return map.props.length;
}