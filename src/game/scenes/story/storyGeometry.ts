import type { StoryFacing } from "@/domain/story-mode/storyTypes";

/** Axis-aligned collision box in world pixels. */
export interface StoryBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface StoryFootprint {
  /** Player foot-point in world pixels. */
  x: number;
  y: number;
  /** Collision half-width and half-height of the foot box. */
  halfWidth: number;
  halfHeight: number;
}

export type StoryMove = { x: number; y: number; facing: StoryFacing | null };

/**
 * Normalizes raw directional input into a unit-length move vector plus the
 * facing it implies. Zero input returns a null facing so callers can keep the
 * last facing. Pure and framework-free so it is unit-testable.
 */
export function normalizeMoveInput(inputX: number, inputY: number, previousFacing: StoryFacing): StoryMove {
  const x = Number.isFinite(inputX) ? inputX : 0;
  const y = Number.isFinite(inputY) ? inputY : 0;
  if (x === 0 && y === 0) return { x: 0, y: 0, facing: null };
  const length = Math.hypot(x, y);
  const nx = x / length;
  const ny = y / length;
  const facing: StoryFacing =
    Math.abs(nx) > Math.abs(ny) ? (nx > 0 ? "right" : "left") : ny > 0 ? "down" : "up";
  return { x: nx, y: ny, facing: facing === previousFacing ? null : facing };
}

/** Foot box of the player at a candidate position. */
export function footprintAt(x: number, y: number, halfWidth: number, halfHeight: number): StoryBox {
  return { x: x - halfWidth, y: y - halfHeight, w: halfWidth * 2, h: halfHeight * 2 };
}

function overlaps(a: StoryBox, b: StoryBox): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/**
 * True when the player's foot box at (x, y) stays inside the map and touches
 * no blocker. Axis-separated movement calls this per axis, which lets the
 * player slide along walls instead of sticking.
 */
export function canStandAt(
  x: number,
  y: number,
  footprint: { halfWidth: number; halfHeight: number },
  mapWidth: number,
  mapHeight: number,
  blockers: readonly StoryBox[],
): boolean {
  if (x - footprint.halfWidth < 0 || x + footprint.halfWidth > mapWidth) return false;
  if (y - footprint.halfHeight < 0 || y + footprint.halfHeight > mapHeight) return false;
  const box = footprintAt(x, y, footprint.halfWidth, footprint.halfHeight);
  return !blockers.some((blocker) => overlaps(box, blocker));
}

/** Foot-point depth so actor/object draw order matches top-down overlap. */
export function depthFor(footY: number): number {
  return footY;
}

/** Camera zoom that keeps a readable view on small screens and wide desktops. */
export function cameraZoomFor(width: number, height: number): number {
  const zoom = Math.min(width / 760, height / 520);
  return Math.min(1.25, Math.max(0.72, Number.isFinite(zoom) ? zoom : 1));
}