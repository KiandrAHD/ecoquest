import type { InteractableType, MissionId } from "@/types";

/**
 * Canonical event names that cross the React <-> Phaser boundary.
 * Keep names stable: both the game scenes and the React bridge reference them.
 */
export const GAME_EVENTS = {
  /** Emitted by Phaser when the runtime has booted successfully. */
  GAME_READY: "GAME_READY",
  /** Emitted by Phaser when the runtime or a scene fails to initialize. */
  GAME_ERROR: "GAME_ERROR",
  /** Phaser -> React: the player inspected an interactable object. */
  PLAYER_INTERACTED: "PLAYER_INTERACTED",
  /** Phaser -> React: request opening the learning panel. */
  REQUEST_OPEN_LEARNING_PANEL: "REQUEST_OPEN_LEARNING_PANEL",
  /** Phaser -> React: request opening the decision panel (reserved). */
  REQUEST_OPEN_DECISION_PANEL: "REQUEST_OPEN_DECISION_PANEL",
  /** React -> Phaser: pause world simulation and input. */
  PAUSE_GAME: "PAUSE_GAME",
  /** React -> Phaser: resume world simulation and input. */
  RESUME_GAME: "RESUME_GAME",
  /** React -> Phaser: apply a partial presentation state change. */
  SET_GAME_STATE: "SET_GAME_STATE",
  /** Phaser -> React: an objective/progress marker updated (reserved). */
  MISSION_OBJECTIVE_UPDATED: "MISSION_OBJECTIVE_UPDATED",
} as const;

export type GameEventName = (typeof GAME_EVENTS)[keyof typeof GAME_EVENTS];

export interface InteractablePayload {
  objectId: string;
  objectType: InteractableType;
  label: string;
  missionId: MissionId | null;
  progress: { visited: number; total: number };
}

export interface GameReadyPayload {
  sceneKey: string;
}

export interface GameErrorPayload {
  message: string;
}

export interface PauseGamePayload {
  reason?: string;
}

export interface ResumeGamePayload {
  reason?: string;
}

export interface SetGameStatePayload {
  paused?: boolean;
  highlightId?: string | null;
}

/**
 * Typed mapping of every event to its payload. Used to make the bridge fully typed.
 */
export interface GameEventMap {
  GAME_READY: GameReadyPayload;
  GAME_ERROR: GameErrorPayload;
  PLAYER_INTERACTED: InteractablePayload;
  REQUEST_OPEN_LEARNING_PANEL: InteractablePayload;
  REQUEST_OPEN_DECISION_PANEL: InteractablePayload;
  PAUSE_GAME: PauseGamePayload;
  RESUME_GAME: ResumeGamePayload;
  SET_GAME_STATE: SetGameStatePayload;
  MISSION_OBJECTIVE_UPDATED: InteractablePayload;
}
