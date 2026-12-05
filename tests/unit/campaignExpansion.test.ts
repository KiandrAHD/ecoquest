import { describe, expect, it } from "vitest";
import { evaluateEnding, indicatorAverage, strongIndicatorCount } from "@/engine/ending";
import { createDefaultDomainState, normalizeGameSave } from "@/services/storage/gameSave";
import { MISSION_DEFINITIONS } from "@/data/missionDefinitions";
import { getMiniGameDefinition } from "@/data/miniGameDefinitions";
import { evaluateMiniGame } from "@/engine/miniGame";
import { STORY_FLAG_LABELS } from "@/data/story";
import { reconcileProgression } from "@/engine/mission";
import type { CityIndicators, GameDomainState } from "@/domain/types";

function stateWith(indicators: CityIndicators, completedIds: string[]): GameDomainState {
  const base = createDefaultDomainState();
  const missions = { ...base.progression.missions };
  for (const definition of MISSION_DEFINITIONS) {
    const prior = missions[definition.id];
    missions[definition.id] = {
      ...prior,
      status: completedIds.includes(definition.id) ? "completed" : prior.status,
    };
  }
  return { ...base, city: { indicators, appliedDecisionIds: [] }, progression: { missions } };
}

const ALL = MISSION_DEFINITIONS.map((mission) => mission.id);
const STRONG: CityIndicators = {
  waterQuality: 80,
  wasteManagement: 78,
  environmentalAwareness: 75,
  biodiversity: 74,
  energyEfficiency: 73,
  circularEconomy: 72,
};
const MEDIUM: CityIndicators = {
  waterQuality: 60,
  wasteManagement: 58,
  environmentalAwareness: 55,
  biodiversity: 52,
  energyEfficiency: 50,
  circularEconomy: 48,
};
const WEAK: CityIndicators = {
  waterQuality: 40,
  wasteManagement: 38,
  environmentalAwareness: 45,
  biodiversity: 40,
  energyEfficiency: 36,
  circularEconomy: 30,
};

describe("ending evaluation", () => {
  it("resolves the sustainable ending when the average and strong dimensions pass", () => {
    const evaluation = evaluateEnding(stateWith(STRONG, ALL));
    expect(evaluation.ending.id).toBe("sustainable-city");
    expect(evaluation.average).toBeGreaterThanOrEqual(68);
    expect(evaluation.completedMissions).toBe(6);
  });

  it("resolves the balanced ending when only the average passes", () => {
    const evaluation = evaluateEnding(stateWith(MEDIUM, ALL));
    expect(evaluation.ending.id).toBe("balanced-city");
  });

  it("resolves the recovering ending for a completed but weak city", () => {
    const evaluation = evaluateEnding(stateWith(WEAK, ALL));
    expect(evaluation.ending.id).toBe("recovering-city");
  });

  it("never returns a null ending for an incomplete campaign", () => {
    const evaluation = evaluateEnding(stateWith(STRONG, ["save-our-river"]));
    expect(evaluation.ending.id).toBe("recovering-city");
    expect(evaluation.completedMissions).toBe(1);
  });

  it("computes the average and strong count deterministically", () => {
    expect(indicatorAverage(STRONG)).toBeCloseTo(75.3, 0);
    expect(strongIndicatorCount(STRONG, 72)).toBe(6);
    expect(strongIndicatorCount(MEDIUM, 72)).toBe(0);
  });
});

describe("new chapter data contracts", () => {
  it("defines playable mini-games for education, green, and waste", () => {
    for (const missionId of ["clean-water-lessons", "grow-the-green", "circular-city"]) {
      const definition = getMiniGameDefinition(missionId);
      expect(definition).toBeDefined();
      expect(definition?.questions.length).toBeGreaterThanOrEqual(3);
      expect(definition?.passThreshold).toBeGreaterThan(0);
      const answers = Object.fromEntries(definition!.questions.map((question) => [question.id, question.correctOptionId]));
      expect(evaluateMiniGame(definition!, answers).passed).toBe(true);
    }
  });

  it("defines authored story flags for every new chapter decision", () => {
    for (const missionId of ["clean-water-lessons", "grow-the-green", "circular-city"]) {
      const mission = MISSION_DEFINITIONS.find((item) => item.id === missionId)!;
      expect(mission.decisions.every((decision) => (decision.storyFlags ?? []).length > 0)).toBe(true);
      for (const decision of mission.decisions) {
        for (const flag of decision.storyFlags ?? []) expect(STORY_FLAG_LABELS[flag]).toBeTruthy();
      }
    }
  });
});

