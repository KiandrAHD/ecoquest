import { beforeEach, describe, expect, it } from "vitest";
import { useGameStore } from "@/stores/gameStore";
import { createDefaultDomainState } from "@/services/storage/gameSave";
import { getMissionDefinition } from "@/data/missionDefinitions";

/**
 * Regression: the store is the authoritative mutation boundary, so it must
 * refuse to advance a chapter the player has not unlocked — not only the UI and
 * the screen navigation guard. A stale Phaser event, a direct call, or a forged
 * save must never let a locked mission progress, complete, or unlock the rest of
 * the campaign out of order.
 */

const ENERGY = getMissionDefinition("power-the-future")!;
const WASTE = getMissionDefinition("circular-city")!;

function energyMiniGameAnswers(): Record<string, string> {
  return {
    "energy-q1": "energy-q1-b",
    "energy-q2": "energy-q2-a",
    "energy-q3": "energy-q3-c",
  };
}

beforeEach(() => {
  localStorage.clear();
  useGameStore.setState({ ...createDefaultDomainState(), saveStatus: "idle", lastSavedAt: null, hydrated: true });
});

describe("locked mission cannot be mutated through the store", () => {
  it("keeps Energy objectives untouched when discovery arrives while locked", () => {
    const objectiveId = ENERGY.objectives[0].id;
    useGameStore.getState().recordDiscovery(objectiveId);

    const mission = useGameStore.getState().progression.missions["power-the-future"];
    expect(mission.status).toBe("locked");
    expect(Object.values(mission.objectives)).toEqual(ENERGY.objectives.map(() => "not-started"));
  });

  it("does not complete a locked mission's learning objective", () => {
    const learningId = ENERGY.objectives.map((objective) => objective.learningId).find(Boolean);
    expect(learningId).toBeTruthy();
    useGameStore.getState().completeLearning(learningId!);

    const mission = useGameStore.getState().progression.missions["power-the-future"];
    expect(Object.values(mission.objectives)).toEqual(ENERGY.objectives.map(() => "not-started"));
  });

  it("rejects a locked mission mini-game attempt without storing progress", () => {
    const result = useGameStore.getState().submitMiniGame("power-the-future", energyMiniGameAnswers());
    expect(result).toBeNull();
    expect(useGameStore.getState().miniGames["power-the-future"]).toBeUndefined();
    expect(useGameStore.getState().progression.missions["power-the-future"].status).toBe("locked");
  });

  it("ignores a reflection filed against a locked mission", () => {
    useGameStore.getState().addReflection("Refleksi misi yang belum dibuka", "power-the-future");
    expect(useGameStore.getState().reflections).toHaveLength(0);
  });

  it("cannot complete the finale out of order and open neither reward nor replay", () => {
    const before = useGameStore.getState();
    useGameStore.setState({
      learning: { completedIds: WASTE.completionRequirements?.learningIds ?? [] },
      miniGames: { "circular-city": { attempts: 1, bestScore: 100, passed: true } },
      reflections: [{ id: "r-1", missionId: "circular-city", text: "Bot", createdAt: new Date().toISOString() }],
    });
    useGameStore.getState().recordDiscovery(WASTE.objectives[0].id);

    const after = useGameStore.getState();
    expect(after.progression.missions["circular-city"].status).toBe("locked");
    expect(after.missionCompletions).toHaveLength(0);
    expect(after.player.ecoCoins).toBe(before.player.ecoCoins);
  });

  it("still completes Mission 01 normally, so the guard does not block real play", () => {
    const river = getMissionDefinition("save-our-river")!;
    const store = useGameStore.getState();
    store.startMission("save-our-river");
    for (const objective of river.objectives) {
      useGameStore.getState().recordDiscovery(objective.id);
    }
    for (const objective of river.objectives) {
      if (objective.learningId) useGameStore.getState().completeLearning(objective.learningId);
    }
    useGameStore.getState().applyDecision(river.decisions[0].id);
    useGameStore.getState().submitMiniGame("save-our-river", {
      "river-q1": "river-q1-a",
      "river-q2": "river-q2-b",
      "river-q3": "river-q3-c",
    });
    useGameStore.getState().addReflection("Refleksi misi sungai", "save-our-river");

    const after = useGameStore.getState();
    expect(after.progression.missions["save-our-river"].status).toBe("completed");
    expect(after.missionCompletions).toHaveLength(1);
  });
});
