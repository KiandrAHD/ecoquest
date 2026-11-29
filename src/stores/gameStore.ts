import { create } from "zustand";
import type {
  DecisionHistoryEntry,
  DecisionResult,
  GameDomainState,
  MissionProgress,
  ReflectionEntry,
} from "@/domain/types";
import type { MissionId } from "@/types";
import {
  completeObjective,
  finalizeMission,
  getMissionProgress,
  isMissionComplete,
  recordObjectiveDiscovery,
  resetMissionProgress,
  startMission,
} from "@/engine/mission";
import { applyDecision as simulateDecision, validateDecision } from "@/engine/simulation";
import {
  findMissionByDecision,
  findMissionByObjective,
  getDecisionDefinition,
  getMissionDefinition,
  missingPrerequisites,
  MISSION_COMPLETE_REWARD,
} from "@/data/missionDefinitions";
import {
  clearGameSave,
  createDefaultDomainState,
  loadGameSave,
  saveGameSave,
} from "@/services/storage/gameSave";
import { clampEcoCoins } from "@/domain/invariants";

/** Explicit persistence status so the UI can surface real save failures. */
export type SaveStatus = "idle" | "saved" | "error" | "unavailable";

export interface GameStoreState extends GameDomainState {
  saveStatus: SaveStatus;
  lastSavedAt: string | null;
  hydrated: boolean;

  hydrate: () => void;
  resetProgress: () => void;

  startMission: (missionId: MissionId) => void;
  /** Replays a mission: resets its objectives without touching city/history. */
  resetMission: (missionId: MissionId) => void;
  recordDiscovery: (objectId: string) => void;
  completeLearning: (learningId: string) => void;
  /** Validates without mutating: budget, duplicates, and objective prerequisites. */
  previewDecision: (decisionId: string) => DecisionResult | null;
  applyDecision: (decisionId: string) => DecisionResult | null;
  addReflection: (text: string, missionId: MissionId | null) => void;
}

function withMission(
  progression: GameDomainState["progression"],
  missionId: MissionId,
  updater: (mission: MissionProgress) => MissionProgress,
): GameDomainState["progression"] {
  const current = progression.missions[missionId];
  if (!current) return progression;
  return { missions: { ...progression.missions, [missionId]: updater(current) } };
}

/** Scans a progression diff for newly-completed missions and grants reward once. */
function applyCompletionRewards(
  prev: GameDomainState["progression"],
  next: GameDomainState["progression"],
  ecoCoins: number,
): number {
  let coins = ecoCoins;
  for (const missionId of Object.keys(next.missions) as MissionId[]) {
    const was = prev.missions[missionId]?.status;
    const is = next.missions[missionId]?.status;
    if (was !== "completed" && is === "completed") {
      coins = clampEcoCoins(coins + MISSION_COMPLETE_REWARD);
    }
  }
  return coins;
}

/**
 * Authoritative game state store.
 *
 * Single source of truth for player economy, city indicators, mission
 * progression, learning completion, and reflections. Phaser and React read from
 * here; neither keeps a second copy. Every mutation is a predictable, typed
 * transition, and each mutation autosaves so a reload never loses progress.
 */
