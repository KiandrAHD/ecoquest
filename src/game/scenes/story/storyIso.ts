import type { StoryFacing } from "@/domain/story-mode/storyTypes";

/**
 * Story Mode isometric 2.5D projection (pure, Phaser-free).
 *
 * The transformation deliberately introduces **no new gameplay coordinate
 * system**. Story Mode stays authoritative in *logical world pixels*:
 * movement, collision, A*, interactables, exits and the save checkpoint are
 * all unchanged. Only presentation is projected.
 *
 * The projection matches the Campaign toolkit (`src/game/art/iso.ts`):
 *
 *   screenX = originX + (gx - gy) * tileW / 2
 *   screenY = originY + (gx + gy) * tileH / 2 - elevation
 *
 * where `(gx, gy)` are grid tiles. Logical world pixels convert to grid by
 * dividing by the map's tile size, so `worldToScreen` and `screenToWorld` are
 * exact inverses of each other (at elevation 0).
 *
 * Every helper here is unit-tested. The renderer must never invent geometry;
 * it projects through these functions.
 */

/** 2:1 diamond tile metrics shared with Campaign. */
export const STORY_ISO = {
  tileW: 64,
  tileH: 32,
  /** Height of one elevation step in screen pixels. */
  elevationStep: 15,
  /** Visible soil thickness drawn under every land tile. */
  tileThickness: 22,
} as const;

export interface IsoProjection {
  originX: number;
  originY: number;
  tileW: number;
  tileH: number;
  /** Logical world pixels per tile. */
  tileSize: number;
}

export interface IsoBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Builds the projection for a `cols × rows` tile map. The origin is chosen so
 * the projected diamond sits fully inside positive screen space, with headroom
 * at the top for tall props drawn above their tile.
 */
export function createIsoProjection(
  cols: number,
  rows: number,
  tileSize: number,
  options: { marginX?: number; marginTop?: number } = {},
): IsoProjection {
  // `cols` is part of the public map-shape contract. Horizontal origin is
  // determined by rows (leftmost gy vertex); width belongs in projectedBounds.
  void cols;
  const marginX = options.marginX ?? 40;
  const marginTop = options.marginTop ?? 220;
  return {
    // Leftmost diamond vertex lands at x = marginX.
    originX: (Math.max(1, rows) * STORY_ISO.tileW) / 2 + marginX,
    originY: marginTop,
    tileW: STORY_ISO.tileW,
    tileH: STORY_ISO.tileH,
    tileSize,
  };
}

// --- grid <-> screen --------------------------------------------------------

export function gridToScreen(
  p: IsoProjection,
  gx: number,
  gy: number,
  elevation = 0,
): { x: number; y: number } {
  return {
    x: p.originX + (gx - gy) * (p.tileW / 2),
    y: p.originY + (gx + gy) * (p.tileH / 2) - elevation,
  };
}

export function screenToGrid(p: IsoProjection, sx: number, sy: number): { gx: number; gy: number } {
  const dx = (sx - p.originX) / (p.tileW / 2);
  const dy = (sy - p.originY) / (p.tileH / 2);
  return { gx: (dy + dx) / 2, gy: (dy - dx) / 2 };
}

// --- logical world pixels <-> screen ---------------------------------------

export function worldToScreen(
  p: IsoProjection,
  wx: number,
  wy: number,
  elevation = 0,
): { x: number; y: number } {
  return gridToScreen(p, wx / p.tileSize, wy / p.tileSize, elevation);
}

export function screenToWorld(p: IsoProjection, sx: number, sy: number): { x: number; y: number } {
  const grid = screenToGrid(p, sx, sy);
  return { x: grid.gx * p.tileSize, y: grid.gy * p.tileSize };
}

// --- world pixels <-> grid tiles -------------------------------------------

export function worldPositionToGrid(
  tileSize: number,
  wx: number,
  wy: number,
): { gx: number; gy: number } {
  return { gx: wx / tileSize, gy: wy / tileSize };
}

export function gridToWorldPosition(
  tileSize: number,
  gx: number,
  gy: number,
): { x: number; y: number } {
  return { x: gx * tileSize, y: gy * tileSize };
}

// --- bounds + depth ---------------------------------------------------------

/**
 * Axis-aligned screen bounds of the projected diamond, including a padding so
 * tall edge props and the top of the map are not clipped by the camera.
 */
export function projectedBounds(p: IsoProjection, cols: number, rows: number, padding = 80): IsoBounds {
  const c = Math.max(1, cols);
  const r = Math.max(1, rows);
  const minX = p.originX - (r * p.tileW) / 2 - padding;
  const maxX = p.originX + (c * p.tileW) / 2 + padding;
  const minY = p.originY - padding;
  const maxY = p.originY + ((c + r) * p.tileH) / 2 + padding;
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

/**
 * Painter's-algorithm depth for a logical world point. Equals the projected
 * baseline screenY of the foot point, so depth is monotonic with `(gx + gy)`.
 * The renderer and actors must both use this for a consistent draw order.
 */
export function isoDepth(p: IsoProjection, wx: number, wy: number): number {
  return p.originY + ((wx / p.tileSize) + (wy / p.tileSize)) * (p.tileH / 2);
}

/** Depth for a raw screen baseline (actor already in screen space). */
export function isoDepthForScreen(screenY: number): number {
  return screenY;
}

// --- input ------------------------------------------------------------------

/**
 * Converts a screen-space input direction (screen +y is down, as produced by
 * the keyboard and the virtual joystick) into a unit *world* direction.
 *
 * Iso is not conformal, so a straight screen push is not a straight world
 * push; this inverse-transform keeps "up" meaning "up the screen" for the
 * player, while movement still happens on the logical world axes.
 */
export function screenDirectionToWorld(dirX: number, dirY: number, tileW = STORY_ISO.tileW, tileH = STORY_ISO.tileH): { x: number; y: number } {
  const x = Number.isFinite(dirX) ? dirX : 0;
  const y = Number.isFinite(dirY) ? dirY : 0;
  if (x === 0 && y === 0) return { x: 0, y: 0 };
  // Inverse of the projection's linear part (see `screenToGrid`): scale cancels
  // for a pure direction, only the tile aspect ratio matters.
  const gx = x / tileW + y / tileH;
  const gy = -x / tileW + y / tileH;
  const length = Math.hypot(gx, gy);
  if (length === 0) return { x: 0, y: 0 };
  return { x: gx / length, y: gy / length };
}

/**
 * Length of a unit *world* direction once projected to the screen.
 *
 * Iso is not conformal: a world +x step is faster on screen than a world +y
 * step. Dividing the world step by this factor keeps the on-screen walking
 * speed identical for every direction, including the screen-relative diagonals
 * produced by `screenDirectionToWorld`. Without it, "walk right" would be
 * twice as fast as "walk up".
 */
export function worldDirectionScreenScale(dirX: number, dirY: number): number {
  const x = Number.isFinite(dirX) ? dirX : 0;
  const y = Number.isFinite(dirY) ? dirY : 0;
  return Math.hypot(x - y, (x + y) / 2);
}

/**
 * Cardinal facing implied by a world direction, for the four-direction sprite
 * art. Ties resolve to the vertical axis, matching Campaign's character art.
 */
export function isoFacingForWorld(dx: number, dy: number): StoryFacing {
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? "right" : "left";
  if (Math.abs(dy) > Math.abs(dx)) return dy > 0 ? "down" : "up";
  // Perfect diagonal (e.g. screen-up in iso): prefer vertical.
  if (dy !== 0) return dy > 0 ? "down" : "up";
  return dx > 0 ? "right" : "left";
}
