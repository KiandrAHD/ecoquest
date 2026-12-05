import { describe, expect, it } from "vitest";
import { evaluateEnding, indicatorAverage, strongIndicatorCount } from "@/engine/ending";
import { createDefaultDomainState } from "@/services/storage/gameSave";
import { MISSION_DEFINITIONS } from "@/data/missionDefinitions";
import type { CityIndicators, EndingDefinition, GameDomainState } from "@/domain/types";

function stateWith(indicators: CityIndicators, completedIds: string[]): GameDomainState {
  const base = createDefaultDomainState();
  const missions = { ...base.progression.missions };
  for (const definition of MISSION_DEFINITIONS) {
    missions[definition.id] = {
      ...missions[definition.id],
      status: completedIds.includes(definition.id) ? "completed" : missions[definition.id].status,
    };
  }
  return { ...base, city: { indicators, appliedDecisionIds: [] }, progression: { missions } };
}

const ALL = MISSION_DEFINITIONS.map((mission) => mission.id);
const FIVE = ALL.slice(0, 5);

function indicators(...values: number[]): CityIndicators {
  const [w, wa, a, b, e, c] = values;
  return {
    waterQuality: w,
    wasteManagement: wa,
    environmentalAwareness: a,
    biodiversity: b,
    energyEfficiency: e,
    circularEconomy: c,
  };
}

describe("ending threshold boundaries", () => {
  it("treats average exactly 68 with exactly 4 strong dimensions and 6 missions as sustainable", () => {
    const city = indicators(72, 72, 72, 72, 60, 60); // sum 408 -> avg 68.0, 4 strong
    expect(indicatorAverage(city)).toBe(68);
    expect(strongIndicatorCount(city, 72)).toBe(4);
    expect(evaluateEnding(stateWith(city, ALL)).ending.id).toBe("sustainable-city");
  });

  it("counts an indicator exactly at the strong threshold", () => {
    expect(strongIndicatorCount(indicators(72, 71, 71, 71, 71, 71), 72)).toBe(1);
  });

  it("falls back to balanced when average 68 passes but only 3 dimensions are strong", () => {
    const city = indicators(72, 72, 72, 64, 64, 64); // sum 408 -> avg 68.0, 3 strong
    expect(indicatorAverage(city)).toBe(68);
    expect(evaluateEnding(stateWith(city, ALL)).ending.id).toBe("balanced-city");
  });

  it("treats average exactly 50 with 6 missions as balanced", () => {
    const city = indicators(50, 50, 50, 50, 50, 50);
    expect(indicatorAverage(city)).toBe(50);
    expect(evaluateEnding(stateWith(city, ALL)).ending.id).toBe("balanced-city");
  });

  it("treats average just below 50 as recovering", () => {
    const city = indicators(50, 50, 50, 50, 50, 49); // sum 299 -> 49.8
    expect(evaluateEnding(stateWith(city, ALL)).ending.id).toBe("recovering-city");
  });

  it("never returns sustainable or balanced with only 5 completed missions", () => {
    const strong = indicators(80, 78, 75, 74, 73, 72);
    expect(evaluateEnding(stateWith(strong, FIVE)).ending.id).toBe("recovering-city");
  });

  it("returns the last declared ending when no condition matches a custom catalogue", () => {
    const only: EndingDefinition[] = [
      {
        id: "strict",
        title: "Strict",
        summary: "x",
        priority: 1,
        minAverage: 99,
        minCompletedMissions: 6,
        accent: "#000000",
      },
    ];
    const evaluation = evaluateEnding(stateWith(indicators(10, 10, 10, 10, 10, 10), ALL), only);
    expect(evaluation.ending.id).toBe("strict");
  });
});