export const useGameStore = create<GameStoreState>((set, get) => {
  const autosave = (partial: Partial<GameDomainState>): Partial<GameStoreState> => {
    const current = get();
    const prevProgression = current.progression;
    const nextProgression = partial.progression ?? prevProgression;
    const prevEcoCoins = current.player.ecoCoins;
    const nextEcoCoins =
      partial.player?.ecoCoins ?? prevEcoCoins;
    const finalEcoCoins = applyCompletionRewards(prevProgression, nextProgression, nextEcoCoins);
    const state: GameDomainState = {
      player: { ecoCoins: finalEcoCoins },
      city: partial.city ?? current.city,
      progression: nextProgression,
      learning: partial.learning ?? current.learning,
      reflections: partial.reflections ?? current.reflections,
      decisionHistory: partial.decisionHistory ?? current.decisionHistory,
    };
    const ok = saveGameSave(state);
    return {
      player: { ecoCoins: finalEcoCoins },
      city: state.city,
      progression: state.progression,
      learning: state.learning,
      reflections: state.reflections,
      decisionHistory: state.decisionHistory,
      saveStatus: ok ? "saved" : "unavailable",
      lastSavedAt: ok ? new Date().toISOString() : current.lastSavedAt,
    };
  };

  return {
    ...createDefaultDomainState(),
    saveStatus: "idle",
    lastSavedAt: null,
    hydrated: false,

    hydrate: () => {
      const loaded = loadGameSave();
      if (loaded) {
        set({ ...loaded.state, lastSavedAt: loaded.savedAt, saveStatus: "saved", hydrated: true });
        return;
      }
      set({ ...createDefaultDomainState(), lastSavedAt: null, saveStatus: "idle", hydrated: true });
    },

    resetProgress: () => {
      clearGameSave();
      set({ ...createDefaultDomainState(), lastSavedAt: null, saveStatus: "idle", hydrated: true });
    },

    startMission: (missionId) =>
      set((state) => autosave({ progression: withMission(state.progression, missionId, startMission) })),

    resetMission: (missionId) =>
      set((state) => autosave({ progression: withMission(state.progression, missionId, resetMissionProgress) })),

    recordDiscovery: (objectId) =>
      set((state) => {
        const progression = progressAfterDiscovery(state, objectId);
        if (!progression) return {};
        return autosave({ progression });
      }),

    completeLearning: (learningId) =>
      set((state) => {
        if (state.learning.completedIds.includes(learningId)) {
          return autosave({ progression: progressAfterLearning(state.progression, learningId) });
        }
        const nextProgression = progressAfterLearning(state.progression, learningId);
        return autosave({
          learning: { completedIds: [...state.learning.completedIds, learningId] },
          progression: nextProgression,
        });
      }),

    previewDecision: (decisionId) => {
      const decision = getDecisionDefinition(decisionId);
      if (!decision) return null;
      const state = get();
      const missing = missingPrerequisites(state.progression, decision);
      if (missing.length > 0) {
        return {
          ok: false,
          decisionId,
          reason: `Selesaikan tujuan berikut: ${missing.join(", ")}.`,
          explanation: decision.explanation,
          before: state.city.indicators,
          after: state.city.indicators,
          cost: decision.cost,
        };
      }
      return validateDecision(state.city, state.player, decision);
    },

    applyDecision: (decisionId) => {
      const decision = getDecisionDefinition(decisionId);
      if (!decision) return null;
      const state = get();
      const missing = missingPrerequisites(state.progression, decision);
      if (missing.length > 0) {
        return {
          ok: false,
          decisionId,
          reason: `Selesaikan tujuan berikut: ${missing.join(", ")}.`,
          explanation: decision.explanation,
          before: state.city.indicators,
          after: state.city.indicators,
          cost: decision.cost,
        };
      }
      const outcome = simulateDecision(state.city, state.player, decision);
      if (!outcome.result.ok) return outcome.result;

      const definition = findMissionByDecision(decisionId);
      const missionId = definition?.id;
      const progression = missionId
        ? withMission(state.progression, missionId, (mission) =>
            mission.appliedDecisionIds.includes(decisionId)
              ? mission
              : { ...mission, appliedDecisionIds: [...mission.appliedDecisionIds, decisionId] },
          )
        : state.progression;

      const history: DecisionHistoryEntry = {
        id: `decision-${Date.now()}-${state.decisionHistory.length}`,
        decisionId,
        title: decision.title,
        appliedAt: new Date().toISOString(),
        cost: outcome.result.cost,
        before: outcome.result.before,
        after: outcome.result.after,
        explanation: decision.explanation,
        summary: summarizeImpact(outcome.result),
      };
      set(
        autosave({
          city: outcome.city,
          player: outcome.player,
          progression,
          decisionHistory: [...state.decisionHistory, history],
        }),
      );
      return outcome.result;
    },

    addReflection: (text, missionId) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const entry: ReflectionEntry = {
        id: `reflection-${Date.now()}-${get().reflections.length}`,
        missionId,
        text: trimmed,
        createdAt: new Date().toISOString(),
      };
      set((state) => autosave({ reflections: [...state.reflections, entry] }));
    },
  };
});

/** Short, data-derived summary stored with each applied decision. */
function summarizeImpact(result: DecisionResult): string {
  const keys = Object.keys(result.after) as (keyof typeof result.after)[];
  const changed = keys
    .map((key) => ({ key, delta: result.after[key] - result.before[key] }))
    .filter((entry) => entry.delta !== 0);
  if (changed.length === 0) return "Tidak ada perubahan indikator.";
  return changed.map(({ key, delta }) => `${key} ${delta >= 0 ? "+" : ""}${delta}`).join(", ");
}

function progressAfterDiscovery(
  state: GameStoreState,
  objectiveId: string,
): GameDomainState["progression"] | null {
  const definition = findMissionByObjective(objectiveId);
  if (!definition) return null;

  let progression = state.progression;
  let mission = getMissionProgress(progression, definition.id);
  if (!mission) return null;

  if (mission.status === "available") {
    progression = withMission(progression, definition.id, startMission);
    mission = getMissionProgress(progression, definition.id) ?? mission;
  }

  progression = withMission(progression, definition.id, (current) =>
    recordObjectiveDiscovery(current, objectiveId),
  );

  const objective = definition.objectives.find((item) => item.id === objectiveId);
  if (objective && !objective.learningId) {
    progression = withMission(progression, definition.id, (current) =>
      completeObjective(current, objectiveId),
    );
  }

  const after = getMissionProgress(progression, definition.id);
  if (after && isMissionComplete(after, definition)) {
    progression = finalizeMission(progression, definition.id);
  }
  return progression;
}

function progressAfterLearning(
  progression: GameDomainState["progression"],
  learningId: string,
): GameDomainState["progression"] {
  let next = progression;
  for (const missionId of Object.keys(progression.missions) as MissionId[]) {
    const definition = getMissionDefinition(missionId);
    const mission = getMissionProgress(progression, missionId);
    if (!definition || !mission) continue;
    const gated = definition.objectives.filter((objective) => objective.learningId === learningId);
    if (gated.length === 0) continue;
    next = withMission(next, missionId, (current) => {
      let updated = current;
      for (const objective of gated) {
        updated = completeObjective(updated, objective.id);
      }
      return updated;
    });
    const after = getMissionProgress(next, missionId);
    if (after && isMissionComplete(after, definition)) {
      next = finalizeMission(next, missionId);
    }
  }
  return next;
}
