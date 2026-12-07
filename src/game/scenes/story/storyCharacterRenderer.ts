import Phaser from "phaser";
import type { StoryFacing } from "@/domain/story-mode/storyTypes";
import type { StoryCharacterLook } from "./storyCharacterLook";

export { lookForCharacter, type StoryCharacterLook } from "./storyCharacterLook";

/**
 * Stylized 2.5D character renderer for Story Mode.
 *
 * Produces a recognizable top-down character (head, hair, body, clothing,
 * limbs) with directional facing, idle breathing and a walk cycle, plus a soft
 * ground shadow. Rendering is a single Graphics redrawn only when the pose
 * changes, so it stays cheap on mobile. The visual is separated from the
 * collision footprint: the collision body is a small foot box owned by the
 * scene, never the sprite bounds.
 */

function shade(color: number, amount: number): number {
  const r = (color >> 16) & 0xff;
  const g = (color >> 8) & 0xff;
  const b = color & 0xff;
  const t = amount < 0 ? 0 : 255;
  const p = Math.abs(amount);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (clamp(r + (t - r) * p) << 16) | (clamp(g + (t - g) * p) << 8) | clamp(b + (t - b) * p);
}

export interface StoryActor {
  container: Phaser.GameObjects.Container;
  graphics: Phaser.GameObjects.Graphics;
  look: StoryCharacterLook;
  facing: StoryFacing;
  moving: boolean;
  walkPhase: number;
  /** True while the actor plays one-shot interaction feedback. */
  reacting: boolean;
  setFacing(facing: StoryFacing): void;
  setMoving(moving: boolean): void;
  /** Short authored reaction (hop + arm raise) used for talk/collect feedback. */
  react(): void;
  /** Freezes the animation (dialogue / pause) without moving the actor. */
  setFrozen(frozen: boolean): void;
  /** Advances idle/walk animation. `reducedMotion` disables continuous motion. */
  update(time: number, delta: number, reducedMotion?: boolean): void;
  setPosition(x: number, y: number): void;
  destroy(): void;
}

const BODY_W = 22;
const BODY_H = 44;

function drawActor(
  g: Phaser.GameObjects.Graphics,
  look: StoryCharacterLook,
  facing: StoryFacing,
  bob: number,
  swing: number,
  armLift = 0,
): void {
  g.clear();

  const side = facing === "left" || facing === "right";
  const back = facing === "up";

  // Legs (walk swing) — behind the torso.
  const legY = 8 + bob * 0.4;
  g.fillStyle(look.pants, 1);
  if (side) {
    g.fillRoundedRect(-4 + swing, legY, 8, 15, 3);
    g.fillStyle(shade(look.pants, -0.18), 1);
    g.fillRoundedRect(-4 - swing, legY, 8, 15, 3);
  } else {
    g.fillRoundedRect(-8, legY, 7, 16, 3);
    g.fillRoundedRect(1 + swing * 0.4, legY, 7, 16, 3);
  }
  // Shoes.
  g.fillStyle(0x2b2118, 1);
  if (side) {
    g.fillRoundedRect(-5 + swing, legY + 14, 10, 5, 2);
    g.fillRoundedRect(-5 - swing, legY + 14, 10, 5, 2);
  } else {
    g.fillRoundedRect(-9, legY + 15, 9, 5, 2);
    g.fillRoundedRect(0, legY + 15, 9, 5, 2);
  }

  // Torso / clothing.
  const torsoY = -8 + bob;
  g.fillStyle(look.shirtShade, 1);
  g.fillRoundedRect(-BODY_W / 2 - 1, torsoY + 2, BODY_W + 2, 20, 6);
  g.fillStyle(look.shirt, 1);
  g.fillRoundedRect(-BODY_W / 2, torsoY, BODY_W, 19, 6);
  // Clothing accent stripe (kept subtle so the shirt colour stays readable).
  g.fillStyle(look.accent, 0.55);
  g.fillRect(-BODY_W / 2 + 1, torsoY + 12, BODY_W - 2, 2);

  // Arms.
  const armY = torsoY + 3 + bob * 0.2 - armLift;
  g.fillStyle(look.skin, 1);
  if (side) {
    g.fillRoundedRect(3, armY - swing, 6, 14, 3);
  } else {
    g.fillRoundedRect(-BODY_W / 2 - 4, armY + swing, 6, 15, 3);
    g.fillRoundedRect(BODY_W / 2 - 2, armY - swing, 6, 15, 3);
  }

  // Neck + head (drawn above torso).
  const headY = torsoY - 12;
  g.fillStyle(look.skinShade, 1);
  g.fillRoundedRect(-5, torsoY - 3, 10, 6, 3);
  g.fillStyle(look.skin, 1);
  g.fillCircle(0, headY, 10);

  // Hair.
  g.fillStyle(look.hair, 1);
  if (back) {
    g.fillCircle(0, headY, 10.5);
  } else if (side) {
    g.fillRoundedRect(-10, headY - 10, 20, 9, 5);
    if (look.hairStyle === "long") g.fillRoundedRect(-10, headY - 6, 8, 16, 4);
  } else {
    switch (look.hairStyle) {
      case "long":
        g.fillRoundedRect(-11, headY - 11, 22, 12, 6);
        g.fillRoundedRect(-11, headY - 6, 6, 16, 3);
        g.fillRoundedRect(5, headY - 6, 6, 16, 3);
        break;
      case "bun":
        g.fillRoundedRect(-10, headY - 11, 20, 10, 5);
        g.fillCircle(0, headY - 12, 5);
        break;
      case "cap":
        g.fillRoundedRect(-10, headY - 11, 20, 9, 5);
        g.fillStyle(look.accent, 1);
        g.fillRoundedRect(-11, headY - 6, 22, 4, 2);
        break;
      case "hat":
        g.fillStyle(look.accent, 1);
        g.fillRoundedRect(-13, headY - 8, 26, 5, 2);
        g.fillRoundedRect(-8, headY - 15, 16, 9, 4);
        break;
      case "bald":
        break;
      default:
        g.fillRoundedRect(-10, headY - 11, 20, 9, 5);
        break;
    }
  }

  // Face details (never on the back of the head).
  if (!back) {
    const eyeOffset = side ? 3 : 0;
    g.fillStyle(0x2b2118, 1);
    if (side) {
      g.fillCircle(eyeOffset, headY - 1, 1.5);
    } else {
      g.fillCircle(-3.5, headY - 1, 1.6);
      g.fillCircle(3.5, headY - 1, 1.6);
    }
    // Cheeks.
    g.fillStyle(0xe79b8a, 0.4);
    if (!side) {
      g.fillCircle(-6, headY + 3, 2.2);
      g.fillCircle(6, headY + 3, 2.2);
    }
  }
}

