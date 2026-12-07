import { describe, expect, it, vi } from "vitest";

// Phaser's ESM entry touches the canvas API at import time, which jsdom does
// not implement. The tested scene methods never call Phaser, so a minimal
// `Scene` base class is enough to load the module.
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
  collisionDebugEnabled,
  isStoryDebugBuild,
} from "@/game/scenes/story/collisionDebug";
import { evaluateNavTargetAcceptance } from "@/features/story-mode/storyNavigation";
import { getStoryRegionMap, type StoryRegionMap } from "@/data/story-mode/regionMaps";
import { createEmptyStoryModeState } from "@/domain/story-mode/storyTypes";
import { useGameStore } from "@/stores/gameStore";

/**
 * Regression coverage for the objective-marker lifecycle and the collision
 * debug overlay. The scene is exercised through a stub harness (Phaser cannot
 * boot its renderer under jsdom) that mirrors the display objects the scene
 * touches, so the assertions drive the real scene methods.
 */

const REGION = "greenhaven-village";

/** Private scene surface used by these tests. */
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
  applyNavRequest(payload: unknown): void;
  revalidateNavTarget(): void;
  clearNavMarker(): void;
  destroyNavVisuals(): void;
  setDebugVisible(visible: boolean): void;
  resetDebugOverlay(): void;
  cleanupRun(): void;
  isCollisionDebugVisible(): boolean;
  hasCollisionDebugLayer(): boolean;
  hasNavMarker(): boolean;
  hasNavRoute(): boolean;
  currentNavTargetId(): string | null;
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

function makeScene(): { scene: SceneApi; killTweensOf: ReturnType<typeof vi.fn> } {
  const scene = new StoryWorldScene() as unknown as SceneApi;
  const killTweensOf = vi.fn();
  scene.map = getStoryRegionMap(REGION) as StoryRegionMap;
  scene.blockers = [];
  scene.player = { x: 100, y: 100 };
  scene.reducedMotion = true;
  scene.tweens = { add: vi.fn(), killTweensOf };
  scene.add = {
    graphics: () => fakeGraphics(),
    text: () => ({ setOrigin: () => ({ setDepth: () => ({}) }) }),
    container: (_x: number, _y: number, list: unknown[]) => fakeContainer(list ?? []),
    circle: () => ({ setStrokeStyle: () => ({}), destroy: () => {} }),
  };
  return { scene, killTweensOf };
}

function withActiveQuest(questId: string): void {
  const base = createEmptyStoryModeState();
  useGameStore.setState({
    storyMode: {
      ...base,
      questProgress: { [questId]: { status: "active", objectives: {} } },
    },
  });
}

function resetStoryStore(): void {
  useGameStore.setState({ storyMode: createEmptyStoryModeState() });
}

const navA = {
  targetId: "aruna",
  label: "Aruna",
  x: 640,
  y: 448,
  state: "path" as const,
  objectiveId: "talk-aruna",
  regionId: REGION,
};

describe("evaluateNavTargetAcceptance (marker lifecycle rules)", () => {
  const base = { lastRevision: 0, currentObjectiveId: "talk-aruna", sceneRegionId: REGION };

  it("accepts a fresh target for the active objective in the current region", () => {
    expect(
      evaluateNavTargetAcceptance({ ...base, revision: 1, objectiveId: "talk-aruna", regionId: REGION }),
    ).toBe("accept");
  });

  it("ignores a stale/duplicate revision so an old event cannot overwrite", () => {
    expect(
      evaluateNavTargetAcceptance({ ...base, lastRevision: 5, revision: 5, objectiveId: "talk-aruna" }),
    ).toBe("ignore-stale");
    expect(
      evaluateNavTargetAcceptance({ ...base, lastRevision: 5, revision: 3, objectiveId: "talk-aruna" }),
    ).toBe("ignore-stale");
  });

  it("rejects a target whose objective is already completed (A never reappears)", () => {
    expect(
      evaluateNavTargetAcceptance({ ...base, revision: 6, objectiveId: "talk-aruna", currentObjectiveId: "talk-bimo" }),
    ).toBe("reject-clear");
  });

  it("rejects a target that belongs to a different region", () => {
    expect(
      evaluateNavTargetAcceptance({ ...base, revision: 6, objectiveId: "talk-aruna", regionId: "emberfield" }),
    ).toBe("reject-clear");
  });

  it("keeps legacy payloads (no revision/objective/region) acceptable", () => {
    expect(evaluateNavTargetAcceptance({ lastRevision: 9, currentObjectiveId: null, sceneRegionId: REGION })).toBe(
      "accept",
    );
  });
});

