import { describe, expect, it, vi } from "vitest";

// Phaser's ESM entry touches the canvas API at import time, which jsdom does
// not implement. The tested scene methods never call Phaser rendering, so a
// minimal `Scene` base class is enough to load the module.
vi.mock("phaser", () => {
  class Scene {
    constructor(config?: { key?: string }) {
      this.key = config?.key;
    }
    key?: string;
  }
  return { default: { Scene } };
});

import { StoryWorldScene } from "@/game/scenes/story/StoryWorldScene";
import {
  DEBUG_BRIDGE_COLOR,
  DEBUG_COLLIDER_COLOR,
  DEBUG_FOOT_COLOR,
  DEBUG_GRID_COLOR,
  drawCollisionDebugOverlay,
} from "@/game/scenes/story/collisionDebugOverlay";
import { StoryWorldScene as _typeCheck } from "@/game/scenes/story/StoryWorldScene";
import { getStoryRegionMap, STORY_REGION_MAPS, type StoryRegionMap } from "@/data/story-mode/regionMaps";
import { validateStoryContent } from "@/data/story-mode/storyContentRegistry";
import { validateStoryProgression } from "@/data/story-mode/storyProgressionValidator";
import { createEmptyStoryModeState } from "@/domain/story-mode/storyTypes";
import { useGameStore } from "@/stores/gameStore";

void _typeCheck;

interface SceneApi {
  map: StoryRegionMap;
  blockers: unknown[];
  player: { x: number; y: number };
  reducedMotion: boolean;
  cleanup: Array<() => void>;
  tweens: { add: () => void; killTweensOf: () => void };
  add: {
    graphics: () => unknown;
    text: () => unknown;
    container: (x: number, y: number, list: unknown[]) => unknown;
    circle: () => unknown;
  };
  cleanupRun(): void;
  setDebugVisible(visible: boolean): void;
  resetDebugOverlay(): void;
  isCollisionDebugVisible(): boolean;
  hasCollisionDebugLayer(): boolean;
}

function fakeGraphics(): Record<string, unknown> {
  const g: Record<string, unknown> = {};
  for (const method of [
    "setDepth",
    "fillStyle",
    "fillRoundedRect",
    "fillTriangle",
    "fillRect",
    "clear",
    "setVisible",
    "lineStyle",
    "strokeRect",
    "lineBetween",
    "beginPath",
    "moveTo",
    "lineTo",
    "strokePath",
  ]) {
    g[method] = () => g;
  }
  g.destroy = () => {};
  return g;
}

function fakeContainer(children: unknown[] = []): Record<string, unknown> {
  const c: Record<string, unknown> = { children };
  c.setDepth = () => c;
  c.setPosition = () => c;
  c.add = (child: unknown) => {
    children.push(child);
    return c;
  };
  c.each = (fn: (child: unknown) => void) => {
    children.forEach(fn);
    return c;
  };
  c.destroy = () => {};
  return c;
}

function makeScene(firstRegion: string): SceneApi {
  const scene = new StoryWorldScene() as unknown as SceneApi;
  scene.map = getStoryRegionMap(firstRegion) as StoryRegionMap;
  scene.blockers = [];
  scene.player = { x: 100, y: 100 };
  scene.reducedMotion = true;
  scene.tweens = { add: vi.fn(), killTweensOf: vi.fn() };
  scene.add = {
    graphics: () => fakeGraphics(),
    text: () => ({ setOrigin: () => ({ setDepth: () => ({}) }) }),
    container: (_x: number, _y: number, list: unknown[]) => fakeContainer(list ?? []),
    circle: () => ({ setStrokeStyle: () => ({}), destroy: () => {} }),
  };
  scene.cleanup = [];
  return scene;
}

function resetStore(): void {
  useGameStore.setState({ storyMode: createEmptyStoryModeState(), saveStatus: "idle" });
}

describe("collision debug overlay colour invariant", () => {
  it("never draws a green grid (the reported artifact colour)", () => {
    useGameStore.setState({ storyMode: createEmptyStoryModeState(), saveStatus: "idle" });
    const lineColors: number[] = [];
    const graphics = {
      clear: () => graphics,
      lineStyle: (_w: number, color: number) => {
        lineColors.push(color);
        return graphics;
      },
      strokeRect: () => graphics,
      lineBetween: () => graphics,
      fillStyle: () => graphics,
      setVisible: () => graphics,
    };
    const map = getStoryRegionMap("whispering-woods") as StoryRegionMap;
    drawCollisionDebugOverlay(graphics, {
      blockers: [{ x: 0, y: 0, w: 32, h: 32 }],
      bridges: [{ x: 0, y: 0, w: 32, h: 32 }],
      player: { x: 100, y: 100 },
      footHalfWidth: 6,
      footHalfHeight: 4,
      map: { cols: map.cols, rows: map.rows, tileSize: map.tileSize },
    });
    const allowed = new Set([DEBUG_COLLIDER_COLOR, DEBUG_BRIDGE_COLOR, DEBUG_FOOT_COLOR, DEBUG_GRID_COLOR]);
    for (const color of lineColors) {
      expect(allowed.has(color)).toBe(true);
      const r = (color >> 16) & 0xff;
      const g = (color >> 8) & 0xff;
      const b = color & 0xff;
      // A "green grid" is green-dominant and dark in red/blue; debug colours
      // are red-pink / blue / cyan / white, so this must never hold.
      expect(g > r && g > b && r < 0x40 && b < 0x40).toBe(false);
    }
  });
});

describe("consecutive region transitions leave no debug overlay", () => {
  it("cleans up across every region transition without refresh", () => {
    resetStore();
    const scene = makeScene(STORY_REGION_MAPS[0].regionId);
    for (const map of STORY_REGION_MAPS) {
      scene.map = map;
      scene.cleanup = [];
      scene.cleanupRun();
      expect(scene.isCollisionDebugVisible()).toBe(false);
      expect(scene.hasCollisionDebugLayer()).toBe(false);
      scene.resetDebugOverlay();
      expect(scene.isCollisionDebugVisible()).toBe(false);
      expect(scene.hasCollisionDebugLayer()).toBe(false);
    }
  });

  it("does not enable the overlay without an explicit dev opt-in, even repeatedly", () => {
    resetStore();
    delete (window as unknown as { __ECOQUEST_STORY_DEBUG__?: boolean }).__ECOQUEST_STORY_DEBUG__;
    const scene = makeScene("whispering-woods");
    for (let i = 0; i < 6; i += 1) {
      scene.setDebugVisible(true);
      expect(scene.isCollisionDebugVisible()).toBe(false);
      expect(scene.hasCollisionDebugLayer()).toBe(false);
    }
  });
});

describe("progression validator", () => {
  it("reports no unreachable content or broken region chain", () => {
    const problems = validateStoryProgression();
    expect(problems).toEqual([]);
  });

  it("keeps content cross-references valid", () => {
    expect(validateStoryContent()).toEqual([]);
  });
});
