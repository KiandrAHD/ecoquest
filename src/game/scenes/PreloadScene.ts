import Phaser from "phaser";
import { SCENE_KEYS } from "@/game/config/sceneKeys";

interface PreloadData {
  kind?: "world-map" | "mission";
}

/**
 * Asset loading scene. No binary assets ship in this phase, so it currently
 * only renders a short loading state and moves on to the requested scene.
 * Kept in place so future tilesets/spritesheets have an obvious home.
 */
export class PreloadScene extends Phaser.Scene {
  private kind: "world-map" | "mission" = "mission";

  constructor() {
    super({ key: SCENE_KEYS.PRELOAD });
  }

  init(data: PreloadData): void {
    this.kind = data.kind ?? "mission";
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
    this.scene.start(this.kind === "world-map" ? SCENE_KEYS.WORLD_MAP : SCENE_KEYS.WORLD);
  }
}
