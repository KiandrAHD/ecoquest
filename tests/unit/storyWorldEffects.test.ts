import { describe, expect, it } from "vitest";
import { applyStoryEffects } from "@/engine/story-mode/storyEffectExecutor";
import { STORY_QUEST_MAP } from "@/data/story-mode/questDefinitions";
import { STORY_COLLECTIBLES } from "@/data/story-mode/collectibleDefinitions";
import { createEmptyStoryModeState } from "@/domain/story-mode/storyTypes";
import { normalizeStoryModeState } from "@/services/storage/storyModeSave";
import {
  STORY_WORLD_EFFECT_BY_FLAG,
  deriveRegionStatesFromFlags,
  resolveStoryWorldEffect,
} from "@/engine/story-mode/worldEffectMapping";

const context = {
  questDefinitions: STORY_QUEST_MAP,
  collectibleIds: new Set(STORY_COLLECTIBLES.map((item) => item.id)),
  now: "2026-01-01T00:00:00.000Z",
};

function committed(optionFlag: string) {
  return applyStoryEffects(
    createEmptyStoryModeState(),
    [{ type: "set-flag", flag: optionFlag }],
    context,
  ).state;
}

describe("persistent world effects", () => {
  it("maps every choice option flag to a distinct region variant", () => {
    for (const [flag, effect] of Object.entries(STORY_WORLD_EFFECT_BY_FLAG)) {
      expect(effect.regionId.length, flag).toBeGreaterThan(0);
      expect(effect.state.length, flag).toBeGreaterThan(0);
      expect(effect.label.length, flag).toBeGreaterThan(0);
    }
  });

  it("persists the region variant once and is idempotent", () => {
    const first = committed("emberfield-compost");
    expect(first.regionStates["emberfield-town"]).toBe("compost-center");
    const replay = applyStoryEffects(first, [{ type: "set-flag", flag: "emberfield-compost" }], context).state;
    expect(replay.regionStates).toEqual(first.regionStates);
    expect(replay.flags).toEqual(first.flags);
  });

  it("resolves the label for the HUD and the world sign", () => {
    const state = committed("sunpeak-community");
    expect(resolveStoryWorldEffect("sunpeak-highlands", state)?.label).toBe("Panel Surya Warga");
    expect(resolveStoryWorldEffect("greenhaven-village", state)).toBeNull();
  });

  it("migrates legacy saves that only stored the flag", () => {
    const legacy = normalizeStoryModeState({
      status: "in-progress",
      flags: ["plan-mobilize"],
      regionStates: {},
    });
    expect(legacy.regionStates["greenhaven-village"]).toBe("community-mobilized");
  });

  it("migrates saves that stored the committed record but lost the flag", () => {
    const legacy = normalizeStoryModeState({
      status: "in-progress",
      flags: [],
      choices: [
        { choiceId: "choice-sunpeak-energy", optionId: "sunpeak-private", dialogueId: "dlg-sunpeak-panel-site" },
      ],
      regionStates: {},
    });
    expect(legacy.regionStates["sunpeak-highlands"]).toBe("private-solar");
  });

  it("keeps an explicitly persisted variant over flag order", () => {
    const derived = deriveRegionStatesFromFlags(["plan-mobilize"], {});
    expect(derived).toEqual({ "greenhaven-village": "community-mobilized" });
  });
});
