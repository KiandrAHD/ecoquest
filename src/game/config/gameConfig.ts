import Phaser from "phaser";
import { BootScene } from "@/game/scenes/BootScene";
import { PreloadScene } from "@/game/scenes/PreloadScene";
import { WorldScene } from "@/game/scenes/WorldScene";

/**
 * Builds the Phaser game configuration for a given container element.
 * Kept separate from {@link createGame} so the config is unit-testable and the
 * game instantiation is mockable in tests.
 */
export function createGameConfig(parent: HTMLElement): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent,
    backgroundColor: "#eaf4e2",
    // Fixed design resolution scaled to fit the container: the canvas never
    // overflows the viewport and Phaser's scale manager handles resizing.
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: 960,
      height: 540,
    },
    scene: [BootScene, PreloadScene, WorldScene],
  };
}

/** Creates a single Phaser game instance attached to the given element. */
export function createGame(parent: HTMLElement): Phaser.Game {
  return new Phaser.Game(createGameConfig(parent));
}
