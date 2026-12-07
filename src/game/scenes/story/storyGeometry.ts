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

/**
 * Sprint + stamina tuning (single source of truth for Story Mode).
 * All rates are per-second; the scene steps this with clamped frame delta,
 * so sprint speed never depends on frame rate and diagonals get no boost
 * (`normalizeMoveInput` already unit-normalizes the move vector).
 */
export const STORY_SPRINT_CONFIG = {
  maxStamina: 100,
  drainPerSecond: 22,
  regenPerSecond: 14,
  recoveryDelayMs: 700,
  /** Stamina needed to *start* sprinting again after exhaustion. */
  minStaminaToStart: 10,
  speedMultiplier: 1.6,
} as const;

export interface StoryStaminaState {
  stamina: number;
  exhausted: boolean;
  sprinting: boolean;
  lastDrainMs: number;
}

export function createStoryStaminaState(): StoryStaminaState {
  return { stamina: STORY_SPRINT_CONFIG.maxStamina, exhausted: false, sprinting: false, lastDrainMs: -10_000 };
}

export interface StoryStaminaStepInput {
  wantSprint: boolean;
  moving: boolean;
  /** Frame delta in ms; clamped to 0..100 so tab-switch spikes never drain/regenerate a burst. */
  dtMs: number;
  nowMs: number;
}

/**
 * Advances stamina one frame. Sprinting drains only while moving; regen
 * starts after `recoveryDelayMs` without draining. Hitting 0 latches
 * `exhausted` until stamina recovers to `minStaminaToStart`, so a flickering
 * Shift key cannot bypass the threshold. Pure and deterministic.
 */
export function stepStoryStamina(
  state: StoryStaminaState,
  input: StoryStaminaStepInput,
): StoryStaminaState {
  const cfg = STORY_SPRINT_CONFIG;
  const dtMs = Number.isFinite(input.dtMs) ? Math.min(100, Math.max(0, input.dtMs)) : 0;
  const dtSec = dtMs / 1000;
  const nowMs = Number.isFinite(input.nowMs) ? input.nowMs : state.lastDrainMs;
  let { stamina, exhausted, sprinting, lastDrainMs } = state;

  const canSprint =
    input.wantSprint &&
    input.moving &&
    !exhausted &&
    stamina > 0 &&
    (sprinting || stamina >= cfg.minStaminaToStart);

  if (canSprint) {
    stamina = Math.max(0, stamina - cfg.drainPerSecond * dtSec);
    lastDrainMs = nowMs;
    sprinting = stamina > 0;
    if (stamina <= 0) exhausted = true;
  } else {
    sprinting = false;
    if (nowMs - lastDrainMs >= cfg.recoveryDelayMs) {
      stamina = Math.min(cfg.maxStamina, stamina + cfg.regenPerSecond * dtSec);
    }
    if (exhausted && stamina >= cfg.minStaminaToStart) exhausted = false;
  }

  return { stamina, exhausted, sprinting, lastDrainMs };
}

/** Camera zoom that keeps a readable view on small screens and wide desktops. */
export function cameraZoomFor(width: number, height: number): number {
  const zoom = Math.min(width / 760, height / 520);
  return Math.min(1.25, Math.max(0.72, Number.isFinite(zoom) ? zoom : 1));
}