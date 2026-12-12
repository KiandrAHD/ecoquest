import type { StoryBlock, StoryBridge, StoryProp, StoryRegionMap } from "./regionMaps";
import { canStandAt } from "@/game/scenes/story/storyGeometry";
import { findGridPath } from "@/game/systems/navigation/gridAStar";

/** Player foot box. Navigation and pixel movement must use this same footprint. */
export const STORY_PLAYER_FOOTPRINT = { halfWidth: 10, halfHeight: 7 } as const;

/**
 * Authoritative Story Mode collision model (pure, Phaser-free).
 *
 * One source of truth is shared by three consumers:
 *   1. `StoryWorldScene` player movement (pixel AABB against `storyCollisionBoxes`).
 *   2. `storyNavigation.ts` A* routing + minimap (tile walkability).
 *   3. Collision debug overlay (renders the exact same boxes).
 *
 * Visual geometry and collision geometry are deliberately separate concepts:
 *   - a tree's canopy overhangs the player, only its trunk base blocks;
 *   - a house's roof overhangs, only the building footprint blocks;
 *   - flowers / grass / decals never block.
 *
 * All coordinates here are map tiles. `StoryBlock` uses the same convention as
 * `regionMaps.ts`: `x,y` is the top-left tile and `w,h` the tile extent.
 */

/** Base (trunk / footprint) collision box per prop kind, in tiles. */
const PROP_FOOTPRINT: Record<string, { w: number; h: number }> = {
  "tree-large": { w: 1, h: 1 },
  "tree-small": { w: 1, h: 1 },
  bush: { w: 1, h: 1 },
  flowers: { w: 0, h: 0 },
  "garden-bed": { w: 0, h: 0 },
  fence: { w: 1, h: 1 },
  gate: { w: 1, h: 1 },
  bench: { w: 1, h: 1 },
  lamp: { w: 1, h: 1 },
  sign: { w: 1, h: 1 },
  board: { w: 1, h: 1 },
  crate: { w: 1, h: 1 },
  barrel: { w: 1, h: 1 },
  stall: { w: 2, h: 1 },
  well: { w: 2, h: 1 },
  "house-small": { w: 3, h: 2 },
  barn: { w: 3, h: 2 },
  hedge: { w: 1, h: 1 },
  "rock-cluster": { w: 1, h: 1 },
  "solar-panel": { w: 3, h: 1 },
  "compass-stone": { w: 1, h: 1 },
  "sick-tree": { w: 1, h: 1 },
  "fallen-log": { w: 2, h: 1 },
  // Biome vegetation — trees/palms/bamboo block at the trunk tile.
  palm: { w: 1, h: 1 },
  bamboo: { w: 1, h: 1 },
  banana: { w: 1, h: 1 },
  pine: { w: 1, h: 1 },
  "ancient-tree": { w: 1, h: 1 },
  // Town structures.
  cart: { w: 2, h: 1 },
  signpost: { w: 1, h: 1 },
  haystack: { w: 1, h: 1 },
  "trash-bin": { w: 1, h: 1 },
  // Ruins.
  "ruin-pillar": { w: 1, h: 1 },
  "ruin-wall": { w: 3, h: 1 },
  "standing-stone": { w: 1, h: 1 },
  statue: { w: 1, h: 1 },
  "rock-large": { w: 1, h: 1 },
  cliff: { w: 2, h: 1 },
  "water-gauge": { w: 1, h: 1 },
  dock: { w: 2, h: 1 },
  "sorting-station": { w: 2, h: 1 },
  awning: { w: 1, h: 1 },
  "crate-stack": { w: 1, h: 1 },
  basket: { w: 1, h: 1 },
  "market-umbrella": { w: 1, h: 1 },
  "solar-mast": { w: 1, h: 1 },
  "battery-unit": { w: 1, h: 1 },
  obelisk: { w: 1, h: 1 },
  "stone-wall": { w: 2, h: 1 },
};

/**
 * Kinds that never block movement: pure ground decoration.
 * Everything else in `PROP_FOOTPRINT` blocks by default.
 */
const NON_BLOCKING = new Set<string>([
  "flowers",
  "garden-bed",
  "silt-mound",
  "algae-patch",
  "river-foam",
  "logbook",
  "fern",
  "mushrooms",
  "roots",
  "canopy-shadow",
  // A wooden gateway arch is walked under, never into.
  "arch-gate",
  // Biome ground cover.
  "reed",
  "fern-cluster",
  "flowering-bush",
  "moss-rock",
  "vine",
  // Small street furniture is decorative, never a wall.
  "pot",
  "planter",
  "chair",
  "table",
  // Atmosphere layers are always non-solid.
  "waterfall",
  "cloud",
  "mist",
  "alpine-shrub",
  "dry-grass",
  "wildflower",
  "log-pile",
  "stump",
  "cobble",
  "gravel",
  "giant-root",
]);