describe("StoryWorldScene navigation marker lifecycle", () => {
  it("creates a marker for the active objective, then clears it on completion", () => {
    resetStoryStore();
    withActiveQuest("mq-arrival"); // current objective resolves to talk-aruna
    const { scene } = makeScene();

    scene.applyNavRequest({ ...navA, revision: 1 });
    expect(scene.hasNavMarker()).toBe(true);
    expect(scene.currentNavTargetId()).toBe("aruna");

    // Objective completed → the store now points at the next objective.
    useGameStore.setState({
      storyMode: {
        ...createEmptyStoryModeState(),
        questProgress: { "mq-arrival": { status: "active", objectives: { "talk-aruna": 1 } } },
      },
    });
    scene.revalidateNavTarget();
    expect(scene.hasNavMarker()).toBe(false);
    expect(scene.currentNavTargetId()).toBeNull();
  });

  it("clears a marker when the current objective resolves to another target", () => {
    resetStoryStore();
    withActiveQuest("mq-arrival");
    const { scene } = makeScene();
    scene.applyNavRequest({ ...navA, targetId: "stale-target", label: "Stale", revision: 1 });
    expect(scene.hasNavMarker()).toBe(true);

    scene.revalidateNavTarget();
    expect(scene.hasNavMarker()).toBe(false);
  });

  it("never lets a stale revision resurrect an old marker", () => {
    resetStoryStore();
    withActiveQuest("mq-arrival");
    const { scene } = makeScene();
    scene.applyNavRequest({ ...navA, revision: 10 });
    expect(scene.currentNavTargetId()).toBe("aruna");

    // A late duplicate of an older request must be ignored (marker stays).
    scene.applyNavRequest({ ...navA, revision: 4 });
    expect(scene.currentNavTargetId()).toBe("aruna");
  });

  it("clears the marker when the target belongs to another region", () => {
    resetStoryStore();
    withActiveQuest("mq-arrival");
    const { scene } = makeScene();
    scene.applyNavRequest({ ...navA, revision: 1 });
    expect(scene.hasNavMarker()).toBe(true);

    scene.applyNavRequest({ ...navA, regionId: "emberfield", revision: 2 });
    expect(scene.hasNavMarker()).toBe(false);
  });

  it("clears the marker when navigation receives a null/clear request", () => {
    resetStoryStore();
    withActiveQuest("mq-arrival");
    const { scene } = makeScene();
    scene.applyNavRequest({ ...navA, revision: 1 });
    expect(scene.hasNavMarker()).toBe(true);

    scene.applyNavRequest({ clear: true, revision: 2 });
    expect(scene.hasNavMarker()).toBe(false);
    expect(scene.hasNavRoute()).toBe(false);
  });

  it("clears markers on a region transition", () => {
    resetStoryStore();
    withActiveQuest("mq-arrival");
    const { scene } = makeScene();
    scene.applyNavRequest({ ...navA, revision: 1 });
    scene.revalidateNavTarget(); // region still matches
    expect(scene.hasNavMarker()).toBe(true);

    scene.map = { ...(getStoryRegionMap(REGION) as StoryRegionMap), regionId: "emberfield" };
    scene.revalidateNavTarget();
    expect(scene.hasNavMarker()).toBe(false);
  });

  it("clears all objective navigation after a Story Mode reset", () => {
    resetStoryStore();
    withActiveQuest("mq-arrival");
    const { scene } = makeScene();
    scene.applyNavRequest({ ...navA, revision: 1 });
    scene.applyNavRequest({ ...navA, targetId: "bimo", revision: 2 });

    resetStoryStore();
    scene.revalidateNavTarget();
    expect(scene.hasNavMarker()).toBe(false);
    expect(scene.hasNavRoute()).toBe(false);
  });

  it("cleanup is idempotent and never throws when repeated", () => {
    resetStoryStore();
    withActiveQuest("mq-arrival");
    const { scene, killTweensOf } = makeScene();
    scene.applyNavRequest({ ...navA, revision: 1 });

    expect(() => scene.clearNavMarker()).not.toThrow();
    expect(() => scene.clearNavMarker()).not.toThrow();
    expect(() => scene.destroyNavVisuals()).not.toThrow();
    expect(scene.hasNavMarker()).toBe(false);
    expect(scene.hasNavRoute()).toBe(false);
    expect(killTweensOf).toHaveBeenCalled();
  });
});

