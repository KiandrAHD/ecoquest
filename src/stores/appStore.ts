import { create } from "zustand";
import type {
  DiscoveryEntry,
  GameStatus,
  InteractableType,
  MissionId,
  PanelId,
  ScreenId,
} from "@/types";
import {
  clearProgress,
  loadProgress,
  saveProgress,
  type ProgressSnapshot,
} from "@/services/storage/progressStorage";

/** Metadata emitted by Phaser when the player inspects a world object. */
export interface VisitMeta {
  label?: string;
  type?: InteractableType;
  missionId?: MissionId | null;
}

/** Nearest interactable reported by the mission scene. */
export interface InteractTarget {
  objectId: string;
  label: string;
  prompt: string;
  objectType: InteractableType;
}

export interface AppState {
  /** Active React screen (application UI state). */
  screen: ScreenId;
  /** Active overlay panel, if any. Panels are owned by React. */
  activePanel: PanelId | null;
  /** Settings dialog visibility. Opening it never changes the active screen. */
  settingsOpen: boolean;
  /** Adventure journal (discovery log) visibility. */
  journalOpen: boolean;
  /** Mission currently being previewed or played (domain selection). */
  selectedMissionId: MissionId | null;
  /** District currently selected on the world map. */
  selectedDistrictId: string | null;
  /** Game presentation state, mirrored from the Phaser runtime. */
  gameStatus: GameStatus;
  gameError: string | null;
  isPaused: boolean;
  /** Last meaningful event surfaced from Phaser, for the prototype event log. */
  lastGameEvent: string | null;
  /** Visited interaction points, keyed by object id. */
  visitedObjects: Record<string, string>;
  /** Ordered discovery log for the journal, newest first. */
  discoveries: DiscoveryEntry[];
  /** Objective denominator reported by the mission scene. */
  objectiveTotal: number;
  /** Object id whose learning panel is open (stable hotspot id). */
  learningObjectId: string | null;
  /** Nearest interactable in the world, or null when nothing is in range. */
  interactTarget: InteractTarget | null;
  /** ISO timestamp of the last successful local save, or null. */
  lastSavedAt: string | null;

  navigate: (screen: ScreenId) => void;
  openPanel: (panel: PanelId) => void;
  closePanel: () => void;
  openSettings: () => void;
  closeSettings: () => void;
  openJournal: () => void;
  closeJournal: () => void;
  selectMission: (missionId: MissionId) => void;
  selectDistrict: (districtId: string | null) => void;
  setGameStatus: (status: GameStatus, error?: string | null) => void;
  setPaused: (paused: boolean) => void;
  recordGameEvent: (message: string) => void;
  recordVisit: (objectId: string, meta?: VisitMeta) => void;
  setObjectiveTotal: (total: number) => void;
  /** Records the stable learning id currently shown in the learning panel. */
  setLearningObjectId: (objectId: string | null) => void;
  /** Records the nearest interactable (or null when none is in range). */
  setInteractTarget: (target: InteractTarget | null) => void;
  /** Clears exploration progress for the active mission (restart). */
  resetMissionProgress: () => void;
  /** Loads persisted exploration progress from local storage. */
  hydrateProgress: () => void;
  /** Deletes persisted exploration progress and clears in-memory state. */
  resetProgress: () => void;
  resetSession: () => void;
}

const initialState = {
  screen: "landing" as ScreenId,
  activePanel: null as PanelId | null,
  settingsOpen: false,
  journalOpen: false,
  selectedMissionId: null as MissionId | null,
  selectedDistrictId: null as string | null,
  gameStatus: "idle" as GameStatus,
  gameError: null as string | null,
  isPaused: false,
  lastGameEvent: null as string | null,
  visitedObjects: {} as Record<string, string>,
  discoveries: [] as DiscoveryEntry[],
  objectiveTotal: 0,
  learningObjectId: null as string | null,
  interactTarget: null as InteractTarget | null,
  lastSavedAt: null as string | null,
};

function persistedSnapshot(state: AppState): ProgressSnapshot {
  return {
    visitedObjects: state.visitedObjects,
    discoveries: state.discoveries,
    updatedAt: state.lastSavedAt,
  };
}

/**
 * Authoritative shared application state. Phaser never duplicates this state;
 * it only holds transient render state.
 */
export const useAppStore = create<AppState>((set, get) => ({
  ...initialState,

  navigate: (screen) => set({ screen, activePanel: null }),
  openPanel: (panel) => set({ activePanel: panel }),
  closePanel: () => set({ activePanel: null }),
  openSettings: () => set({ settingsOpen: true }),
  closeSettings: () => set({ settingsOpen: false }),
  openJournal: () => set({ journalOpen: true }),
  closeJournal: () => set({ journalOpen: false }),
  selectMission: (missionId) => set({ selectedMissionId: missionId }),
  selectDistrict: (districtId) => set({ selectedDistrictId: districtId }),
  setGameStatus: (status, error = null) => set({ gameStatus: status, gameError: error }),
  setPaused: (paused) => set({ isPaused: paused }),
  recordGameEvent: (message) => set({ lastGameEvent: message }),

  recordVisit: (objectId, meta) =>
    set((state) => {
      if (state.visitedObjects[objectId]) return state;
      const at = new Date().toISOString();
      const entry: DiscoveryEntry = {
        id: objectId,
        label: meta?.label ?? objectId,
        type: meta?.type ?? "clue",
        missionId: meta?.missionId ?? null,
        at,
      };
      const next: AppState = {
        ...state,
        visitedObjects: { ...state.visitedObjects, [objectId]: at },
        discoveries: [entry, ...state.discoveries],
      };
      const saved = saveProgress(persistedSnapshot(next));
      return { ...next, lastSavedAt: saved ? at : state.lastSavedAt };
    }),

  setObjectiveTotal: (total) =>
    set((state) => (state.objectiveTotal === total ? state : { objectiveTotal: total })),

  setLearningObjectId: (objectId) =>
    set((state) => (state.learningObjectId === objectId ? state : { learningObjectId: objectId })),

  setInteractTarget: (target) =>
    set((state) => {
      const current = state.interactTarget;
      if (!current && !target) return state;
      if (current && target && current.objectId === target.objectId && current.prompt === target.prompt) {
        return state;
      }
      return { interactTarget: target };
    }),

  resetMissionProgress: () => {
    const cleared: AppState = {
      ...get(),
      visitedObjects: {},
      discoveries: [],
      objectiveTotal: 0,
      interactTarget: null,
      learningObjectId: null,
    };
    saveProgress(persistedSnapshot(cleared));
    set({ visitedObjects: {}, discoveries: [], objectiveTotal: 0, interactTarget: null, learningObjectId: null });
  },

  hydrateProgress: () => {
    const snapshot = loadProgress();
    set({
      visitedObjects: snapshot.visitedObjects,
      discoveries: snapshot.discoveries,
      lastSavedAt: snapshot.updatedAt,
    });
  },

  resetProgress: () => {
    clearProgress();
    set({ visitedObjects: {}, discoveries: [], objectiveTotal: 0, interactTarget: null, learningObjectId: null, lastSavedAt: null });
  },

  resetSession: () => set({ ...initialState }),
}));
