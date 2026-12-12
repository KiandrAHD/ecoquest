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

/** Small hopping/skimming insect. */
function drawInsect(g: Phaser.GameObjects.Graphics, wingColor: number, bodyColor: number, phase: number, size = 1): void {
  const flap = Math.sin(phase) * 3;
  g.fillStyle(wingColor, 0.85);
  g.fillEllipse(-5 * size, -9 * size - flap, 10 * size, 7 * size);
  g.fillEllipse(5 * size, -9 * size + flap, 10 * size, 7 * size);
  g.fillStyle(bodyColor, 1);
  g.fillCircle(0, -8 * size, 2.6 * size);
}

/** Perched songbird with a branch. */
function drawPerchedBird(g: Phaser.GameObjects.Graphics, body: number, wing: number, beak: number, phase: number): void {
  const bob = Math.sin(phase * 0.7) * 1.2;
  g.lineStyle(2, ISO_COLORS.trunkDark, 1);
  g.lineBetween(-11, 1, 11, 1);
  g.fillStyle(wing, 1);
  g.fillEllipse(-3, -7 + bob, 9, 7);
  g.fillStyle(body, 1);
  g.fillEllipse(1, -8 + bob, 11, 9);
  g.fillStyle(ISO_COLORS.paper, 1);
  g.fillCircle(5, -11 + bob, 2.8);
  g.fillStyle(beak, 1);
  g.fillTriangle(8, -11 + bob, 12, -10 + bob, 8, -9 + bob);
}

/** Ground quadruped (deer, hare, goat, cat, dog, boar...). */
function drawQuadruped(
  g: Phaser.GameObjects.Graphics,
  body: number,
  highlight: number,
  phase: number,
  options: { size?: number; horns?: boolean; ears?: "long" | "round" | "none"; snout?: boolean } = {},
): void {
  const size = options.size ?? 1;
  const bob = Math.sin(phase * 0.7) * 1.2;
  g.fillStyle(ISO_COLORS.shadow, 0.16);
  g.fillEllipse(1, 1, 20 * size, 6 * size);
  g.fillStyle(body, 1);
  g.fillEllipse(0, -8 * size + bob, 18 * size, 12 * size);
  g.fillStyle(highlight, 1);
  g.fillEllipse(-2, -11 * size + bob, 12 * size, 6 * size);
  g.fillStyle(ISO_COLORS.trunkDark, 1);
  for (const dx of [-6, -1, 4]) g.fillRect(dx * size, (-3 + bob * 0.5) * size, 2 * size, 5 * size);
  g.fillStyle(body, 1);
  g.fillCircle(8 * size, -14 * size + bob, 5 * size);
  g.fillStyle(highlight, 1);
  g.fillCircle(9 * size, -15 * size + bob, 3 * size);
  if (options.snout) {
    g.fillStyle(highlight, 1);
    g.fillEllipse(12 * size, -12 * size + bob, 6 * size, 4 * size);
  }
  if (options.ears === "long") {
    g.fillStyle(body, 1);
    g.fillTriangle(5 * size, -18 * size + bob, 7 * size, -25 * size + bob, 9 * size, -17 * size + bob);
    g.fillTriangle(9 * size, -18 * size + bob, 11 * size, -24 * size + bob, 12 * size, -16 * size + bob);
  } else if (options.ears === "round") {
    g.fillStyle(body, 1);
    g.fillTriangle(5 * size, -18 * size + bob, 7 * size, -22 * size + bob, 9 * size, -17 * size + bob);
  }
  if (options.horns) {
    g.lineStyle(2 * size, 0xd9c39a, 1);
    g.beginPath();
    g.moveTo(7 * size, -19 * size + bob);
    g.lineTo(4 * size, -27 * size + bob);
    g.lineTo(2 * size, -25 * size + bob);
    g.moveTo(10 * size, -19 * size + bob);
    g.lineTo(13 * size, -27 * size + bob);
    g.lineTo(15 * size, -24 * size + bob);
    g.strokePath();
  }
}

