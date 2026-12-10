import type { StoryBox } from "./storyGeometry";

/**
 * Collision-debug overlay renderer (developer tool, drawn in a dedicated
 * Phaser Graphics layer owned by one scene instance).
 *
 * KEY INVARIANT — the overlay is *red* and *blue*, never green. Woodland maps
 * are full of green (grass, canopies, hedges, water tints) so a green grid is
 * indistinguishable from foliage; that ambiguity is what makes a leaked
 * overlay look like "the map turned green". Using high-contrast magenta/cyan
 * means:
 *
 *   - any overlay that is drawn is unmistakably a developer tool, and
 *   - visual QA can assert that no overlay colour is present in the frame.
 */
export type DebugDrawGraphics = {
  clear: () => unknown;
  lineStyle: (width: number, color: number, alpha?: number) => unknown;
  strokeRect: (x: number, y: number, w: number, h: number) => unknown;
  lineBetween: (x1: number, y1: number, x2: number, y2: number) => unknown;
  fillStyle: (color: number, alpha?: number) => unknown;
  fillCircle?: (x: number, y: number, radius: number) => unknown;
};

/** Solid collision boxes (red). */
export const DEBUG_COLLIDER_COLOR = 0xff2d55;
/** Walkable water crossings (blue). */
export const DEBUG_BRIDGE_COLOR = 0x2d8cff;
/** Player foot box (cyan). */
export const DEBUG_FOOT_COLOR = 0x35e6ff;
/** Tile grid (pale grey). */
export const DEBUG_GRID_COLOR = 0xffffff;

export interface DebugOverlayInput {
  blockers: readonly StoryBox[];
  bridges: readonly StoryBox[];
  player: { x: number; y: number };
  footHalfWidth: number;
  footHalfHeight: number;
  map: { cols: number; rows: number; tileSize: number };
  /** Optional projection from logical world pixels to screen pixels. */
  project?: (x: number, y: number) => { x: number; y: number };
}

/** Draws the full overlay from the authoritative collision data. */
export function drawCollisionDebugOverlay(g: DebugDrawGraphics, input: DebugOverlayInput): void {
  g.clear();

  const toScreen = input.project ?? ((x: number, y: number) => ({ x, y }));

  /** Stroke one logical axis-aligned box; projects corners when a projection is given. */
  const strokeProjectedRect = (x: number, y: number, w: number, h: number): void => {
    if (!input.project) {
      g.strokeRect(x, y, w, h);
      return;
    }
    const tl = toScreen(x, y);
    const tr = toScreen(x + w, y);
    const br = toScreen(x + w, y + h);
    const bl = toScreen(x, y + h);
    g.lineBetween(tl.x, tl.y, tr.x, tr.y);
    g.lineBetween(tr.x, tr.y, br.x, br.y);
    g.lineBetween(br.x, br.y, bl.x, bl.y);
    g.lineBetween(bl.x, bl.y, tl.x, tl.y);
  };

  g.lineStyle(1, DEBUG_COLLIDER_COLOR, 0.9);
  for (const box of input.blockers) strokeProjectedRect(box.x, box.y, box.w, box.h);

  g.lineStyle(1, DEBUG_BRIDGE_COLOR, 0.9);
  for (const bridge of input.bridges) strokeProjectedRect(bridge.x, bridge.y, bridge.w, bridge.h);

  g.lineStyle(1.2, DEBUG_FOOT_COLOR, 0.95);
  const footX = input.player.x - input.footHalfWidth;
  const footY = input.player.y - input.footHalfHeight;
  strokeProjectedRect(footX, footY, input.footHalfWidth * 2, input.footHalfHeight * 2);

  const { cols, rows, tileSize } = input.map;
  g.lineStyle(1, DEBUG_GRID_COLOR, 0.12);
  for (let y = 0; y <= rows; y += 1) {
    const a = toScreen(0, y * tileSize);
    const b = toScreen(cols * tileSize, y * tileSize);
    g.lineBetween(a.x, a.y, b.x, b.y);
  }
  for (let x = 0; x <= cols; x += 1) {
    const a = toScreen(x * tileSize, 0);
    const b = toScreen(x * tileSize, rows * tileSize);
    g.lineBetween(a.x, a.y, b.x, b.y);
  }
}
