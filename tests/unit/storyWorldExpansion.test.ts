import { beforeEach, describe, expect, it } from "vitest";
import { createDefaultDomainState } from "@/services/storage/gameSave";
import { createEmptyStoryModeState } from "@/domain/story-mode/storyTypes";
import { useGameStore } from "@/stores/gameStore";
import { collectStoryItem } from "@/features/story-mode/storyModeActions";
import { STORY_COLLECTIBLES } from "@/data/story-mode/collectibleDefinitions";
import { STORY_COLLECTIBLE_VISUAL, collectibleVisual } from "@/data/story-mode/collectibleVisuals";
import { STORY_DOCUMENTS, getStoryDocument, isStoryDocument } from "@/data/story-mode/documentDefinitions";
import { STORY_WILDLIFE, wildlifeForRegion } from "@/data/story-mode/wildlifeDefinitions";
import { STORY_WORLD_EFFECT_BY_FLAG } from "@/engine/story-mode/worldEffectMapping";
import {
  STORY_CONSEQUENCE_STATES,
  drawWorldConsequence,
  hasWorldConsequenceArt,
} from "@/game/scenes/story/storyWorldConsequenceArt";
import { drawStoryCollectible } from "@/game/scenes/story/storyCollectibleArt";
import { drawStoryExitGate } from "@/game/scenes/story/storyIsoRender";

function recorder(): { calls: string[]; g: never } {
  const calls: string[] = [];
  const handler: ProxyHandler<Record<string, unknown>> = {
    get: (_target, prop: string) => {
      if (prop === "then") return undefined;
      return (..._args: unknown[]) => {
        calls.push(prop);
        return proxy;
      };
    },
  };
  const proxy = new Proxy({}, handler) as never;
  return { calls, g: proxy };
}

describe("Story Mode six-region world expansion", () => {
  beforeEach(() => {
    useGameStore.setState({ ...createDefaultDomainState(), saveStatus: "idle", lastSavedAt: null, hydrated: true });
  });

  it("gives every collectible a physical visual model", () => {
    for (const collectible of STORY_COLLECTIBLES) {
      const visual = collectibleVisual(collectible.id);
      expect(visual, collectible.id).toBeDefined();
      const { calls, g } = recorder();
      drawStoryCollectible(g, visual!.kind, 0, 0, 1);
      expect(calls.length).toBeGreaterThan(3);
    }
    expect(Object.keys(STORY_COLLECTIBLE_VISUAL)).toHaveLength(STORY_COLLECTIBLES.length);
  });

  it("has readable long-form documents for every document collectible", () => {
    for (const collectible of STORY_COLLECTIBLES.filter((item) => item.category === "document")) {
      expect(isStoryDocument(collectible.id), collectible.id).toBe(true);
      const document = getStoryDocument(collectible.id)!;
      expect(document.title.length).toBeGreaterThan(0);
      expect(document.body.length).toBeGreaterThan(0);
    }
    expect(STORY_DOCUMENTS).toHaveLength(
      STORY_COLLECTIBLES.filter((item) => item.category === "document").length,
    );
  });

  it("spawns deterministic, unique wildlife in every region", () => {
    const regions = [...new Set(STORY_COLLECTIBLES.map((item) => item.regionId))];
    for (const regionId of regions) {
      const wildlife = wildlifeForRegion(regionId);
      expect(wildlife.length, regionId).toBeGreaterThan(0);
      for (const animal of wildlife) {
        expect(Number.isFinite(animal.x) && Number.isFinite(animal.y)).toBe(true);
        expect(Number.isFinite(animal.seed)).toBe(true);
        expect(animal.observation.length).toBeGreaterThan(0);
      }
    }
    expect(new Set(STORY_WILDLIFE.map((animal) => animal.id)).size).toBe(STORY_WILDLIFE.length);
    expect(new Set(STORY_WILDLIFE.map((animal) => animal.seed)).size).toBe(STORY_WILDLIFE.length);
  });

  it("draws a distinct structure for every persisted region state", () => {
    const states = new Set(Object.values(STORY_WORLD_EFFECT_BY_FLAG).map((effect) => effect.state));
    for (const state of states) {
      expect(hasWorldConsequenceArt(state), state).toBe(true);
      const { calls, g } = recorder();
      expect(drawWorldConsequence(g, state, 0, 0)).toBe(true);
      // Consequences must read as an area intervention, not a single token prop.
      expect(calls.length, state).toBeGreaterThan(30);
    }
    expect(new Set(STORY_CONSEQUENCE_STATES).size).toBe(STORY_CONSEQUENCE_STATES.length);
  });

  it("draws a physical gate for every exit", () => {
    for (const locked of [false, true]) {
      const { calls, g } = recorder();
      drawStoryExitGate(g, 0, 0, 0x7ab04a, locked);
      expect(calls).toContain("fillRect");
    }
  });

  it("collects once, rejects duplicates, and rejects unknown ids", () => {
    const itemId = "doc-greenhaven-notice";
    useGameStore.setState({ storyMode: createEmptyStoryModeState() });
    expect(collectStoryItem(itemId)).toBe("new");
    expect(useGameStore.getState().storyMode.collectedItemIds).toEqual([itemId]);
    // A second pickup is idempotent: no duplicate id, no re-applied effects.
    expect(collectStoryItem(itemId)).toBe("duplicate");
    expect(useGameStore.getState().storyMode.collectedItemIds).toEqual([itemId]);
    expect(collectStoryItem("not-a-real-item")).toBe("invalid");
    expect(useGameStore.getState().storyMode.collectedItemIds).toEqual([itemId]);
  });

  it("persists collected items through the Story save normalizer", async () => {
    const { normalizeStoryModeState } = await import("@/services/storage/storyModeSave");
    const state = createEmptyStoryModeState();
    const saved = normalizeStoryModeState({ ...state, collectedItemIds: ["relic-old-compass"] });
    expect(saved.collectedItemIds).toEqual(["relic-old-compass"]);
  });
});
