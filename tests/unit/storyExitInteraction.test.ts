import { afterEach, describe, expect, it, vi } from "vitest";

// Minimal Phaser surface: the scene methods under test never render, they only
// measure distance, flip input flags, and emit bridge events.
vi.mock("phaser", () => {
  class Scene {
    constructor(config?: { key?: string }) {
      this.key = config?.key;
    }
    key?: string;
  }
  return {
    default: {
      Scene,
      Math: { Distance: { Between: (x1: number, y1: number, x2: number, y2: number) => Math.hypot(x2 - x1, y2 - y1) } },
      Input: { Keyboard: { JustDown: () => false } },
      Scenes: { Events: { SHUTDOWN: "shutdown", DESTROY: "destroy" } },
      Scale: { Events: { RESIZE: "resize" } },
      BlendModes: { MULTIPLY: "multiply" },
    },
  };
});

import { StoryWorldScene } from "@/game/scenes/story/StoryWorldScene";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS, type StoryInteractTargetPayload } from "@/game/bridge/events";
import { getStoryRegionMap, type StoryRegionExit, type StoryRegionMap } from "@/data/story-mode/regionMaps";
import { STORY_EPISODE_MAP } from "@/data/story-mode/regionDefinitions";
import {
  forwardExitForRegion,
  getStoryRegionProgression,
  validateStoryExit,
} from "@/data/story-mode/regionProgression";
import { evaluateStoryConditions } from "@/engine/story-mode/storyConditionEvaluator";
import { createEmptyStoryModeState, type StoryModeState } from "@/domain/story-mode/storyTypes";
import { useGameStore } from "@/stores/gameStore";

const REGION_COMPLETION_FLAG: Record<string, string> = {
  "greenhaven-village": "prologue-complete",
  "whispering-woods": "woods-complete",
  "silverstream-river": "river-complete",
  "emberfield-town": "emberfield-complete",
  "sunpeak-highlands": "sunpeak-complete",
};

function completedState(regionId: string): StoryModeState {
  const base = createEmptyStoryModeState();
  const progression = getStoryRegionProgression(regionId);
  return {
    ...base,
    status: "in-progress",
    activeRegionId: regionId,
    activeEpisodeId: base.activeEpisodeId,
    flags: [REGION_COMPLETION_FLAG[regionId]],
    unlockedRegionIds: [regionId, progression!.nextRegionId!],
  };
}

interface SceneFacade {
  map: StoryRegionMap;
  player: { x: number; y: number };
  npcAmbients: unknown[];
  validExits: StoryRegionExit[];
  targetExit: StoryRegionExit | null;
  target: unknown;
  targetId: string | null;
  paused: boolean;
  dialogueOpen: boolean;
  interacting: boolean;
  restarting: boolean;
  touch: { x: number; y: number };
  sprintHeld: boolean;
  reducedMotion: boolean;
  prompt: unknown;
  cameras: { main: { fadeOut: ReturnType<typeof vi.fn> } };
  time: { delayedCall: ReturnType<typeof vi.fn> };
  updateTarget(): void;
  enterExit(exit: StoryRegionExit): void;
}

function promptMock(): Record<string, unknown> {
  const self: Record<string, unknown> = {
    setText: () => self,
    setPosition: () => self,
    setVisible: () => self,
  };
  return self;
}

function makeScene(regionId: string): SceneFacade {
  const scene = new StoryWorldScene() as unknown as SceneFacade;
  scene.map = getStoryRegionMap(regionId) as StoryRegionMap;
  scene.player = { x: 0, y: 0 };
  scene.npcAmbients = [];
  scene.validExits = scene.map.exits.filter((exit) => validateStoryExit(exit, scene.map).valid);
  scene.targetExit = null;
  scene.target = null;
  scene.targetId = null;
  scene.paused = false;
  scene.dialogueOpen = false;
  scene.interacting = false;
  scene.restarting = false;
  scene.touch = { x: 5, y: 5 };
  scene.sprintHeld = true;
  scene.reducedMotion = true;
  scene.prompt = promptMock();
  scene.cameras = { main: { fadeOut: vi.fn() } };
  scene.time = { delayedCall: vi.fn((_ms: number, fn: () => void) => fn()) };
  return scene;
}