/**
 * Creates a character actor anchored at its foot point (x, y).
 * `container` is positioned at the foot; art is drawn above the origin.
 */
export function createActor(
  scene: Phaser.Scene,
  x: number,
  y: number,
  look: StoryCharacterLook,
  facing: StoryFacing = "down",
): StoryActor {
  const shadow = scene.add.ellipse(0, 0, 26, 11, 0x14301f, 0.32);
  const graphics = scene.add.graphics();
  const container = scene.add.container(x, y, [shadow, graphics]);
  container.setDepth(y);

  let frozen = false;
  let lastDrawKey = "";

  const redraw = (bob: number, swing: number, lift = 0, force = false): void => {
    // Skip identical frames: the idle/walk pose is quantised to ~0.1px.
    const key = `${facing}|${bob.toFixed(1)}|${swing.toFixed(1)}|${lift.toFixed(1)}`;
    if (!force && key === lastDrawKey) return;
    lastDrawKey = key;
    drawActor(graphics, look, facing, bob, swing, lift);
  };

  const actor: StoryActor = {
    container,
    graphics,
    look,
    facing,
    moving: false,
    walkPhase: 0,
    reacting: false,
    setFacing(next) {
      if (next === actor.facing) return;
      actor.facing = next;
      // Mirror the drawn side-profile for the opposite horizontal direction.
      container.setScale(next === "left" ? -1 : 1, 1);
      redraw(0, 0, 0, true);
    },
    setMoving(next) {
      if (next === actor.moving) return;
      actor.moving = next;
      if (!next) {
        actor.walkPhase = 0;
        redraw(0, 0, 0, true);
      }
    },
    react() {
      actor.reacting = true;
      scene.time.delayedCall(420, () => {
        actor.reacting = false;
      });
    },
    setFrozen(next) {
      frozen = next;
      if (next) redraw(0, 0, 0, true);
    },
    update(time, delta, reducedMotion = false) {
      if (frozen) return;
      if (actor.reacting) {
        const hop = Math.abs(Math.sin(time / 90)) * 3;
        redraw(-hop, 0, 7);
        return;
      }
      if (actor.moving) {
        actor.walkPhase += (delta / 1000) * 10;
        const swing = Math.sin(actor.walkPhase) * 3;
        const bob = Math.abs(Math.cos(actor.walkPhase)) * -1.6;
        redraw(bob, swing);
        return;
      }
      // Idle breathing (reduced motion keeps a subtle, slower breath).
      const amplitude = reducedMotion ? 0.45 : 1.1;
      const speed = reducedMotion ? 900 : 480;
      redraw(Math.sin(time / speed) * amplitude, 0);
    },
    setPosition(px, py) {
      container.setPosition(px, py);
      container.setDepth(py);
    },
    destroy() {
      container.destroy();
    },
  };

  container.setScale(facing === "left" ? -1 : 1, 1);
  drawActor(graphics, look, facing, 0, 0);
  return actor;
}

export const STORY_ACTOR_DIMENSIONS = { width: BODY_W, height: BODY_H } as const;
