import Phaser from "phaser";
import { SCENE_KEYS } from "@/game/config/sceneKeys";

/**
 * Asset loading scene. No binary assets ship in Phase 1, so it currently only
 * renders a short loading state and moves on to the world scene. Kept in place
 * so future tilesets/spritesheets have an obvious home.
 */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.PRELOAD });
  }

  preload(): void {
    const { width, height } = this.scale.gameSize;
    this.add
      .text(width / 2, height / 2, "Memuat dunia…", {
        fontFamily: "Nunito, sans-serif",
        fontSize: "20px",
        color: "#253f31",
      })
      .setOrigin(0.5);
  }

  create(): void {
    this.scene.start(SCENE_KEYS.WORLD);
  }
}
