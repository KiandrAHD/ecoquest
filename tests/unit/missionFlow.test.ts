import { describe, expect, it } from "vitest";
import { getMissionDefinition } from "@/data/missionDefinitions";
import {
  completeObjective,
  recordObjectiveDiscovery,
  startMission,
} from "@/engine/mission";
import { getMissionFlow, getMissingFlowRequirements, getNextMissionInstruction } from "@/engine/missionFlow";
import { createDefaultDomainState } from "@/services/storage/gameSave";
import type { GameDomainState, MissionDefinition } from "@/domain/types";
import type { MissionId } from "@/types";

const market = getMissionDefinition("zero-waste-neighborhood")!;

function stateFor(missionId: MissionId): GameDomainState {
  const state = createDefaultDomainState();
  const mission = startMission(state.progression.missions[missionId]);
  return {
    ...state,
    progression: { ...state.progression, missions: { ...state.progression.missions, [missionId]: mission } },
    briefingsSeen: [missionId],
  };
}

function completeRequiredObjectives(state: GameDomainState, definition: MissionDefinition): GameDomainState {
  let progress = state.progression.missions[definition.id];
  for (const objective of definition.objectives.filter((item) => item.required)) {
    progress = completeObjective(recordObjectiveDiscovery(progress, objective.id), objective.id);
  }
  return {
    ...state,
    progression: { ...state.progression, missions: { ...state.progression.missions, [definition.id]: progress } },
  };
}

function withLearning(state: GameDomainState, definition: MissionDefinition): GameDomainState {
  return {
    ...state,
    learning: { completedIds: [...(definition.completionRequirements?.learningIds ?? [])] },
    miniGames: { ...state.miniGames, [definition.id]: { attempts: 1, bestScore: 100, passed: true } },
  };
}

describe("missionFlow", () => {
  it("menampilkan briefing sebelum pemain menutup briefing", () => {
    const state = createDefaultDomainState();
    const progress = startMission(state.progression.missions[market.id]);
    const flow = getMissionFlow(market, {
      ...state,
      progression: { ...state.progression, missions: { ...state.progression.missions, [market.id]: progress } },
    });
    expect(flow.active.id).toBe("briefing");
  });

  it("memilih objective market pertama dan tidak menghitung optional objective", () => {
    const state = stateFor(market.id);
    const flow = getMissionFlow(market, state);
    expect(flow.active.id).toBe("investigation");
    expect(flow.active.relevantObjectiveId).toBe("market-sorting");
    expect(flow.active.progress).toEqual({ done: 0, total: 3 });
    expect(getNextMissionInstruction(market, state)).toContain("pemilahan");
  });

  it("maju investigation ke learning setelah seluruh objective wajib", () => {
    const state = completeRequiredObjectives(stateFor(market.id), market);
    const flow = getMissionFlow(market, state);
    expect(flow.active.id).toBe("learning");
    expect(getMissingFlowRequirements(market, state)).toContain("Materi pembelajaran belum lengkap.");
  });

  it("menahan decision hingga learning dan mini-game lulus", () => {
    let state = completeRequiredObjectives(stateFor(market.id), market);
    state = { ...state, learning: { completedIds: ["market-sorting", "market-organic"] } };
    expect(getMissionFlow(market, state).active.id).toBe("learning");
    state = { ...state, miniGames: { [market.id]: { attempts: 1, bestScore: 67, passed: true } } };
    expect(getMissionFlow(market, state).active.id).toBe("decision");
  });

  it("konsekuensi dunia tampil hanya setelah efek keputusan ada di worldState", () => {
    let state = withLearning(completeRequiredObjectives(stateFor(market.id), market), market);
    const decision = market.decisions[0];
    const progress = { ...state.progression.missions[market.id], appliedDecisionIds: [decision.id] };
    // Keputusan diterapkan tapi efeknya belum ditebar ke dunia.
    state = {
      ...state,
      progression: { ...state.progression, missions: { ...state.progression.missions, [market.id]: progress } },
    };
    expect(getMissionFlow(market, state).active.id).toBe("world-consequence");
    // Efek keputusan muncul di dunia -> tahap akhir, maju ke refleksi.
    state = {
      ...state,
      worldState: { appliedEffectIds: decision.worldEffects?.map((effect) => effect.id) ?? [], permanentEffectIds: [] },
    };
    expect(getMissionFlow(market, state).active.id).toBe("reflection");
  });

  it("menahan completion hingga refleksi ada", () => {
    const decision = market.decisions[0];
    let state = withLearning(completeRequiredObjectives(stateFor(market.id), market), market);
    state = {
      ...state,
      progression: {
        ...state.progression,
        missions: { ...state.progression.missions, [market.id]: { ...state.progression.missions[market.id], appliedDecisionIds: [decision.id] } },
      },
      worldState: { appliedEffectIds: decision.worldEffects?.map((effect) => effect.id) ?? [], permanentEffectIds: [] },
    };
    expect(getMissionFlow(market, state).active.id).toBe("reflection");
    state = { ...state, reflections: [{ id: "reflection", missionId: market.id, text: "Saya belajar memilah.", createdAt: "2026-01-01" }] };
    expect(getMissionFlow(market, state).active.id).toBe("completion");
  });

  it("menunjukkan tahap introduction berikutnya setelah mission selesai", () => {
    let state = stateFor(market.id);
    state = completeRequiredObjectives(state, market);
    state = withLearning(state, market);
    const decision = market.decisions[0];
    state = {
      ...state,
      progression: {
        ...state.progression,
        missions: { ...state.progression.missions, [market.id]: { ...state.progression.missions[market.id], appliedDecisionIds: [decision.id], status: "completed" as const } },
      },
      worldState: { appliedEffectIds: decision.worldEffects?.map((effect) => effect.id) ?? [], permanentEffectIds: [] },
      reflections: [{ id: "reflection", missionId: market.id, text: "Pasar lebih bersih.", createdAt: "2026-01-01" }],
    };
    const flow = getMissionFlow(market, state);
    expect(flow.stages.find((stage) => stage.id === "completion")?.status).toBe("completed");
    expect(flow.stages.find((stage) => stage.id === "completion")?.nextStage).toBe("next-mission-introduction");
  });
});
