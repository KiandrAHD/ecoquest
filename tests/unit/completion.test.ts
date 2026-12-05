import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { GameDomainState } from "@/domain/types";
import { getMissionDefinition } from "@/data/missionDefinitions";
import { evaluateMissionCompletion, createInitialProgression, startMission, completeObjective, recordObjectiveDiscovery, finalizeMission } from "@/engine/mission";
import { createDefaultDomainState, normalizeGameSave, type StoredGameSave } from "@/services/storage/gameSave";
import { useGameStore } from "@/stores/gameStore";
import type { LearningProgress, ReflectionEntry } from "@/domain/types";

const defRiver = getMissionDefinition("save-our-river")!;

function emptyLearning(): LearningProgress {
  return { completedIds: [] };
}

function reflectionFor(missionId: string, text = "Refleksi saya"): ReflectionEntry[] {
  return [{ id: "r-1", missionId, text, createdAt: new Date().toISOString() }];
}

function completeObjectiveSet(progression: ReturnType<typeof createInitialProgression>, missionId: string) {
  const definition = getMissionDefinition(missionId)!;
  let next = { missions: { ...progression.missions, [missionId]: startMission(progression.missions[missionId]) } };
  for (const objective of definition.objectives) {
    next = {
      missions: {
        ...next.missions,
        [missionId]: completeObjective(recordObjectiveDiscovery(next.missions[missionId], objective.id), objective.id),
      },
    };
  }
  return next;
}

function learningFor(definition: { objectives: Array<{ learningId?: string }> }): LearningProgress {
  return {
    completedIds: definition.objectives.filter((o) => o.learningId).map((o) => o.learningId as string),
  };
}

describe("evaluateMissionCompletion", () => {
  it("menilai lengkap ketika objective, learning, keputusan, dan refleksi terpenuhi", () => {
    let progression = completeObjectiveSet(createInitialProgression(), "save-our-river");
    progression = {
      missions: {
        ...progression.missions,
        "save-our-river": { ...progression.missions["save-our-river"], appliedDecisionIds: [defRiver.decisions[0].id] },
      },
    };
    const evaluation = evaluateMissionCompletion(
      progression.missions["save-our-river"],
      defRiver,
      learningFor(defRiver),
      reflectionFor("save-our-river"),
    );
    expect(evaluation.completed).toBe(true);
    expect(evaluation.missingRequirements).toEqual([]);
    expect(evaluation.nextMissionId).toBe("zero-waste-neighborhood");
  });

  it("menyebut learning yang belum selesai sebagai syarat hilang", () => {
    const progression = completeObjectiveSet(createInitialProgression(), "save-our-river");
    const evaluation = evaluateMissionCompletion(
      { ...progression.missions["save-our-river"], appliedDecisionIds: [defRiver.decisions[0].id] },
      defRiver,
      emptyLearning(),
      reflectionFor("save-our-river"),
    );
    expect(evaluation.completed).toBe(false);
    expect(evaluation.missingRequirements.join(" ")).toContain("materi");
  });

  it("menyebut keputusan hilang sebagai syarat", () => {
    const progression = completeObjectiveSet(createInitialProgression(), "save-our-river");
    const evaluation = evaluateMissionCompletion(
      progression.missions["save-our-river"],
      defRiver,
      learningFor(defRiver),
      reflectionFor("save-our-river"),
    );
    expect(evaluation.completed).toBe(false);
    expect(evaluation.missingRequirements.join(" ")).toContain("keputusan");
  });

  it("menyebut refleksi hilang sebagai syarat", () => {
    const progression = completeObjectiveSet(createInitialProgression(), "save-our-river");
    const evaluation = evaluateMissionCompletion(
      { ...progression.missions["save-our-river"], appliedDecisionIds: [defRiver.decisions[0].id] },
      defRiver,
      learningFor(defRiver),
      [],
    );
    expect(evaluation.completed).toBe(false);
    expect(evaluation.missingRequirements.join(" ")).toContain("refleksi");
  });

  it("tidak menetapkan misi berikutnya untuk misi terakhir", () => {
    // power-the-future is now mission 05; circular-city is the terminal chapter.
    const defWaste = getMissionDefinition("circular-city")!;
    let progression = completeObjectiveSet(createInitialProgression(), "circular-city");
    progression = {
      missions: {
        ...progression.missions,
        "circular-city": { ...progression.missions["circular-city"], appliedDecisionIds: [defWaste.decisions[0].id] },
      },
    };
    const evaluation = evaluateMissionCompletion(
      progression.missions["circular-city"],
      defWaste,
      learningFor(defWaste),
      reflectionFor("circular-city"),
    );
    expect(evaluation.completed).toBe(true);
    expect(evaluation.nextMissionId).toBeNull();
  });
});

