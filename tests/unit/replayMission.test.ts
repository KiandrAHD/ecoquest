import { beforeEach, describe, expect, it } from "vitest";
import { useGameStore } from "@/stores/gameStore";
import { createDefaultDomainState } from "@/services/storage/gameSave";
import type { GameDomainState } from "@/domain/types";
import type { MissionId } from "@/types";
import { MISSION_DEFINITIONS } from "@/data/missionDefinitions";

const RIVER: MissionId = "save-our-river";

function completedRiverState(): GameDomainState {
  const base = createDefaultDomainState();
  const definition = MISSION_DEFINITIONS[0];
  const objectives = Object.fromEntries(
    definition.objectives.map((objective) => [objective.id, "completed" as const]),
  );
  return {
    ...base,
    player: { ecoCoins: 210 },
    city: {
      indicators: { environment: 70, community: 66, economy: 50, resourceEfficiency: 55 },
      appliedDecisionIds: ["river-waste-treatment"],
    },
    progression: {
      missions: {
        ...base.progression.missions,
        [RIVER]: {
          missionId: RIVER,
          status: "completed",
          objectives,
          appliedDecisionIds: ["river-waste-treatment"],
        },
      },
    },
    learning: { completedIds: ["clue-drain", "clue-waste", "knowledge-eco"] },
    miniGames: { [RIVER]: { attempts: 1, bestScore: 100, passed: true } },
    briefingsSeen: [RIVER],
    reflections: [
      { id: "r1", missionId: RIVER, text: "Refleksi lama", createdAt: new Date(0).toISOString() },
    ],
    missionCompletions: [
      { missionId: RIVER, completedAt: new Date(0).toISOString(), rewardGranted: true },
    ],
    worldState: {
      appliedEffectIds: ["fx-river-treatment", "fx-river-cleanup"],
      permanentEffectIds: ["fx-river-treatment"],
    },
  };
}

beforeEach(() => {
  useGameStore.setState({
    ...createDefaultDomainState(),
    saveStatus: "idle",
    lastSavedAt: null,
    hydrated: true,
  });
  localStorage.clear();
});

describe("replayMission", () => {
  it("me-restart tujuan misi selesai tanpa menghapus riwayat global", () => {
    useGameStore.setState(completedRiverState());

    useGameStore.getState().replayMission(RIVER);

    const state = useGameStore.getState();
    expect(state.progression.missions[RIVER].status).toBe("in-progress");
    expect(Object.values(state.progression.missions[RIVER].objectives).every((value) => value === "available")).toBe(true);
    // Ledger, coins, city, reflections, and permanent effects are preserved.
    expect(state.missionCompletions).toHaveLength(1);
    expect(state.player.ecoCoins).toBe(210);
    expect(state.city.indicators.environment).toBe(70);
    expect(state.reflections).toHaveLength(1);
    expect(state.worldState.appliedEffectIds).toContain("fx-river-treatment");
    // Mission-local replay state is reset.
    expect(state.miniGames[RIVER]).toBeUndefined();
    expect(state.briefingsSeen).not.toContain(RIVER);
  });

  it("tidak menggandakan hadiah saat misi diselesaikan ulang", () => {
    useGameStore.setState(completedRiverState());
    useGameStore.getState().replayMission(RIVER);

    // Re-pass the mini-game; the replay must not immediately auto-complete before
    // objectives are re-done, and the ledger still holds one record.
    useGameStore.getState().submitMiniGame(RIVER, {
      "river-q1": "river-q1-a",
      "river-q2": "river-q2-b",
      "river-q3": "river-q3-c",
    });

    const state = useGameStore.getState();
    expect(state.progression.missions[RIVER].status).toBe("in-progress");
    expect(state.missionCompletions).toHaveLength(1);
    expect(state.player.ecoCoins).toBe(210);
  });

  it("no-op untuk misi yang belum selesai", () => {
    useGameStore.getState().startMission(RIVER);
    const before = useGameStore.getState().progression.missions[RIVER];
    useGameStore.getState().replayMission(RIVER);
    expect(useGameStore.getState().progression.missions[RIVER]).toEqual(before);
  });
});