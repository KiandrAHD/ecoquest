import Phaser from "phaser";
import { ISO_COLORS } from "@/game/art/iso";
import type { StoryWildlifeDefinition } from "@/data/story-mode/wildlifeDefinitions";

/**
 * Ambient fauna layer for Story Mode.
 *
 * Wildlife is presentation only: no physics body, no collision, no gameplay
 * authority. Positions are logical world pixels owned by the scene; this file
 * draws the species and steps its deterministic wander. Placement is authored
 * (`seed`) and motion is driven by the species seed + time, never
 * `Math.random`, so every replay of the same map looks the same.
 */
export interface StoryWildlifeActor {
  definition: StoryWildlifeDefinition;
  graphics: Phaser.GameObjects.Graphics;
  container: Phaser.GameObjects.Container;
  /** Logical world position (never screen). */
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  /** Seeded phase offset so two deer never animate in lockstep. */
  phase: number;
  moving: boolean;
  targetX: number;
  targetY: number;
  waitUntil: number;
  destroy(): void;
}

function seededUnit(seed: number): number {
  // Mulberry32-style deterministic 0..1 from an integer seed.
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Deterministic species art. Drawn around the projected foot point. */
export function drawWildlife(
  g: Phaser.GameObjects.Graphics,
  definition: StoryWildlifeDefinition,
  phase: number,
): void {
  g.clear();
  const flap = Math.sin(phase) * 3;
  const bob = Math.sin(phase * 0.7) * 1.2;
  switch (definition.behavior) {
    case "fly":
      g.fillStyle(0xffe07a, 0.85);
      g.fillEllipse(-5, -9 - flap, 10, 7);
      g.fillEllipse(5, -9 + flap, 10, 7);
      g.fillStyle(ISO_COLORS.hairDark, 1);
      g.fillCircle(0, -8 + bob, 2.6);
      break;
    case "swim":
      g.fillStyle(ISO_COLORS.waterLight, 0.45);
      g.fillEllipse(0, 1, 24, 5);
      g.fillStyle(0xf3c9a3, 1);
      g.fillEllipse(-2, -4 + bob, 13, 7);
      g.fillStyle(ISO_COLORS.kioskRed, 1);
      g.fillTriangle(5, -4, 13, -9, 13, 1);
      break;
    case "perch":
      g.lineStyle(2, ISO_COLORS.trunkDark, 1);
      g.lineBetween(-11, 1, 11, 1);
      g.fillStyle(ISO_COLORS.roofBlue, 1);
      g.fillEllipse(0, -8 + bob, 12, 10);
      g.fillStyle(ISO_COLORS.paper, 1);
      g.fillCircle(4, -11 + bob, 3);
      g.fillStyle(ISO_COLORS.kioskOrange, 1);
      g.fillTriangle(7, -11 + bob, 11, -10 + bob, 7, -9 + bob);
      break;
    case "graze":
      g.fillStyle(ISO_COLORS.shadow, 0.16);
      g.fillEllipse(1, 1, 20, 6);
      g.fillStyle(0xb9825c, 1);
      g.fillEllipse(0, -8 + bob, 18, 12);
      g.fillStyle(0xd9a377, 1);
      g.fillEllipse(-2, -11 + bob, 12, 6);
      g.fillStyle(ISO_COLORS.skin, 1);
      g.fillCircle(8, -14 + bob, 5);
      g.fillStyle(ISO_COLORS.trunkDark, 1);
      g.fillRect(-6, -3, 2, 5);
      g.fillRect(4, -3, 2, 5);
      break;
    default:
      g.fillStyle(ISO_COLORS.shadow, 0.16);
      g.fillEllipse(1, 1, 18, 5);
      g.fillStyle(0x69a85a, 1);
      g.fillEllipse(0, -7 + bob, 16, 10);
      g.fillStyle(ISO_COLORS.skin, 1);
      g.fillCircle(6, -11 + bob, 4);
      break;
  }
}

export function createWildlifeActor(
  scene: Phaser.Scene,
  definition: StoryWildlifeDefinition,
  screen: { x: number; y: number },
): StoryWildlifeActor {
  const graphics = scene.add.graphics();
  drawWildlife(graphics, definition, definition.seed);
  const container = scene.add.container(screen.x, screen.y, [graphics]).setDepth(screen.y);
  const actor: StoryWildlifeActor = {
    definition,
    graphics,
    container,
    x: definition.x,
    y: definition.y,
    homeX: definition.x,
    homeY: definition.y,
    phase: definition.seed,
    moving: false,
    targetX: definition.x,
    targetY: definition.y,
    waitUntil: 0,
    destroy: () => {
      container.destroy(true);
    },
  };
  return actor;
}

/** Radius fauna may roam around its authored post (logical world pixels). */
const WILDLIFE_ROAM = 26;

/**
 * Steps one actor. `frozen` (pause/dialogue/reduced motion) keeps it alive but
 * stationary, exactly like NPC breathing. Deterministic: every decision is
 * derived from the species seed and the current time bucket.
 */
export function stepWildlife(
  actor: StoryWildlifeActor,
  nowMs: number,
  deltaMs: number,
  frozen: boolean,
): void {
  actor.phase += deltaMs * 0.006;
  const definition = actor.definition;
  // Flap/bob only: the sprite re-draws at its seeded cadence.
  if (definition.behavior === "fly" || definition.behavior === "swim") {
    drawWildlife(actor.graphics, definition, actor.phase);
  } else if (Math.floor(nowMs / 260) !== Math.floor((nowMs - deltaMs) / 260)) {
    drawWildlife(actor.graphics, definition, actor.phase);
  }
  if (frozen) return;

  if (actor.moving) {
    const dx = actor.targetX - actor.x;
    const dy = actor.targetY - actor.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1.5) {
      actor.moving = false;
      actor.waitUntil = nowMs + 1800 + seededUnit(definition.seed + Math.floor(nowMs / 1000)) * 3200;
      return;
    }
    const step = (Math.min(deltaMs, 50) / 1000) * 22;
    actor.x += (dx / dist) * Math.min(step, dist);
    actor.y += (dy / dist) * Math.min(step, dist);
    return;
  }
  if (nowMs < actor.waitUntil) return;
  const bucket = Math.floor(nowMs / 700);
  const angle = seededUnit(definition.seed + bucket) * Math.PI * 2;
  const radius = WILDLIFE_ROAM * (0.4 + seededUnit(definition.seed + bucket * 7) * 0.6);
  actor.targetX = actor.homeX + Math.cos(angle) * radius;
  actor.targetY = actor.homeY + Math.sin(angle) * radius;
  actor.moving = true;
}