function setStore(state: StoryModeState): void {
  useGameStore.setState({ storyMode: state });
}

describe("forward exit resolution across all five region links", () => {
  it("resolves a validated forward exit for every non-terminal region", () => {
    const sources = ["greenhaven-village", "whispering-woods", "silverstream-river", "emberfield-town", "sunpeak-highlands"];
    for (const regionId of sources) {
      const map = getStoryRegionMap(regionId)!;
      const progression = getStoryRegionProgression(regionId)!;
      const exit = forwardExitForRegion(regionId, map)!;
      expect(exit, regionId).toBeDefined();
      expect(exit.id).toBe(progression.forwardExitId);
      expect(exit.toRegionId).toBe(progression.nextRegionId);
      expect(getStoryRegionMap(exit.toRegionId)).toBeDefined();
      expect(STORY_EPISODE_MAP.get(exit.toEpisodeId)?.regionIds).toContain(exit.toRegionId);
      expect(exit.x).toBeGreaterThanOrEqual(0);
      expect(exit.x).toBeLessThan(map.cols * map.tileSize);
      expect(exit.y).toBeGreaterThanOrEqual(0);
      expect(exit.y).toBeLessThan(map.rows * map.tileSize);
      expect(validateStoryExit(exit, map).valid).toBe(true);
      // Incomplete region: locked. Completed region: unlocked. Same rule everywhere.
      expect(evaluateStoryConditions(createEmptyStoryModeState(), exit.requires)).toBe(false);
      expect(evaluateStoryConditions(completedState(regionId), exit.requires)).toBe(true);
    }
  });

  it("terminates at the sanctuary with no forward exit", () => {
    const map = getStoryRegionMap("forgotten-sanctuary")!;
    expect(forwardExitForRegion("forgotten-sanctuary", map)).toBeUndefined();
  });

  it("rejects unknown destination region and episode", () => {
    const map = getStoryRegionMap("greenhaven-village")!;
    const exit = forwardExitForRegion("greenhaven-village", map)!;
    expect(validateStoryExit({ ...exit, toRegionId: "no-such-region" }, map)).toMatchObject({ valid: false, reason: "unknown-region" });
    expect(validateStoryExit({ ...exit, toEpisodeId: "ep-does-not-exist" }, map)).toMatchObject({ valid: false, reason: "unknown-episode" });
    expect(validateStoryExit({ ...exit, toEpisodeId: "ep-river" }, map)).toMatchObject({ valid: false, reason: "unknown-episode" });
  });

  it("rejects out-of-bounds coordinates and non-positive radius", () => {
    const map = getStoryRegionMap("greenhaven-village")!;
    const exit = forwardExitForRegion("greenhaven-village", map)!;
    expect(validateStoryExit({ ...exit, x: -10 }, map).valid).toBe(false);
    expect(validateStoryExit({ ...exit, y: map.rows * map.tileSize + 5 }, map).valid).toBe(false);
    expect(validateStoryExit({ ...exit, radius: 0 }, map).valid).toBe(false);
  });
});