describe("collision debug policy", () => {
  it("is disabled in production builds regardless of query/global flags", () => {
    const win = {
      location: { search: "?storyDebug=1" },
      __ECOQUEST_STORY_DEBUG__: true,
    } as unknown as Window;
    expect(collisionDebugEnabled(win, false)).toBe(false);
  });

  it("is disabled by default in dev with no opt-in", () => {
    const win = { location: { search: "" } } as unknown as Window;
    expect(collisionDebugEnabled(win, true)).toBe(false);
  });

  it("activates in dev only through the explicit query parameter", () => {
    expect(collisionDebugEnabled({ location: { search: "?storyDebug=1" } } as unknown as Window, true)).toBe(true);
    expect(collisionDebugEnabled({ location: { search: "?storyDebug=collision" } } as unknown as Window, true)).toBe(
      true,
    );
    expect(collisionDebugEnabled({ location: { search: "?storyDebug=0" } } as unknown as Window, true)).toBe(false);
  });

  it("activates in dev through the explicit global flag", () => {
    const win = { location: { search: "" }, __ECOQUEST_STORY_DEBUG__: true } as unknown as Window;
    expect(collisionDebugEnabled(win, true)).toBe(true);
  });

  it("reports the build channel honestly", () => {
    expect(typeof isStoryDebugBuild()).toBe("boolean");
  });
});

describe("StoryWorldScene collision debug overlay lifecycle", () => {
  // The scene guards activation through collisionDebugEnabled(); enable the
  // explicit dev opt-in for these tests and restore it afterwards.
  function enableDevDebug(): void {
    (window as unknown as { __ECOQUEST_STORY_DEBUG__?: boolean }).__ECOQUEST_STORY_DEBUG__ = true;
  }
  function disableDevDebug(): void {
    delete (window as unknown as { __ECOQUEST_STORY_DEBUG__?: boolean }).__ECOQUEST_STORY_DEBUG__;
  }

  it("starts disabled with no layer until a dev opt-in exists", () => {
    disableDevDebug();
    const { scene } = makeScene();
    scene.setDebugVisible(true); // blocked: no opt-in
    expect(scene.isCollisionDebugVisible()).toBe(false);
    expect(scene.hasCollisionDebugLayer()).toBe(false);
  });

  it("resetDebugOverlay clears state and layer idempotently", () => {
    enableDevDebug();
    const { scene } = makeScene();
    scene.setDebugVisible(true);
    expect(scene.hasCollisionDebugLayer()).toBe(true);

    expect(() => scene.resetDebugOverlay()).not.toThrow();
    expect(() => scene.resetDebugOverlay()).not.toThrow();
    expect(scene.isCollisionDebugVisible()).toBe(false);
    expect(scene.hasCollisionDebugLayer()).toBe(false);
    disableDevDebug();
  });

  it("disabling debug destroys the layer so no grid remains", () => {
    enableDevDebug();
    const { scene } = makeScene();
    scene.setDebugVisible(true);
    expect(scene.hasCollisionDebugLayer()).toBe(true);

    scene.setDebugVisible(false);
    expect(scene.isCollisionDebugVisible()).toBe(false);
    expect(scene.hasCollisionDebugLayer()).toBe(false);
    disableDevDebug();
  });

  it("cleanupRun leaves no debug graphics behind", () => {
    enableDevDebug();
    const { scene } = makeScene();
    scene.setDebugVisible(true);
    scene.cleanup = [];
    scene.cleanupRun();
    expect(scene.isCollisionDebugVisible()).toBe(false);
    expect(scene.hasCollisionDebugLayer()).toBe(false);
    disableDevDebug();
  });
});
