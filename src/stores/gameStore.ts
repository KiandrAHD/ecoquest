import { create } from "zustand";
import type {
  AssessmentAttempt,
  DecisionHistoryEntry,
  DecisionResult,
  GameDomainState,
  MissionProgress,
  ReflectionEntry,
} from "@/domain/types";
import type { MissionId } from "@/types";
import {
  completeObjective,
  evaluateMissionCompletion,
  finalizeMission,
  getMissionProgress,
  recordObjectiveDiscovery,
  resetMissionProgress,
  startMission,
} from "@/engine/mission";
import { applyDecision as simulateDecision, validateDecision } from "@/engine/simulation";
import {
  createAssessmentAttempt,
  type AssessmentAnswers,
} from "@/engine/assessment";
import { PRE_TEST, POST_TEST } from "@/data/assessment";
import {
  evaluateMiniGame,
  mergeMiniGameProgress,
  type MiniGameAnswers,
  type MiniGameResult,
} from "@/engine/miniGame";
import { getMiniGameDefinition } from "@/data/miniGameDefinitions";
import { resolveLearningId } from "@/data/learningContent";
import {
  findMissionByDecision,
  findMissionByObjective,
  getDecisionDefinition,
  getMissionDefinition,
  missingPrerequisites,
  MISSION_COMPLETE_REWARD,
  MISSION_DEFINITIONS,
} from "@/data/missionDefinitions";
import {
  clearGameSave,
  createDefaultDomainState,
  loadGameSave,
} from "@/services/storage/gameSave";
import { clampEcoCoins } from "@/domain/invariants";
import {
  registerWorldEffects,
  retainPermanentWorldEffects,
} from "@/game/systems/world-effects/worldStateTransitions";
import { createEmptyStoryModeState, type StoryModeState } from "@/domain/story-mode/storyTypes";
import { getModeActiveSlot, loadModeSlots, persistGameState, setModeActiveSlot } from "@/services/storage/saveSlots";
import type { SaveSlotId, SaveSlotMode } from "@/services/storage/saveSlots";

/** Explicit persistence status so the UI can surface real save failures. */
export type SaveStatus = "idle" | "saved" | "error" | "unavailable";

export interface GameStoreState extends GameDomainState {
  saveStatus: SaveStatus;
  lastSavedAt: string | null;
  hydrated: boolean;
  activeSaveMode: SaveSlotMode | null;

  hydrate: (mode?: SaveSlotMode) => void;
  resetProgress: () => void;

  startMission: (missionId: MissionId) => void;
  /** Replays a mission: resets its objectives without touching city/history. */
  resetMission: (missionId: MissionId) => void;
  recordDiscovery: (objectId: string) => void;
  completeLearning: (learningId: string) => void;
  /** Validates without mutating: budget, duplicates, and objective prerequisites. */
  previewDecision: (decisionId: string) => DecisionResult | null;
  applyDecision: (decisionId: string) => DecisionResult | null;
  /** Evaluates the mission mini-game and persists attempts/best score/pass. */
  submitMiniGame: (missionId: MissionId, answers: MiniGameAnswers) => MiniGameResult | null;
  /** Persists a pre-test/post-test attempt; the score is recomputed from answers. */
  submitAssessment: (phase: "pre" | "post", answers: AssessmentAnswers) => AssessmentAttempt;
  /** Replays a completed mission without re-granting rewards or erasing history. */
  replayMission: (missionId: MissionId) => void;
  addReflection: (text: string, missionId: MissionId | null) => void;
  /** Menandai briefing telah dilihat, disimpan satu kali per misi. */
  markBriefingSeen: (missionId: MissionId) => void;
  /** Sets narrative flags (used when a story event is acknowledged). */
  markStoryFlags: (flags: string[]) => void;