describe("StoryWorldScene exit interaction", () => {
  afterEach(() => {
    setStore(createEmptyStoryModeState());
  });

  it("publishes the exit as the current interaction target when unlocked", () => {
    setStore(completedState("greenhaven-village"));
    const scene = makeScene("greenhaven-village");
    const exit = forwardExitForRegion("greenhaven-village", scene.map)!;
    scene.player = { x: exit.x, y: exit.y };
    const seen: StoryInteractTargetPayload[] = [];
    const off = gameBridge.on(GAME_EVENTS.STORY_INTERACT_TARGET_CHANGED, (p) => seen.push(p));
    scene.updateTarget();
    off();
    expect(scene.targetExit?.id).toBe(exit.id);
    expect(seen.at(-1)).toMatchObject({ id: exit.id, kind: "exit" });
    expect(seen.at(-1)?.prompt).toContain("Whispering Woods");
  });

  it("keeps a locked exit from becoming the target", () => {
    setStore(createEmptyStoryModeState());
    const scene = makeScene("greenhaven-village");
    const exit = forwardExitForRegion("greenhaven-village", scene.map)!;
    scene.player = { x: exit.x, y: exit.y };
    const seen: StoryInteractTargetPayload[] = [];
    const emits: unknown[] = [];
    const off = gameBridge.on(GAME_EVENTS.STORY_INTERACT_TARGET_CHANGED, (p) => seen.push(p));
    const offExit = gameBridge.on(GAME_EVENTS.STORY_EXIT_ENTERED, (p) => emits.push(p));
    scene.updateTarget();
    scene.enterExit(exit);
    off();
    offExit();
    expect(scene.targetExit).toBeNull();
    expect(seen.at(-1)?.id ?? null).toBeNull();
    expect(emits).toHaveLength(0);
  });

  it("prefers the exit over a nearby interactable", () => {
    setStore(completedState("greenhaven-village"));
    const scene = makeScene("greenhaven-village");
    const exit = forwardExitForRegion("greenhaven-village", scene.map)!;
    // An unrelated interactable injected at the exact same spot as the exit.
    scene.map = {
      ...scene.map,
      interactables: [
        ...scene.map.interactables,
        { id: "near-exit-prop", kind: "inspect", x: exit.x, y: exit.y, label: "Papan", prompt: "Periksa papan" },
      ],
    };
    scene.player = { x: exit.x, y: exit.y };
    const seen: StoryInteractTargetPayload[] = [];
    const off = gameBridge.on(GAME_EVENTS.STORY_INTERACT_TARGET_CHANGED, (p) => seen.push(p));
    scene.updateTarget();
    off();
    expect(seen.at(-1)).toMatchObject({ id: exit.id, kind: "exit" });
  });

  it("emits exactly one transition, clears held input, and blocks duplicates", () => {
    setStore(completedState("greenhaven-village"));
    const scene = makeScene("greenhaven-village");
    const exit = forwardExitForRegion("greenhaven-village", scene.map)!;
    scene.player = { x: exit.x, y: exit.y };
    const emits: Array<{ toRegionId: string }> = [];
    const off = gameBridge.on(GAME_EVENTS.STORY_EXIT_ENTERED, (p) => emits.push(p));
    scene.enterExit(exit);
    scene.enterExit(exit); // duplicate activation must be ignored
    off();
    expect(emits).toHaveLength(1);
    expect(emits[0].toRegionId).toBe("whispering-woods");
    expect(scene.touch).toEqual({ x: 0, y: 0 });
    expect(scene.sprintHeld).toBe(false);
    expect(scene.cameras.main.fadeOut).toHaveBeenCalled();
  });

  it("does not travel while paused or in dialogue", () => {
    setStore(completedState("greenhaven-village"));
    const scene = makeScene("greenhaven-village");
    const exit = forwardExitForRegion("greenhaven-village", scene.map)!;
    scene.player = { x: exit.x, y: exit.y };
    const emits: unknown[] = [];
    const off = gameBridge.on(GAME_EVENTS.STORY_EXIT_ENTERED, (p) => emits.push(p));
    scene.paused = true;
    scene.enterExit(exit);
    scene.paused = false;
    scene.dialogueOpen = true;
    scene.enterExit(exit);
    off();
    expect(emits).toHaveLength(0);
  });

  it("validates every region's forward link ends at a well-formed destination spawn", () => {
    for (const regionId of ["greenhaven-village", "whispering-woods", "silverstream-river", "emberfield-town", "sunpeak-highlands"]) {
      const map = getStoryRegionMap(regionId)!;
      const exit = forwardExitForRegion(regionId, map)!;
      const destination = getStoryRegionMap(exit.toRegionId)!;
      expect(destination).toBeDefined();
      expect(destination.episodeId).toBe(exit.toEpisodeId);
      expect(destination.spawn.tileX).toBeGreaterThanOrEqual(0);
      expect(destination.spawn.tileY).toBeGreaterThanOrEqual(0);
      expect(destination.spawn.tileX).toBeLessThan(destination.cols);
      expect(destination.spawn.tileY).toBeLessThan(destination.rows);
    }
  });
});
