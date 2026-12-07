import { create } from "zustand";
import type {
  DiscoveryEntry,
  GameStatus,
  InteractableType,
  MissionId,
  PanelId,
  ScreenId,
} from "@/types";
import type { DistrictId } from "@/types";
import { screenFallback } from "@/app/screenAccess";
import { getDistrictByMissionId, missionBelongsToDistrict } from "@/data/districts";
import { useGameStore } from "@/stores/gameStore";
import {
  clearProgress,
  loadProgress,
  saveProgress,
  type ProgressSnapshot,
} from "@/services/storage/progressStorage";
import { clearAllLocalData } from "@/services/storage/clearAllData";
import { useSettingsStore } from "@/stores/settingsStore";
import type { SaveSlotMode } from "@/services/storage/saveSlots";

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

/** Route info reported by Phaser for the active objective. */
export interface NavigationTarget {
  objectiveId: string | null;
  hotspotId: string | null;
  state: "path" | "arrived" | "unreachable" | "missing-hotspot";
  /** Perkiraan jarak tempuh dalam satuan tile. */
  distanceTiles: number;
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
  /** Section the journal should focus when opened from mission guidance. */
  journalFocus: "reflection" | null;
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
  /** Object id whose NPC dialogue is open (stable hotspot id). */
  dialogueObjectId: string | null;
  /** Nearest interactable in the world, or null when nothing is in range. */
  interactTarget: InteractTarget | null;
  /** Current route to the active objective, reported by Phaser. */
  navigationTarget: NavigationTarget | null;
  /** ISO timestamp of the last successful local save, or null. */
  lastSavedAt: string | null;
  /** Mode requested by the game-style save slot selector. */
  saveSlotMode: SaveSlotMode | null;

  navigate: (screen: ScreenId) => void;
  openSaveSlots: (mode: SaveSlotMode) => void;
  openPanel: (panel: PanelId) => void;
  closePanel: () => void;
  openSettings: () => void;
  closeSettings: () => void;
  openJournal: () => void;
  openJournalAtReflection: () => void;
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
  /** Records the stable object id for the open NPC dialogue. */
  setDialogueObjectId: (objectId: string | null) => void;
  /** Records the nearest interactable (or null when none is in range). */
  setInteractTarget: (target: InteractTarget | null) => void;
  /** Records the current navigation route to the active objective. */
  setNavigationTarget: (target: NavigationTarget | null) => void;
  /** Clears exploration progress for the active mission (restart). */
  resetMissionProgress: () => void;
  /** Loads persisted exploration progress from local storage. */
  hydrateProgress: () => void;
  /** Deletes persisted exploration progress and clears in-memory state. */
  resetProgress: () => void;
  /**
   * Deletes ALL local data (game save, exploration journal, and settings),
   * resets every store to its fresh state, and returns to the main menu.
   * The game can then be replayed from the very beginning.
   */
  eraseAllLocalData: () => void;
  resetSession: () => void;
}

const initialState = {
  screen: "landing" as ScreenId,
  activePanel: null as PanelId | null,
  settingsOpen: false,
  journalOpen: false,
  journalFocus: null as "reflection" | null,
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
  dialogueObjectId: null as string | null,
  interactTarget: null as InteractTarget | null,
  navigationTarget: null as NavigationTarget | null,
  lastSavedAt: null as string | null,
  saveSlotMode: null as SaveSlotMode | null,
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

  navigate: (screen) =>
    set((state) => ({
      screen: screenFallback(
        screen,
        useGameStore.getState(),
        state.selectedMissionId,
        (state.selectedDistrictId as DistrictId | null) ?? null,
      ),
      activePanel: null,
    })),
  openSaveSlots: (mode) => set({ screen: mode === "story" ? "story-save-slots" : "campaign-save-slots", saveSlotMode: mode, activePanel: null }),
  openPanel: (panel) => set({ activePanel: panel }),
  closePanel: () => set({ activePanel: null }),
  openSettings: () => set({ settingsOpen: true }),
  closeSettings: () => set({ settingsOpen: false }),
  openJournal: () => set({ journalOpen: true, journalFocus: null }),
  openJournalAtReflection: () => set({ journalOpen: true, journalFocus: "reflection" }),
  closeJournal: () => set({ journalOpen: false, journalFocus: null }),
  selectMission: (missionId) => {
    const state = useGameStore.getState();
    if (!state.progression.missions[missionId] || !["available", "in-progress", "completed"].includes(state.progression.missions[missionId].status)) {
      return;
    }
    // Selecting a mission always re-anchors the district it belongs to, so
    // `mission.districtId === selectedDistrictId` can never go stale after a
    // mission choice made outside the world map.
    set({
      selectedMissionId: missionId,
      selectedDistrictId: getDistrictByMissionId(missionId)?.id ?? null,
    });
  },
  selectDistrict: (districtId) =>
    set((state) => ({
      selectedDistrictId: districtId,
      // A district pick is not a mission pick. The only mission kept alive is the
      // one authored for this district; anything else was stale from a previous
      // district and would otherwise leak its world into the next page.
      selectedMissionId:
        districtId && state.selectedMissionId && missionBelongsToDistrict(districtId as DistrictId, state.selectedMissionId)
          ? state.selectedMissionId
          : null,
    })),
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

  setDialogueObjectId: (objectId) =>
    set((state) => (state.dialogueObjectId === objectId ? state : { dialogueObjectId: objectId })),

  setInteractTarget: (target) =>
    set((state) => {
      const current = state.interactTarget;
      if (!current && !target) return state;
      if (current && target && current.objectId === target.objectId && current.prompt === target.prompt) {
        return state;
      }
      return { interactTarget: target };
    }),

  setNavigationTarget: (target) =>
    set((state) => {
      const current = state.navigationTarget;
      if (!current && !target) return state;
      if (
        current &&
        target &&
        current.objectiveId === target.objectiveId &&
        current.hotspotId === target.hotspotId &&
        current.state === target.state &&
        current.distanceTiles === target.distanceTiles
      ) {
        return state;
      }
      return { navigationTarget: target };
    }),

  resetMissionProgress: () => {
    const cleared: AppState = {
      ...get(),
      visitedObjects: {},
      discoveries: [],
      objectiveTotal: 0,
      interactTarget: null,
      learningObjectId: null,
      dialogueObjectId: null,
      navigationTarget: null,
    };
    saveProgress(persistedSnapshot(cleared));
    set({ visitedObjects: {}, discoveries: [], objectiveTotal: 0, interactTarget: null, learningObjectId: null, dialogueObjectId: null, navigationTarget: null });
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
    set({ visitedObjects: {}, discoveries: [], objectiveTotal: 0, interactTarget: null, learningObjectId: null, dialogueObjectId: null, navigationTarget: null, lastSavedAt: null });
  },

  eraseAllLocalData: () => {
    // Storage first, then in-memory resets. None of the resets below write
    // back to storage (game reset only clears, settings erase does not save),
    // so the device is left with no ECOQUEST payload at all.
    clearAllLocalData();
    useGameStore.getState().resetProgress();
    useSettingsStore.getState().eraseAll();
    set({ ...initialState, screen: "menu" });
  },

  resetSession: () => set({ ...initialState }),
}));