describe("gameStore exact-once completion and reward", () => {
  let base: GameDomainState;
  beforeEach(() => {
    localStorage.clear();
    base = createDefaultDomainState();
    useGameStore.setState({ ...base, saveStatus: "idle", lastSavedAt: null, hydrated: true } as never);
  });

  afterEach(() => {
    localStorage.clear();
  });

  function reachCompletionEdge(): void {
    const store = useGameStore.getState();
    store.startMission("save-our-river");
    for (const objective of defRiver.objectives) {
      useGameStore.getState().recordDiscovery(objective.id);
    }
    for (const id of defRiver.objectives.map((o) => o.learningId).filter((value): value is string => Boolean(value))) {
      useGameStore.getState().completeLearning(id);
    }
    const decision = defRiver.decisions[0];
    useGameStore.getState().applyDecision(decision.id);
    useGameStore.getState().submitMiniGame("save-our-river", {
      "river-q1": "river-q1-a",
      "river-q2": "river-q2-b",
      "river-q3": "river-q3-c",
    });
    useGameStore.getState().addReflection("Refleksi misi sungai", "save-our-river");
  }

  it("menyelesaikan misi sekali, memberi reward sekali, dan membuka misi berikutnya", () => {
    reachCompletionEdge();
    const after = useGameStore.getState();
    expect(after.progression.missions["save-our-river"].status).toBe("completed");
    expect(after.progression.missions["zero-waste-neighborhood"].status).toBe("available");
    expect(after.player.ecoCoins).toBe(150 - defRiver.decisions[0].cost + 60);
    expect(after.missionCompletions).toHaveLength(1);
    expect(after.missionCompletions[0]).toMatchObject({ missionId: "save-our-river", rewardGranted: true });
  });

  it("tidak memberi reward kedua setelah penyelesaian berulang", () => {
    reachCompletionEdge();
    const once = useGameStore.getState().player.ecoCoins;
    useGameStore.getState().completeLearning("knowledge-eco"); // no-op update -> settle re-evaluates
    useGameStore.getState().addReflection("Refleksi tambahan", "save-our-river");
    const again = useGameStore.getState();
    expect(again.player.ecoCoins).toBe(once);
    expect(again.missionCompletions.filter((record) => record.missionId === "save-our-river")).toHaveLength(1);
  });
});

describe("rantai misi 02 -> 03", () => {
  it("menyelesaikan misi 02 hanya setelah refleksi lalu membuka misi 03", () => {
    const market = getMissionDefinition("zero-waste-neighborhood")!;
    let progression = createInitialProgression();
    // Mission 02 becomes available after Mission 01, as it does in the save chain.
    progression = {
      missions: {
        ...progression.missions,
        "zero-waste-neighborhood": { ...progression.missions["zero-waste-neighborhood"], status: "available" },
      },
    };

    let mission = startMission(progression.missions["zero-waste-neighborhood"]);
    for (const objective of market.objectives) {
      mission = completeObjective(recordObjectiveDiscovery(mission, objective.id), objective.id);
    }
    mission = { ...mission, appliedDecisionIds: [market.decisions[0].id] };
    progression = {
      missions: { ...progression.missions, "zero-waste-neighborhood": mission },
    };

    const learning = learningFor(market);
    const miniGames = { "zero-waste-neighborhood": { attempts: 1, bestScore: 100, passed: true } };
    const reflections = reflectionFor("zero-waste-neighborhood");

    const blocked = evaluateMissionCompletion(mission, market, learning, [], miniGames);
    expect(blocked.completed).toBe(false);
    expect(blocked.missingRequirements.join(" ")).toContain("refleksi");

    const done = evaluateMissionCompletion(mission, market, learning, reflections, miniGames);
    expect(done.completed).toBe(true);
    expect(done.nextMissionId).toBe("clean-water-lessons");

    const finalized = finalizeMission(progression, "zero-waste-neighborhood", { learning, reflections, miniGames });
    expect(finalized.missions["zero-waste-neighborhood"].status).toBe("completed");
    expect(finalized.missions["clean-water-lessons"].status).toBe("available");

    // Finalization is idempotent: a second settlement changes nothing.
    expect(finalizeMission(finalized, "zero-waste-neighborhood", { learning, reflections, miniGames })).toEqual(
      finalized,
    );
  });
});

describe("save migration to completion records", () => {
  function completedMissionState(status: string) {
    return {
      missionId: "save-our-river",
      status,
      objectives: Object.fromEntries(defRiver.objectives.map((o) => [o.id, "completed"])),
      appliedDecisionIds: [defRiver.decisions[0].id],
    };
  }

  it("memproyeksikan misi completed lama menjadi record rewardGranted true", () => {
    const raw: StoredGameSave = {
      version: 1,
      savedAt: "2026-01-01T00:00:00.000Z",
      state: {
        player: { ecoCoins: 210 },
        city: { indicators: { environment: 45, community: 55, economy: 60, resourceEfficiency: 40 }, appliedDecisionIds: [] },
        progression: {
          missions: {
            "save-our-river": completedMissionState("completed"),
            "zero-waste-neighborhood": completedMissionState("available"),
            "power-the-future": completedMissionState("locked"),
          } as never,
        },
        learning: { completedIds: defRiver.objectives.map((o) => o.learningId).filter(Boolean) },
        reflections: [],
        decisionHistory: [],
        worldState: { appliedEffectIds: [], permanentEffectIds: [] },
      },
    };
    const normalized = normalizeGameSave(raw);
    expect(normalized.missionCompletions).toHaveLength(1);
    expect(normalized.missionCompletions[0]).toMatchObject({ missionId: "save-our-river", rewardGranted: true });
    // The projected record uses the save timestamp, not "now" — deterministic.
    expect(normalized.missionCompletions[0].completedAt).toBe("2026-01-01T00:00:00.000Z");
  });
});
