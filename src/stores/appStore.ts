import { create } from "zustand";
import type {
  GameStatus,
  MissionId,
  PanelId,
  ScreenId,
} from "@/types";

export interface AppState {
  /** Active React screen (application UI state). */
  screen: ScreenId;
  /** Active overlay panel, if any. Panels are owned by React. */
  activePanel: PanelId | null;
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

  navigate: (screen: ScreenId) => void;
  openPanel: (panel: PanelId) => void;
  closePanel: () => void;
  selectMission: (missionId: MissionId) => void;
  selectDistrict: (districtId: string | null) => void;
  setGameStatus: (status: GameStatus, error?: string | null) => void;
  setPaused: (paused: boolean) => void;
  recordGameEvent: (message: string) => void;
  recordVisit: (objectId: string) => void;
  resetSession: () => void;
}

const initialState = {
  screen: "landing" as ScreenId,
  activePanel: null as PanelId | null,
  selectedMissionId: null as MissionId | null,
  selectedDistrictId: null as string | null,
  gameStatus: "idle" as GameStatus,
  gameError: null as string | null,
  isPaused: false,
  lastGameEvent: null as string | null,
  visitedObjects: {} as Record<string, string>,
};

/**
 * Authoritative shared application state. Phaser never duplicates this state;
 * it only holds transient render state.
 */
export const useAppStore = create<AppState>((set) => ({
  ...initialState,

  navigate: (screen) => set({ screen, activePanel: null }),
  openPanel: (panel) => set({ activePanel: panel }),
  closePanel: () => set({ activePanel: null }),
  selectMission: (missionId) => set({ selectedMissionId: missionId }),
  selectDistrict: (districtId) => set({ selectedDistrictId: districtId }),
  setGameStatus: (status, error = null) => set({ gameStatus: status, gameError: error }),
  setPaused: (paused) => set({ isPaused: paused }),
  recordGameEvent: (message) => set({ lastGameEvent: message }),
  recordVisit: (objectId) =>
    set((state) => ({
      visitedObjects: { ...state.visitedObjects, [objectId]: new Date().toISOString() },
    })),
  resetSession: () => set({ ...initialState }),
}));
