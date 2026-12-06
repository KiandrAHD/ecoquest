import Phaser from "phaser";
import { SCENE_KEYS } from "@/game/config/sceneKeys";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS } from "@/game/bridge/events";

/** Story Mode boot: minimal startup, announces readiness, hands off to preload. */
export class StoryBootScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.STORY_BOOT });
  }

  create(): void {
    try {
      gameBridge.emit(GAME_EVENTS.GAME_READY, { sceneKey: SCENE_KEYS.STORY_BOOT });
      this.scene.start(SCENE_KEYS.STORY_PRELOAD);
    } catch (error) {
      gameBridge.emit(GAME_EVENTS.GAME_ERROR, {
        message: error instanceof Error ? error.message : "Story boot failed",
      });
    }
  }
}
