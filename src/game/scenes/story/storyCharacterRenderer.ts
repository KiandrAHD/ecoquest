import Phaser from "phaser";
import type { StoryFacing } from "@/domain/story-mode/storyTypes";
import { isoCharacter } from "@/game/art/iso";
import type { StoryCharacterLook } from "./storyCharacterLook";

export { lookForCharacter, type StoryCharacterLook } from "./storyCharacterLook";

/**
 * Isometric character actor for Story Mode.
 *
 * Shares the Campaign `isoCharacter` drawing so Story Mode characters use the
 * exact same perspective and art language as Mission Mode. The container is
 * anchored at the **projected screen foot point**; gameplay/logical positions
 * live in the scene, never here. Depth is the container's screen Y.
 *
 * `ponytail:` four-cardinal art; add 8-way sprites when commissioned art lands.
 */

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
  /** Short authored reaction (hop) used for talk/collect feedback. */
  react(): void;
  /** Freezes the animation (dialogue / pause) without moving the actor. */
  setFrozen(frozen: boolean): void;
  /** Advances idle/walk animation. `reducedMotion` disables continuous motion. */
  update(time: number, delta: number, reducedMotion?: boolean): void;
  /** Screen-space foot position (already projected by the scene). */
  setPosition(x: number, y: number): void;
  destroy(): void;
}

function drawActor(
  g: Phaser.GameObjects.Graphics,
  look: StoryCharacterLook,
  facing: StoryFacing,
  phase: number,
  moving: boolean,
): void {
  g.clear();
  isoCharacter(g, 0, 0, {
    direction: facing,
    moving,
    phase,
    shirt: look.shirt,
    shirtDark: look.shirtShade,
    pants: look.pants,
    skin: look.skin,
    hair: look.hair,
    hat: look.hairStyle === "hat" ? look.accent : null,
  });
}

export function createActor(
  scene: Phaser.Scene,
  x: number,
  y: number,
  look: StoryCharacterLook,
  facing: StoryFacing = "down",
): StoryActor {
  const graphics = scene.add.graphics();
  const container = scene.add.container(x, y, [graphics]);
  container.setDepth(y);

  let frozen = false;
  let lastDrawKey = "";
  let reactUntil = 0;

  const redraw = (phase: number, moving: boolean, force = false): void => {
    const key = `${facing}|${phase.toFixed(1)}|${moving ? 1 : 0}`;
    if (!force && key === lastDrawKey) return;
    lastDrawKey = key;
    drawActor(graphics, look, facing, phase, moving);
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
      redraw(actor.walkPhase, actor.moving, true);
    },
    setMoving(next) {
      if (next === actor.moving) return;
      actor.moving = next;
      if (!next) {
        actor.walkPhase = 0;
        redraw(0, false, true);
      }
    },
    react() {
      actor.reacting = true;
      reactUntil = scene.time.now + 420;
      redraw(actor.walkPhase, true, true);
    },
    setFrozen(next) {
      frozen = next;
      if (next) redraw(0, false, true);
    },
    update(time, delta, reducedMotion = false) {
      if (frozen) return;
      if (actor.reacting) {
        if (time >= reactUntil) actor.reacting = false;
        redraw(time / 80, true);
        return;
      }
      if (actor.moving) {
        actor.walkPhase += (delta / 1000) * 10;
        redraw(actor.walkPhase, true);
        return;
      }
      // Idle breathing; reduced motion keeps a slower, smaller breath.
      redraw(time / (reducedMotion ? 1400 : 700), false);
    },
    setPosition(px, py) {
      container.setPosition(px, py);
      container.setDepth(py);
    },
    destroy() {
      container.destroy();
    },
  };

  drawActor(graphics, look, facing, 0, false);
  return actor;
}

export const STORY_ACTOR_DIMENSIONS = { width: 22, height: 44 } as const;
