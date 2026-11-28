import Phaser from "phaser";
import { SCENE_KEYS } from "@/game/config/sceneKeys";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS } from "@/game/bridge/events";

/**
 * Minimal startup scene. Announces runtime readiness to React and hands off to
 * the preload scene. Real asset loading will be added in later phases.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.BOOT });
  }

  create(): void {
    try {
      gameBridge.emit(GAME_EVENTS.GAME_READY, { sceneKey: SCENE_KEYS.BOOT });
      this.scene.start(SCENE_KEYS.PRELOAD);
    } catch (error) {
      gameBridge.emit(GAME_EVENTS.GAME_ERROR, {
        message: error instanceof Error ? error.message : "Boot scene failed",
      });
    }
  }
}
