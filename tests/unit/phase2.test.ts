import { describe, expect, it } from "vitest";
import type { CityState, PlayerState } from "@/domain/types";
import { clampIndicator, normalizeIndicators } from "@/domain/invariants";
import { applyDecision, validateBudget, validateDecision } from "@/engine/simulation";
import { createDefaultDomainState } from "@/services/storage/gameSave";
import { getMissionDefinition } from "@/data/missionDefinitions";
import {
  completeObjective,
  createInitialProgression,
  finalizeMission,
  recordObjectiveDiscovery,
  startMission,
} from "@/engine/mission";

describe("Phase 2 domain invariants", () => {
  it("clamps indicators into 0..100", () => {
    expect(clampIndicator(-10)).toBe(0);
    expect(clampIndicator(110)).toBe(100);
    expect(normalizeIndicators({ waterQuality: -1, wasteManagement: 101, environmentalAwareness: 50, biodiversity: 40, energyEfficiency: 200, circularEconomy: -5 })).toEqual({
      waterQuality: 0, wasteManagement: 100, environmentalAwareness: 50, biodiversity: 40, energyEfficiency: 100, circularEconomy: 0,
    });
  });

  it("validates budget and prevents negative coins", () => {
    expect(validateBudget({ ecoCoins: 10 }, { cost: 11 } as never)).toBe(false);
    expect(validateBudget({ ecoCoins: 10 }, { cost: 10 } as never)).toBe(true);
  });

  it("is deterministic and rejects duplicate decisions", () => {
    const decision = getMissionDefinition("save-our-river")!.decisions[0];
    const city: CityState = { indicators: { environment: 45, community: 55, economy: 60, resourceEfficiency: 40 }, appliedDecisionIds: [] };
    const player: PlayerState = { ecoCoins: 150 };
    const first = applyDecision(city, player, decision);
    const second = applyDecision(city, player, decision);
    expect(first.result).toEqual(second.result);
    expect(first.city.appliedDecisionIds).toEqual([decision.id]);
    expect(validateDecision(first.city, first.player, decision).ok).toBe(false);
  });

  it("keeps decision effects bounded", () => {
    const decision = getMissionDefinition("save-our-river")!.decisions[0];
    const result = applyDecision({ indicators: { environment: 99, community: 55, economy: 0, resourceEfficiency: 99 }, appliedDecisionIds: [] }, { ecoCoins: 150 }, decision);
    expect(Object.values(result.city.indicators).every((value) => value >= 0 && value <= 100)).toBe(true);
  });
});

describe("mission lifecycle and unlocking", () => {
  it("starts first mission and completes required objectives", () => {
    let progression = createInitialProgression();
    progression = { missions: { ...progression.missions, ["save-our-river"]: startMission(progression.missions["save-our-river"]) } };
    for (const objective of getMissionDefinition("save-our-river")!.objectives.filter((item) => item.required)) {
      progression = { missions: { ...progression.missions, ["save-our-river"]: recordObjectiveDiscovery(progression.missions["save-our-river"], objective.id) } };
      progression = { missions: { ...progression.missions, ["save-our-river"]: completeObjective(progression.missions["save-our-river"], objective.id) } };
    }
    progression = finalizeMission(progression, "save-our-river");
    expect(progression.missions["save-our-river"].status).toBe("completed");
    expect(progression.missions["zero-waste-neighborhood"].status).toBe("available");
  });
});

describe("versioned save defaults", () => {
  it("uses documented initial state", () => {
    const state = createDefaultDomainState();
    expect(state.player.ecoCoins).toBe(150);
    expect(state.city.indicators).toEqual({
      waterQuality: 42, wasteManagement: 38, environmentalAwareness: 45, biodiversity: 40,
      energyEfficiency: 36, circularEconomy: 30,
    });
  });
});