/**
 * Gates are walkable only when their authored state explicitly allows it.
 * `StoryProp.collide` is the authoring switch: `false` = open/walkable,
 * `true` = solid. A gate without an explicit switch defaults to solid.
 */
function gateIsOpen(prop: StoryProp): boolean {
  return prop.collide === false;
}

/** Collision boxes (tiles) contributed by a single prop. */
export function propCollisionBoxes(prop: StoryProp): StoryBlock[] {
  if (prop.kind === "gate" && gateIsOpen(prop)) return [];
  if (prop.collide === false) return [];
  if (prop.collide !== true && NON_BLOCKING.has(prop.kind)) return [];
  const defaults = PROP_FOOTPRINT[prop.kind] ?? { w: 1, h: 1 };
  const w = prop.w ?? defaults.w;
  const h = prop.h ?? defaults.h;
  if (w <= 0 || h <= 0) return [];
  // The prop's authored `y` is its foot row; the collision base sits on that row.
  return [
    {
      x: prop.x,
      y: prop.y - h + 1,
      w,
      h,
      kind: prop.kind === "rock-cluster" ? "rock" : prop.kind.startsWith("tree") ? "tree" : "building",
    },
  ];
}

/** Every solid tile source on the map: authored blockers + prop bases. */
export function storyCollisionBlocks(map: StoryRegionMap): StoryBlock[] {
  const authored = map.blockers.map((block) => {
    // Canopy/roof art may be drawn large; only the base blocks movement.
    // Authored tree blocks are canopy footprints → keep just the trunk tile.
    if (block.kind === "tree") {
      const trunkX = block.x + Math.floor(block.w / 2);
      return { ...block, x: trunkX, y: block.y + block.h - 1, w: 1, h: 1 };
    }
    return block;
  });
  // Movement needs the same water rule as A*: add only water tiles not covered
  // by a bridge. Rectangles cannot represent holes for bridges safely.
  const water: StoryBlock[] = [];
  for (const block of map.water) {
    for (let y = block.y; y < block.y + block.h; y += 1) {
      for (let x = block.x; x < block.x + block.w; x += 1) {
        if (!bridgeCoversTile(map.bridges ?? [], x, y)) water.push({ x, y, w: 1, h: 1, kind: "water" });
      }
    }
  }
  return [...authored, ...water, ...(map.props ?? []).flatMap(propCollisionBoxes)];
}

/** True when a tile is inside any of the given blocks. */
export function blockCoversTile(blocks: readonly StoryBlock[], x: number, y: number): boolean {
  return blocks.some(
    (block) => x >= block.x && x < block.x + block.w && y >= block.y && y < block.y + block.h,
  );
}

export function bridgeCoversTile(bridges: readonly StoryBridge[], x: number, y: number): boolean {
  return bridges.some(
    (bridge) => x >= bridge.x && x < bridge.x + bridge.w && y >= bridge.y && y < bridge.y + bridge.h,
  );
}

/** Water is solid unless a bridge crosses that exact tile. */
export function isWaterTile(map: StoryRegionMap, x: number, y: number): boolean {
  if (!blockCoversTile(map.water, x, y)) return false;
  return !bridgeCoversTile(map.bridges ?? [], x, y);
}

/**
 * Tile-level walkability, the single rule set used by A* and the minimap.
 * Player movement uses the same data through `storyCollisionBoxes` pixels.
 */
export function storyTileWalkable(map: StoryRegionMap, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= map.cols || y >= map.rows) return false;
  const blockers = storyCollisionPixels(map);
  return canStandAt(
    x * map.tileSize + map.tileSize / 2,
    y * map.tileSize + map.tileSize / 2,
    STORY_PLAYER_FOOTPRINT,
    map.cols * map.tileSize,
    map.rows * map.tileSize,
    blockers,
  );
}

/** Returns a `(x, y) => boolean` predicate bound to one map (stable identity). */
export function makeTileWalkable(map: StoryRegionMap): (x: number, y: number) => boolean {
  const blockers = storyCollisionPixels(map);
  return (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= map.cols || y >= map.rows) return false;
    return canStandAt(
      x * map.tileSize + map.tileSize / 2,
      y * map.tileSize + map.tileSize / 2,
      STORY_PLAYER_FOOTPRINT,
      map.cols * map.tileSize,
      map.rows * map.tileSize,
      blockers,
    );
  };
}

