import Phaser from "phaser";
import { SCENE_KEYS } from "@/game/config/sceneKeys";

/** Story Mode asset loading. Current content is code-drawn; a real preload home. */
export class StoryPreloadScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.STORY_PRELOAD });
  }

  preload(): void {
    const { width, height } = this.scale.gameSize;
    this.add
      .text(width / 2, height / 2, "Memuat Story Mode…", {
        fontFamily: "Nunito, sans-serif",
        fontSize: "20px",
        color: "#253f31",
      })
      .setOrigin(0.5);
  }

  create(): void {
    this.scene.start(SCENE_KEYS.STORY_WORLD);
  }
}