describe("legacy save migration (v5 -> v6)", () => {
  function legacySave(overrides: Record<string, unknown> = {}): unknown {
    return {
      version: 5,
      savedAt: "2026-01-01T00:00:00.000Z",
      state: {
        player: { ecoCoins: 210 },
        city: {
          indicators: { environment: 64, community: 58, economy: 66, resourceEfficiency: 44 },
          appliedDecisionIds: ["river-waste-treatment"],
        },
        progression: {
          missions: {
            "save-our-river": { status: "completed", objectives: {}, appliedDecisionIds: [] },
            "zero-waste-neighborhood": { status: "completed", objectives: {}, appliedDecisionIds: [] },
            "power-the-future": { status: "completed", objectives: {}, appliedDecisionIds: [] },
          },
        },
        learning: { completedIds: ["knowledge-eco"] },
        ...overrides,
      },
    };
  }

  it("maps legacy 4-key indicators onto the six named indicators", () => {
    const migrated = normalizeGameSave(legacySave());
    expect(migrated.city.indicators).toEqual({
      waterQuality: 64,
      wasteManagement: 54,
      environmentalAwareness: 58,
      biodiversity: 64,
      energyEfficiency: 44,
      circularEconomy: 66,
    });
    expect(migrated.player.ecoCoins).toBe(210);
  });

  it("unlocks the education chapter instead of skipping to the finale", () => {
    const migrated = normalizeGameSave(legacySave());
    // power-the-future was terminal in the old build; the player must now meet
    // clean-water-lessons (mission 03), not the waste finale.
    expect(migrated.progression.missions["clean-water-lessons"]?.status).toBe("available");
    // No cascade: the chapter after 03 stays locked until 03 is completed.
    expect(migrated.progression.missions["grow-the-green"]?.status).toBe("locked");
    expect(migrated.progression.missions["circular-city"]?.status).toBe("locked");
    expect(migrated.progression.missions["power-the-future"]?.status).toBe("completed");
  });

  it("never skips a chapter when reconciling an impossible legacy state", () => {
    const base = createDefaultDomainState();
    const impossible = {
      missions: {
        ...base.progression.missions,
        "save-our-river": { ...base.progression.missions["save-our-river"], status: "completed" as const },
        "zero-waste-neighborhood": { ...base.progression.missions["zero-waste-neighborhood"], status: "completed" as const },
        "power-the-future": { ...base.progression.missions["power-the-future"], status: "completed" as const },
        "clean-water-lessons": { ...base.progression.missions["clean-water-lessons"], status: "locked" as const },
        "grow-the-green": { ...base.progression.missions["grow-the-green"], status: "locked" as const },
      },
    };
    const reconciled = reconcileProgression({ missions: impossible.missions });
    expect(reconciled.missions["clean-water-lessons"]?.status).toBe("available");
    // Exactly one chapter is opened: never cascade past the gap.
    expect(reconciled.missions["grow-the-green"]?.status).toBe("locked");
    expect(reconciled.missions["circular-city"]?.status).toBe("locked");
    expect(reconciled.missions["power-the-future"]?.status).toBe("completed");
  });

  it("locks unfinished chapters beyond a forged progression frontier", () => {
    const base = createDefaultDomainState();
    const reconciled = reconcileProgression({
      missions: {
        ...base.progression.missions,
        "save-our-river": { ...base.progression.missions["save-our-river"], status: "completed" },
        "zero-waste-neighborhood": { ...base.progression.missions["zero-waste-neighborhood"], status: "available" },
        "clean-water-lessons": { ...base.progression.missions["clean-water-lessons"], status: "in-progress" },
        "grow-the-green": { ...base.progression.missions["grow-the-green"], status: "available" },
      },
    });
    expect(reconciled.missions["zero-waste-neighborhood"]?.status).toBe("available");
    expect(reconciled.missions["clean-water-lessons"]?.status).toBe("locked");
    expect(reconciled.missions["grow-the-green"]?.status).toBe("locked");
  });

  it("adds the story field to legacy saves without losing progress", () => {
    const migrated = normalizeGameSave(legacySave());
    expect(migrated.story).toEqual({ flags: [], committedDecisionIds: [] });
    expect(migrated.learning.completedIds).toContain("knowledge-eco");
  });
});