/** Pixel rectangle of a block, used by the scene for collision boxes. */
export function blockToPixels(block: StoryBlock, tileSize: number): { x: number; y: number; w: number; h: number } {
  return { x: block.x * tileSize, y: block.y * tileSize, w: block.w * tileSize, h: block.h * tileSize };
}

/** Every solid collision box in world pixels (player movement + debug overlay). */
export function storyCollisionPixels(
  map: StoryRegionMap,
): Array<{ x: number; y: number; w: number; h: number }> {
  return storyCollisionBlocks(map).map((block) => blockToPixels(block, map.tileSize));
}

/** Bridge rectangles in world pixels (debug overlay + minimap highlights). */
export function storyBridgePixels(map: StoryRegionMap): Array<{ x: number; y: number; w: number; h: number }> {
  return (map.bridges ?? []).map((bridge) => blockToPixels({ ...bridge, kind: "path" }, map.tileSize));
}

/**
 * Nearest walkable tile to `(x, y)` (searching outward), used to resolve an
 * objective whose target sits inside a solid footprint (well, stall, house) and
 * to recover a spawn/checkpoint that became invalid.
 */
export function nearestWalkableTile(
  map: StoryRegionMap,
  x: number,
  y: number,
  maxRadius = 6,
): { x: number; y: number } | null {
  const walkable = makeTileWalkable(map);
  for (let radius = 0; radius <= maxRadius; radius += 1) {
    for (let dy = -radius; dy <= radius; dy += 1) {
      for (let dx = -radius; dx <= radius; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
        const tx = x + dx;
        const ty = y + dy;
        if (walkable(tx, ty)) return { x: tx, y: ty };
      }
    }
  }
  return null;
}

/** Test-only helper: is the tile covered by a *prop* (not an authored blocker)? */
export function propBlocksTile(map: StoryRegionMap, x: number, y: number): boolean {
  return (map.props ?? []).some((prop) => blockCoversTile(propCollisionBoxes(prop), x, y));
}

function blockerAt(map: StoryRegionMap, x: number, y: number): StoryBlock | null {
  return (
    storyCollisionBlocks(map).find((block) => blockCoversTile([block], x, y)) ??
    (map.water.some((block) => blockCoversTile([block], x, y)) ? ({ x, y, w: 1, h: 1, kind: "water" } as StoryBlock) : null)
  );
}

export interface StoryReachabilityDiagnostic {
  startTile: { x: number; y: number };
  targetTile: { x: number; y: number };
  reachable: boolean;
  candidateTiles: Array<{ x: number; y: number; walkable: boolean; blockingKind?: StoryBlock["kind"] }>;
  bridgeTiles: Array<{ x: number; y: number }>;
}

/** Dry-run diagnostic for why a target can or cannot be reached (tests/QA only). */
export function diagnoseStoryReachability(
  map: StoryRegionMap,
  startTile: { x: number; y: number },
  targetTile: { x: number; y: number },
): StoryReachabilityDiagnostic {
  const walkable = makeTileWalkable(map);
  const candidates: StoryReachabilityDiagnostic["candidateTiles"] = [];
  for (let dy = -3; dy <= 3; dy += 1) {
    for (let dx = -3; dx <= 3; dx += 1) {
      const x = targetTile.x + dx;
      const y = targetTile.y + dy;
      const blocker = blockerAt(map, x, y);
      candidates.push({ x, y, walkable: walkable(x, y), ...(blocker ? { blockingKind: blocker.kind } : {}) });
    }
  }
  const reachable = candidates.some(
    (tile) =>
      tile.walkable &&
      findGridPath(startTile, { x: tile.x, y: tile.y }, {
        width: map.cols,
        height: map.rows,
        isWalkable: (point) => walkable(point.x, point.y),
      }) !== null,
  );
  const bridgeTiles: Array<{ x: number; y: number }> = [];
  for (const bridge of map.bridges ?? []) {
    for (let y = bridge.y; y < bridge.y + bridge.h; y += 1) {
      for (let x = bridge.x; x < bridge.x + bridge.w; x += 1) bridgeTiles.push({ x, y });
    }
  }
  return { startTile: { ...startTile }, targetTile: { ...targetTile }, reachable, candidateTiles: candidates, bridgeTiles };
}
