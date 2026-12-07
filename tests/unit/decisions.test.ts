import { beforeEach, describe, expect, it } from "vitest";
import { useGameStore } from "@/stores/gameStore";
import { createDefaultDomainState } from "@/services/storage/gameSave";
import { createModeSlot, getSlot, loadModeSlots } from "@/services/storage/saveSlots";
import { MISSION_DEFINITIONS, getDecisionDefinition } from "@/data/missionDefinitions";
import { calculateIndicatorChanges, validateDecision } from "@/engine/simulation";
import type { MissionProgress } from "@/domain/types";
import type { MissionId } from "@/types";

const RIVER = MISSION_DEFINITIONS[0];
const DECISION = RIVER.decisions[0];

function resetStore(): void {
  const base = createDefaultDomainState();
  useGameStore.setState({ ...base, saveStatus: "idle", lastSavedAt: null, hydrated: true });
  localStorage.clear();
}

function completeRequired(missionId: MissionId = RIVER.id): void {
  const state = useGameStore.getState();
  const progress: MissionProgress = state.progression.missions[missionId];
  const objectives = Object.fromEntries(
    RIVER.objectives.map((objective) => [objective.id, "completed" as const]),
  );
  useGameStore.setState({
    progression: {
      missions: { ...state.progression.missions, [missionId]: { ...progress, status: "in-progress", objectives } },
    },
  });
}

beforeEach(() => {
  resetStore();
});

describe("decision prerequisites", () => {
  it("rejects a decision until required objectives are complete", () => {
    const preview = useGameStore.getState().previewDecision(DECISION.id);
    expect(preview?.ok).toBe(false);
    expect(preview?.reason).toMatch(/Selesaikan tujuan/);
  });

  it("preview does not mutate city or coins", () => {
    completeRequired();
    const before = useGameStore.getState();
    const preview = before.previewDecision(DECISION.id);
    expect(preview?.ok).toBe(true);
    const after = useGameStore.getState();
    expect(after.player.ecoCoins).toBe(before.player.ecoCoins);
    expect(after.city).toEqual(before.city);
  });
});

describe("decision execution", () => {
  it("rejects a decision belonging to a locked mission even when objectives are forged complete", () => {
    const locked = MISSION_DEFINITIONS[1];
    const decision = locked.decisions[0];
    const state = useGameStore.getState();
    const mission = state.progression.missions[locked.id];
    useGameStore.setState({
      progression: {
        missions: {
          ...state.progression.missions,
          [locked.id]: {
            ...mission,
            objectives: Object.fromEntries(locked.objectives.map((objective) => [objective.id, "completed" as const])),
          },
        },
      },
    });

    const result = useGameStore.getState().applyDecision(decision.id);
    expect(result?.ok).toBe(false);
    expect(result?.reason).toMatch(/belum dimulai/i);
    expect(useGameStore.getState().decisionHistory).toHaveLength(0);
  });
  it("applies budget, indicators, and history", () => {
    completeRequired();
    const before = useGameStore.getState();
    const result = before.applyDecision(DECISION.id);
    expect(result?.ok).toBe(true);
    const after = useGameStore.getState();
    expect(after.player.ecoCoins).toBe(before.player.ecoCoins - DECISION.cost);
    expect(after.city.indicators).toEqual(calculateIndicatorChanges(before.city.indicators, DECISION));
    expect(after.decisionHistory).toHaveLength(1);
    expect(after.decisionHistory[0].decisionId).toBe(DECISION.id);
  });

  it("rejects duplicates without charging twice", () => {
    completeRequired();
    expect(useGameStore.getState().applyDecision(DECISION.id)?.ok).toBe(true);
    const coinsAfterFirst = useGameStore.getState().player.ecoCoins;
    const second = useGameStore.getState().applyDecision(DECISION.id);
    expect(second?.ok).toBe(false);
    expect(useGameStore.getState().player.ecoCoins).toBe(coinsAfterFirst);
    expect(useGameStore.getState().decisionHistory).toHaveLength(1);
  });

  it("blocks decisions when Eco Coins are insufficient", () => {
    completeRequired();
    useGameStore.setState({ player: { ecoCoins: 1 } });
    const result = useGameStore.getState().applyDecision(DECISION.id);
    expect(result?.ok).toBe(false);
    expect(result?.reason).toMatch(/tidak cukup/i);
    expect(useGameStore.getState().player.ecoCoins).toBe(1);
  });

  it("never produces negative Eco Coins through the engine", () => {
    const definition = getDecisionDefinition(DECISION.id)!;
    const result = validateDecision(
      { indicators: { environment: 50, community: 50, economy: 50, resourceEfficiency: 50 }, appliedDecisionIds: [] },
      { ecoCoins: definition.cost - 1 },
      definition,
    );
    expect(result.ok).toBe(false);
  });

  it("persists applied decisions to the active Campaign slot", () => {
    createModeSlot("slot-1", "mission");
    useGameStore.setState({ activeSaveMode: "mission" });
    completeRequired();
    useGameStore.getState().applyDecision(DECISION.id);
    const stored = getSlot(loadModeSlots("mission"), "slot-1");
    expect(stored?.state?.decisionHistory).toHaveLength(1);
    expect(stored?.state?.city.appliedDecisionIds).toContain(DECISION.id);
  });
});