  // --- Story Mode (isolated namespace; never touches Mission Mode state) ---
  /** Applies a validated Story Mode state transition and autosaves it. */
  commitStoryMode: (updater: (state: StoryModeState) => StoryModeState) => void;
  /** Starts (or restarts) a Story Mode adventure without touching Mission Mode. */
  resetStoryMode: () => void;
  /** Resets ONLY Mission Mode progression; Story Mode data is preserved. */
  resetMissionProgressOnly: () => void;
  /** Loads a domain state snapshot into the store without saving. Returns success. */
  loadDomainState: (state: GameDomainState) => boolean;
  /** Marks a slot as the active autosave target. */
  setActiveSlotId: (slotId: SaveSlotId | null) => void;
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

/**
 * Settles mission completion exactly once. A mission whose full requirements
 * (objectives, learning, decision, reflection) are met is completed, unlocks the
 * next mission, and is recorded in the completion ledger. Reward is granted only
 * when a new ledger record is created, so reloads and repeat calls never
 * double-grant.
 */
function settleMissionCompletion(state: GameDomainState): GameDomainState {
  let progression = state.progression;
  const completions = [...state.missionCompletions];
  const recorded = new Set(completions.map((record) => record.missionId));
  let coins = state.player.ecoCoins;
  let changed = false;

  // Only the frontier chapter (first not-completed mission) may settle.
  // Anything past it keeps its data untouched until its turn, so fulfilled
  // requirements for a later chapter can never complete out of order.
  let frontierOpen = true;

  for (const definition of MISSION_DEFINITIONS) {
    const mission = getMissionProgress(progression, definition.id);
    if (!mission || mission.status === "completed") continue;
    if (!frontierOpen) continue;
    frontierOpen = false;
    if (mission.status !== "available" && mission.status !== "in-progress") continue;
    const evaluation = evaluateMissionCompletion(
      mission,
      definition,
      state.learning,
      state.reflections,
      state.miniGames,
    );
    if (!evaluation.completed) continue;

    progression = finalizeMission(progression, definition.id, {
      learning: state.learning,
      reflections: state.reflections,
      miniGames: state.miniGames,
    });
    changed = true;

    if (!recorded.has(definition.id)) {
      recorded.add(definition.id);
      completions.push({
        missionId: definition.id,
        completedAt: new Date().toISOString(),
        rewardGranted: true,
      });
      coins = clampEcoCoins(coins + MISSION_COMPLETE_REWARD);
    }
  }

  if (!changed) return state;
  return { ...state, player: { ecoCoins: coins }, progression, missionCompletions: completions };
}

/**
 * A decision may only be applied inside its own active mission. This is the
 * store boundary mirror of the screen-level lock: even if objectives were
 * somehow marked complete, a decision for a chapter that is not in progress
 * (locked, merely available, or already completed) must not move coins,
 * indicators, or history.
 */
function decisionMissionNotActive(
  state: GameDomainState,
  decisionId: string,
): boolean {
  const definition = findMissionByDecision(decisionId);
  if (!definition) return false;
  const mission = state.progression.missions[definition.id];
  return !mission || mission.status !== "in-progress";
}

const INACTIVE_DECISION_REASON = "Misi ini belum dimulai. Selesaikan misi yang sedang berjalan terlebih dahulu.";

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
    const draft: GameDomainState = {
      player: partial.player ?? current.player,
      city: partial.city ?? current.city,
      progression: partial.progression ?? current.progression,
      learning: partial.learning ?? current.learning,
      miniGames: partial.miniGames ?? current.miniGames,
      assessments: partial.assessments ?? current.assessments,
      briefingsSeen: partial.briefingsSeen ?? current.briefingsSeen,
      reflections: partial.reflections ?? current.reflections,
      decisionHistory: partial.decisionHistory ?? current.decisionHistory,
      missionCompletions: partial.missionCompletions ?? current.missionCompletions,
      worldState: partial.worldState ?? current.worldState,
      story: partial.story ?? current.story,
      storyMode: partial.storyMode ?? current.storyMode,
    };
    const state = settleMissionCompletion(draft);
    const mode = current.activeSaveMode;
    const ok = mode ? persistGameState(mode, state) : false;
    return {
      player: state.player,
      city: state.city,
      progression: state.progression,
      learning: state.learning,
      miniGames: state.miniGames,
      briefingsSeen: state.briefingsSeen,
      assessments: state.assessments,
      reflections: state.reflections,
      decisionHistory: state.decisionHistory,
      missionCompletions: state.missionCompletions,
      worldState: state.worldState,
      story: state.story,
      storyMode: state.storyMode,
      saveStatus: ok ? "saved" : "unavailable",
      lastSavedAt: ok ? new Date().toISOString() : current.lastSavedAt,
    };
  };

  return {
    ...createDefaultDomainState(),
    saveStatus: "idle",
    lastSavedAt: null,
    hydrated: false,
    activeSaveMode: null,

    hydrate: (requestedMode) => {
      const mode = requestedMode ?? get().activeSaveMode;
      if (mode) {
        const slots = loadModeSlots(mode);
        const active = getModeActiveSlot(mode);
        if (active?.state) {
          set({ ...active.state, activeSaveMode: mode, lastSavedAt: active.lastPlayedAt, saveStatus: "saved", hydrated: true });
          return;
        }
        set({ ...createDefaultDomainState(), activeSaveMode: mode, lastSavedAt: null, saveStatus: "idle", hydrated: true });
        void slots;
        return;
      }
      const loaded = loadGameSave();
      if (loaded) { set({ ...loaded.state, lastSavedAt: loaded.savedAt, saveStatus: "saved", hydrated: true }); return; }
      set({ ...createDefaultDomainState(), lastSavedAt: null, saveStatus: "idle", hydrated: true });
    },

    loadDomainState: (state) => {
      set({
        ...state,
        saveStatus: "idle",
        lastSavedAt: null,
        hydrated: true,
      });
      return true;
    },

    setActiveSlotId: (slotId) => {
      const mode = get().activeSaveMode;
      if (mode) setModeActiveSlot(mode, slotId);
    },

    /**
     * Full game reset. Kept for explicit "erase everything" flows; it clears
     * both Mission Mode and Story Mode. Mission-only reset is
     * {@link resetMissionProgressOnly}.
     */
    resetProgress: () => {
      clearGameSave();
      set({ ...createDefaultDomainState(), lastSavedAt: null, saveStatus: "idle", hydrated: true });
    },

    resetMissionProgressOnly: () =>
      set((state) => {
        // Only Mission Mode fields are replaced. Story Mode progression is
        // carried across untouched, and the save stays atomic.
        const defaults = createDefaultDomainState();
        return autosave({
          player: defaults.player,
          city: defaults.city,
          progression: defaults.progression,
          learning: defaults.learning,
          miniGames: defaults.miniGames,
          assessments: defaults.assessments,
          briefingsSeen: defaults.briefingsSeen,
          reflections: defaults.reflections,
          decisionHistory: defaults.decisionHistory,
          missionCompletions: defaults.missionCompletions,
          worldState: defaults.worldState,
          story: defaults.story,
          storyMode: state.storyMode,
        });
      }),

    commitStoryMode: (updater) =>
      set((state) => {
        const next = updater(state.storyMode);
        if (next === state.storyMode) return {};
        return autosave({ storyMode: next });
      }),

    resetStoryMode: () => set(() => autosave({ storyMode: createEmptyStoryModeState() })),

    startMission: (missionId) =>
      set((state) => autosave({ progression: withMission(state.progression, missionId, startMission) })),

    resetMission: (missionId) =>
      set((state) => {
        if (state.progression.missions[missionId]?.status === "locked") return {};
        const miniGames = { ...state.miniGames };
        delete miniGames[missionId];
        return autosave({
          progression: withMission(state.progression, missionId, resetMissionProgress),
          // Replay: mini-game dan briefing harus dijalani ulang; konsekuensi global permanen tetap.
          miniGames,
          briefingsSeen: state.briefingsSeen.filter((id) => id !== missionId),
          worldState: retainPermanentWorldEffects(state.worldState),
        });
      }),

    recordDiscovery: (objectId) =>
      set((state) => {
        const progression = progressAfterDiscovery(state, objectId);
        if (!progression) return {};
        return autosave({ progression });
      }),

    completeLearning: (learningId) =>
      set((state) => {
        // Terima id materi stabil maupun id hotspot/objective mentah: id
        // objective misi 03+ (`education-classroom`) berbeda dari id materi
        // (`edu-awareness`), jadi id diselesaikan lebih dulu agar objective
        // ber-gate materi benar-benar selesai, bukan diam-diam tanpa efek.
        const resolved = resolveLearningId(learningId) ?? learningId;
        if (state.learning.completedIds.includes(resolved)) {
          return autosave({ progression: progressAfterLearning(state.progression, resolved) });
        }
        const nextProgression = progressAfterLearning(state.progression, resolved);
        return autosave({
          learning: { completedIds: [...state.learning.completedIds, resolved] },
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
      if (decisionMissionNotActive(state, decisionId)) {
        return {
          ok: false,
          decisionId,
          reason: INACTIVE_DECISION_REASON,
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
      if (decisionMissionNotActive(state, decisionId)) {
        return {
          ok: false,
          decisionId,
          reason: INACTIVE_DECISION_REASON,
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
          // Konsekuensi dunia didaftarkan dari data keputusan, deterministik & idempotent.
          worldState: registerWorldEffects(state.worldState, decision.worldEffects ?? []),
          // Story flags are declared by the decision data, so a narrative
          // consequence can never appear without the decision that caused it.
          story: commitStoryFlags(state.story, decisionId, decision.storyFlags ?? []),
        }),
      );
      return outcome.result;
    },

    submitMiniGame: (missionId, answers) => {
      const definition = getMiniGameDefinition(missionId);
      if (!definition) return null;
      const current = get();
      const mission = current.progression.missions[missionId];
      // Locked or already-completed chapters accept no mini-game progress;
      // replay re-opens the chapter first, so this never blocks legitimate play.
      if (!mission || mission.status === "locked" || mission.status === "completed") return null;
      const result = evaluateMiniGame(definition, answers);
      set((state) => {
        const previous = state.miniGames[missionId];
        return autosave({
          progression:
            mission.status === "available"
              ? withMission(state.progression, missionId, startMission)
              : state.progression,
          miniGames: {
            ...state.miniGames,
            [missionId]: mergeMiniGameProgress(previous, result),
          },
        });
      });
      return result;
    },

    submitAssessment: (phase, answers) => {
      const definition = phase === "pre" ? PRE_TEST : POST_TEST;
      const attempt = createAssessmentAttempt(definition, answers);
      set((state) => autosave({ assessments: { ...state.assessments, [phase]: attempt } }));
      return attempt;
    },

    replayMission: (missionId) =>
      set((state) => {
        const mission = state.progression.missions[missionId];
        if (!mission || mission.status !== "completed") return {};
        const miniGames = { ...state.miniGames };
        delete miniGames[missionId];
        // Replay re-runs investigation, learning, mini-game, and reflection, but
        // keeps the completion ledger (no double reward), the city indicators,
        // applied decisions, and journal history. Permanent world effects stay.
        const progression: GameDomainState["progression"] = withMission(state.progression, missionId, (current) => ({
          ...current,
          status: "in-progress",
          objectives: Object.fromEntries(
            Object.keys(current.objectives).map((id) => [id, "available" as const]),
          ),
        }));
        return autosave({
          progression,
          miniGames,
          briefingsSeen: state.briefingsSeen.filter((id) => id !== missionId),
          worldState: retainPermanentWorldEffects(state.worldState),
        });
      }),

    addReflection: (text, missionId) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      // A journal note cannot be filed against a chapter the player has not
      // reached; general (missionId null) and completed-mission notes stay allowed.
      if (missionId && get().progression.missions[missionId]?.status === "locked") return;
      const entry: ReflectionEntry = {
        id: `reflection-${Date.now()}-${get().reflections.length}`,
        missionId,
        text: trimmed,
        createdAt: new Date().toISOString(),
      };
      set((state) => autosave({ reflections: [...state.reflections, entry] }));
    },

    markBriefingSeen: (missionId) =>
      set((state) => {
        if (state.briefingsSeen.includes(missionId)) return {};
        return autosave({ briefingsSeen: [...state.briefingsSeen, missionId] });
      }),

    markStoryFlags: (flags) =>
      set((state) => {
        if (flags.length === 0) return {};
        const owned = new Set(state.story.flags);
        const missing = flags.filter((flag) => !owned.has(flag));
        if (missing.length === 0) return {};
        return autosave({ story: { ...state.story, flags: [...state.story.flags, ...missing] } });
      }),
  };
});

/**
 * Applies a decision's declared story flags and records the committed decision
 * id. Idempotent: re-applying the same decision never duplicates a flag.
 */
function commitStoryFlags(
  story: GameDomainState["story"],
  decisionId: string,
  flags: string[],
): GameDomainState["story"] {
  const nextFlags = new Set(story.flags);
  for (const flag of flags) nextFlags.add(flag);
  const nextDecisions = new Set(story.committedDecisionIds);
  nextDecisions.add(decisionId);
  return {
    flags: [...nextFlags],
    committedDecisionIds: [...nextDecisions],
  };
}

/** Short, data-derived summary stored with each applied decision. */
function summarizeImpact(result: DecisionResult): string {  const keys = Object.keys(result.after) as (keyof typeof result.after)[];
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

  // Campaign-order guard: a locked mission must never be mutated through the
  // store API, so a stale event or a direct call cannot advance a mission the
  // player has not reached yet.
  if (mission.status === "locked" || mission.status === "completed") return null;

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
    // Locked missions cannot be advanced by finishing learning content for a
    // chapter the player has not reached yet.
    if (mission.status === "locked") continue;
    const gated = definition.objectives.filter((objective) => objective.learningId === learningId);
    if (gated.length === 0) continue;
    next = withMission(next, missionId, (current) => {
      let updated = current;
      for (const objective of gated) {
        updated = completeObjective(updated, objective.id);
      }
      return updated;
    });
  }
  return next;
}
