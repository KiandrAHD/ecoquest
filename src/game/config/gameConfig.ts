import Phaser from "phaser";
import { BootScene } from "@/game/scenes/BootScene";
import { PreloadScene } from "@/game/scenes/PreloadScene";
import { WorldMapScene } from "@/game/scenes/WorldMapScene";
import { WorldScene } from "@/game/scenes/WorldScene";
import { StoryBootScene } from "@/game/scenes/story/StoryBootScene";
import { StoryPreloadScene } from "@/game/scenes/story/StoryPreloadScene";
import { StoryWorldScene } from "@/game/scenes/story/StoryWorldScene";
import { getMissionWorld, setActiveMissionId } from "@/game/config/missionWorldRegistry";
import { setActiveStoryRegion } from "@/game/config/storyRegionRegistry";
import type { GameKind } from "@/game/config/sceneKeys";
import type { MissionId } from "@/types";

export interface GameConfigOptions {
  kind?: GameKind;
  /** Mission whose district the shared WorldScene should load. */
  missionId?: MissionId | null;
  /** Story region the Story Mode scene should load. */
  storyRegionId?: string | null;
  storyEpisodeId?: string | null;
  /** Design resolution. The canvas is scaled to fit its container. */
  width?: number;
  height?: number;
}

/**
 * Builds the Phaser game configuration for a given container element.
 * Kept separate from {@link createGame} so the config is unit-testable and the
 * game instantiation is mockable in tests.
 */
export function createGameConfig(parent: HTMLElement, options: GameConfigOptions = {}): Phaser.Types.Core.GameConfig {
  const kind = options.kind ?? "mission";
  const scene =
    kind === "story"
      ? [StoryBootScene, StoryPreloadScene, StoryWorldScene]
      : kind === "world-map"
        ? [BootScene, PreloadScene, WorldMapScene]
        : [BootScene, PreloadScene, WorldScene];
  if (kind === "mission") setActiveMissionId(getMissionWorld(options.missionId).missionId);
  if (kind === "story" && options.storyRegionId) {
    setActiveStoryRegion(options.storyRegionId, options.storyEpisodeId ?? "ep-prologue");
  }
  return {
    type: Phaser.AUTO,
    parent,
    backgroundColor: "#dff0e3",
    pixelArt: false,
    roundPixels: true,
    // Design resolution scaled to fit the container: the canvas never overflows
    // the viewport and Phaser's scale manager handles resizing.
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: options.width ?? 1280,
      height: options.height ?? 720,
    },
    input: {
      activePointers: 3,
    },
    scene,
  };
}

/** Creates a single Phaser game instance attached to the given element. */
export function createGame(parent: HTMLElement, options: GameConfigOptions = {}): Phaser.Game {
  const kind = options.kind ?? "mission";
  if (kind === "mission") {
    // Register the selected mission before the shared WorldScene boots so
    // init() can load the matching district from the registry.
    setActiveMissionId(getMissionWorld(options.missionId).missionId);
  }
  if (kind === "story" && options.storyRegionId) {
    setActiveStoryRegion(options.storyRegionId, options.storyEpisodeId ?? "ep-prologue");
  }
  return new Phaser.Game(createGameConfig(parent, options));
}