function drawFish(g: Phaser.GameObjects.Graphics, phase: number): void {
  const bob = Math.sin(phase) * 1.5;
  g.fillStyle(ISO_COLORS.waterLight, 0.4);
  g.fillEllipse(0, 1, 26, 6);
  g.fillStyle(0xf3c9a3, 1);
  g.fillEllipse(-2, -4 + bob, 15, 8);
  g.fillStyle(0xd8a778, 1);
  g.fillEllipse(-3, -1 + bob, 9, 4);
  g.fillStyle(ISO_COLORS.kioskRed, 1);
  g.fillTriangle(6, -4 + bob, 14, -9 + bob, 14, 1 + bob);
  g.fillStyle(ISO_COLORS.ink, 1);
  g.fillCircle(-7, -5 + bob, 1.4);
}

function drawFrog(g: Phaser.GameObjects.Graphics, phase: number): void {
  const bob = Math.sin(phase * 0.7) * 1.2;
  g.fillStyle(ISO_COLORS.shadow, 0.15);
  g.fillEllipse(0, 1, 14, 4);
  g.fillStyle(0x7fb35a, 1);
  g.fillEllipse(0, -4 + bob, 14, 8);
  g.fillStyle(0x99c46e, 1);
  g.fillCircle(-3, -8 + bob, 3.4);
  g.fillCircle(3, -8 + bob, 3.4);
  g.fillStyle(ISO_COLORS.ink, 1);
  g.fillCircle(-3, -8 + bob, 1.1);
  g.fillCircle(3, -8 + bob, 1.1);
}

function drawCrab(g: Phaser.GameObjects.Graphics, phase: number): void {
  const bob = Math.sin(phase * 0.7) * 0.8;
  g.fillStyle(ISO_COLORS.shadow, 0.14);
  g.fillEllipse(0, 1, 16, 4);
  g.fillStyle(0xd4694f, 1);
  g.fillEllipse(0, -4 + bob, 15, 8);
  g.fillStyle(0xbf553d, 1);
  g.fillTriangle(-10, -4 + bob, -16, -9 + bob, -13, 0 + bob);
  g.fillTriangle(10, -4 + bob, 16, -9 + bob, 13, 0 + bob);
  g.fillStyle(ISO_COLORS.ink, 1);
  g.fillCircle(-3, -6 + bob, 1.2);
  g.fillCircle(3, -6 + bob, 1.2);
}

