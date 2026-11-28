import Phaser from "phaser";
import { SCENE_KEYS } from "@/game/config/sceneKeys";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS } from "@/game/bridge/events";

interface BootSceneData {
  kind?: "world-map" | "mission";
}

/**
 * Minimal startup scene. Announces runtime readiness to React and hands off to
 * the preload scene. The target scene is decided by the requested game kind.
 */
export class BootScene extends Phaser.Scene {
  private kind: "world-map" | "mission" = "mission";

  constructor() {
    super({ key: SCENE_KEYS.BOOT });
  }

  init(data: BootSceneData): void {
    // GameConfig registers either WorldMapScene or WorldScene. Phaser does not
    // pass createGame options into the first scene, so infer kind from scene
    // registration when Boot starts without data.
    const hasWorldMap = Boolean(this.scene.manager.keys[SCENE_KEYS.WORLD_MAP]);
    this.kind = data.kind ?? (hasWorldMap ? "world-map" : "mission");
  }

  create(): void {
    try {
      gameBridge.emit(GAME_EVENTS.GAME_READY, { sceneKey: SCENE_KEYS.BOOT });
      this.scene.start(SCENE_KEYS.PRELOAD, { kind: this.kind });
    } catch (error) {
      gameBridge.emit(GAME_EVENTS.GAME_ERROR, {
        message: error instanceof Error ? error.message : "Boot scene failed",
      });
    }
  }
}