export function drawWildlife(
  g: Phaser.GameObjects.Graphics,
  definition: StoryWildlifeDefinition,
  phase: number,
): void {
  g.clear();
  const id = definition.id;

  if (id === "greenhaven-butterfly") return drawInsect(g, 0xffe07a, ISO_COLORS.hairDark, phase);
  if (id === "greenhaven-bee") return drawInsect(g, 0xfff3b0, 0xd8a33a, phase, 0.7);
  if (id === "woods-owl" || id === "sanctuary-owl") {
    drawPerchedBird(g, 0x8a7358, 0x6b5640, 0xd9b46a, phase);
    g.fillStyle(0xf6e7b0, 1);
    g.fillCircle(3, -12 + Math.sin(phase * 0.7) * 1.2, 1.6);
    g.fillCircle(7, -12 + Math.sin(phase * 0.7) * 1.2, 1.6);
    return;
  }
  if (id === "woods-deer" || id === "sanctuary-deer") {
    return drawQuadruped(g, 0xb9825c, 0xd9a377, phase, { horns: true, ears: "round", size: 1 });
  }
  if (id === "sunpeak-hare" || id === "sunpeak-marmot") {
    return drawQuadruped(g, 0xb9a68c, 0xd8c8ae, phase, { ears: "long", size: 0.7 });
  }
  if (id === "sunpeak-goat") {
    return drawQuadruped(g, 0xe4dccb, 0xf5efdf, phase, { horns: true, ears: "round", size: 0.85 });
  }
  if (id === "woods-boar") {
    return drawQuadruped(g, 0x6f5a4a, 0x8b7460, phase, { snout: true, size: 0.9 });
  }
  if (id === "emberfield-cat") {
    return drawQuadruped(g, 0x8a6a4f, 0xb18b67, phase, { ears: "round", size: 0.65 });
  }
  if (id === "emberfield-dog") {
    return drawQuadruped(g, 0xa9855e, 0xcaa87e, phase, { ears: "round", snout: true, size: 0.8 });
  }
  if (id === "river-crab") return drawCrab(g, phase);
  if (id === "river-fish") return drawFish(g, phase);
  if (id === "woods-frog" || id === "greenhaven-frog-pond") return drawFrog(g, phase);
  if (id === "river-heron" || id === "river-kingfisher") {
    const bob = Math.sin(phase * 0.7) * 1.2;
    g.fillStyle(ISO_COLORS.shadow, 0.15);
    g.fillEllipse(0, 1, 12, 3);
    g.fillStyle(0x6f8aa8, 1);
    g.fillEllipse(0, -8 + bob, 10, 9);
    g.lineStyle(2, 0x4f6a86, 1);
    g.lineBetween(-2, -3, -3, 1);
    g.lineBetween(2, -3, 3, 1);
    g.fillStyle(0xe6eef7, 1);
    g.fillCircle(3, -14 + bob, 2.8);
    g.fillStyle(ISO_COLORS.kioskOrange, 1);
    g.fillTriangle(6, -14 + bob, 12, -13 + bob, 6, -12 + bob);
    return;
  }
  if (id === "sunpeak-eagle" || id === "sunpeak-hawk") {
    const flap = Math.sin(phase) * 4;
    g.fillStyle(0x6b4b33, 1);
    g.fillEllipse(-9, -10 - flap, 14, 6);
    g.fillEllipse(9, -10 + flap, 14, 6);
    g.fillStyle(0x8a6a4a, 1);
    g.fillEllipse(0, -9, 8, 7);
    g.fillStyle(0xf4e3b5, 1);
    g.fillCircle(0, -13, 2.4);
    return;
  }
  if (id === "greenhaven-swallow" || id === "emberfield-sparrow" || id === "emberfield-pigeon") {
    return drawPerchedBird(g, 0x6f8fa8, 0x4f6d86, ISO_COLORS.kioskOrange, phase);
  }
  if (id === "sanctuary-firefly" || id === "sanctuary-moth") {
    const flap = Math.sin(phase) * 2;
    g.fillStyle(0xfff3a8, 0.28);
    g.fillCircle(0, -9, 9);
    g.fillStyle(0xfff3a8, 0.9);
    g.fillEllipse(-3, -9 - flap, 5, 4);
    g.fillEllipse(3, -9 + flap, 5, 4);
    return;
  }
  if (id === "river-dragonfly" || id === "sanctuary-beetle") {
    return drawInsect(g, 0xb9dfe8, id === "sanctuary-beetle" ? 0x3f4a3a : 0x4f8a6a, phase, 0.8);
  }
  if (id === "emberfield-chicken") {
    return drawPerchedBird(g, 0xf4e6cd, 0xd9c6a3, ISO_COLORS.kioskOrange, phase);
  }
  if (id === "woods-bird") {
    return drawPerchedBird(g, 0xd97a4f, 0xb85f3a, ISO_COLORS.kioskOrange, phase);
  }

  // Behavior fallback keeps any future species visible without new art.
  switch (definition.behavior) {
    case "fly":
      return drawInsect(g, 0xffe07a, ISO_COLORS.hairDark, phase);
    case "swim":
      return drawFish(g, phase);
    case "perch":
      return drawPerchedBird(g, 0x6f8fa8, 0x4f6d86, ISO_COLORS.kioskOrange, phase);
    case "graze":
      return drawQuadruped(g, 0xb9825c, 0xd9a377, phase);
    default:
      return drawQuadruped(g, 0x7f9a6a, 0x9eb884, phase, { size: 0.7 });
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
