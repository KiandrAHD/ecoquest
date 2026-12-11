import type { DistrictId, InteractableType, MissionId, MissionStatus } from "@/types";

/**
 * Canonical event names that cross the React <-> Phaser boundary.
 * Keep names stable: both the game scenes and the React bridge reference them.
 */
export const GAME_EVENTS = {
  /** Emitted by Phaser when the runtime has booted successfully. */
  GAME_READY: "GAME_READY",
  /** Emitted by Phaser when the runtime or a scene fails to initialize. */
  GAME_ERROR: "GAME_ERROR",
  /** Phaser -> React: the world map finished building its scene. */
  MAP_READY: "MAP_READY",
  /** Phaser -> React: a district marker was activated. */
  DISTRICT_SELECTED: "DISTRICT_SELECTED",
  /** React -> Phaser: presentation update for the map markers. */
  SET_MAP_STATE: "SET_MAP_STATE",
  /** React -> Phaser: focus the camera on a district. */
  FOCUS_DISTRICT: "FOCUS_DISTRICT",
  /** React -> Phaser: change the world-map zoom without recreating its scene. */
  MAP_ZOOM: "MAP_ZOOM",
  /** React -> Phaser: restore the island framing. */
  RESET_MAP_VIEW: "RESET_MAP_VIEW",
  /** Phaser -> React: the mission scene is ready. */
  MISSION_SCENE_READY: "MISSION_SCENE_READY",
  /** Phaser -> React: the player inspected an interactable object. */
  PLAYER_INTERACTED: "PLAYER_INTERACTED",
  /** Phaser -> React: request opening a panel for an interactable. */
  REQUEST_OPEN_LEARNING_PANEL: "REQUEST_OPEN_LEARNING_PANEL",
  /** Phaser -> React: request opening the decision panel. */
  REQUEST_OPEN_DECISION_PANEL: "REQUEST_OPEN_DECISION_PANEL",
  /** Phaser -> React: request opening a dialogue for an NPC. */
  REQUEST_OPEN_DIALOGUE: "REQUEST_OPEN_DIALOGUE",
  /** React -> Phaser: pause world simulation and input. */
  PAUSE_GAME: "PAUSE_GAME",
  /** React -> Phaser: resume world simulation and input. */
  RESUME_GAME: "RESUME_GAME",
  /** React -> Phaser: apply a partial presentation state change. */
  SET_GAME_STATE: "SET_GAME_STATE",
  /** Phaser -> React: an objective progress marker updated. */
  MISSION_OBJECTIVE_UPDATED: "MISSION_OBJECTIVE_UPDATED",
  /** Phaser -> React: the nearest interactable changed (drives the interact button). */
  INTERACT_TARGET_CHANGED: "INTERACT_TARGET_CHANGED",
  /** React -> Phaser: on-screen d-pad / touch movement state. */
  PLAYER_INPUT: "PLAYER_INPUT",
  /** React -> Phaser: the player pressed the interact control. */
  REQUEST_INTERACT: "REQUEST_INTERACT",
  /** React -> Phaser: walk to a specific hotspot (mission list shortcut). */
  FOCUS_HOTSPOT: "FOCUS_HOTSPOT",
  /** React -> Phaser: apply user preferences (prompts, camera, motion, fonts). */
  SET_WORLD_PREFS: "SET_WORLD_PREFS",
  /** React -> Phaser: restart the active mission world. */
  RESTART_MISSION: "RESTART_MISSION",
  /** Phaser -> React: route/waypoint changed (drives distance + direction in the guide). */
  NAVIGATION_UPDATED: "NAVIGATION_UPDATED",
  /** Phaser -> React: player moved in the world (tutorial validation). */
  PLAYER_MOVED: "PLAYER_MOVED",

  // --- Story Mode (isolated; never reinterprets mission events) ---
  /** Phaser -> React: the Story Mode world scene finished building. */
  STORY_SCENE_READY: "STORY_SCENE_READY",
  /** Phaser -> React: the nearest Story interactable changed (or none). */
  STORY_INTERACT_TARGET_CHANGED: "STORY_INTERACT_TARGET_CHANGED",
  /** Phaser -> React: the player triggered an interactable / collectible. */
  STORY_INTERACTION_REQUESTED: "STORY_INTERACTION_REQUESTED",
  /** Phaser -> React: the player entered a discovery zone. */
  STORY_LOCATION_DISCOVERED: "STORY_LOCATION_DISCOVERED",
  /** Phaser -> React: the player observed a wildlife species. */
  STORY_WILDLIFE_OBSERVED: "STORY_WILDLIFE_OBSERVED",
  /** Phaser -> React: the player reached a region exit. */
  STORY_EXIT_ENTERED: "STORY_EXIT_ENTERED",
  /** Phaser -> React: the player is standing near a locked region exit. */
  STORY_EXIT_LOCKED: "STORY_EXIT_LOCKED",
  /** Phaser -> React: the active region changed. */
  STORY_REGION_CHANGED: "STORY_REGION_CHANGED",
  /** Phaser -> React: a safe checkpoint position was reported. */
  STORY_CHECKPOINT_SAVED: "STORY_CHECKPOINT_SAVED",
  /** React -> Phaser: load a region (with an optional spawn override). */
  STORY_SET_REGION: "STORY_SET_REGION",
  /** React -> Phaser: pause Story Mode input and simulation. */
  STORY_PAUSE_GAME: "STORY_PAUSE_GAME",
  /** React -> Phaser: resume Story Mode input and simulation. */
  STORY_RESUME_GAME: "STORY_RESUME_GAME",
  /** React -> Phaser: the player pressed the Story interact control. */
  STORY_REQUEST_INTERACT: "STORY_REQUEST_INTERACT",
  /** React -> Phaser: a Story dialogue is open; freeze movement and input. */
  STORY_DIALOGUE_OPEN: "STORY_DIALOGUE_OPEN",
  /** React -> Phaser: the Story dialogue closed; restore movement and input. */
  STORY_DIALOGUE_CLOSE: "STORY_DIALOGUE_CLOSE",
  /** Phaser -> React: player moved to a new tile/facing (throttled, event-driven). */
  STORY_PLAYER_MOVED: "STORY_PLAYER_MOVED",
  /** React -> Phaser: draw/clear the world navigation marker at a target. */
  STORY_SET_NAV_TARGET: "STORY_SET_NAV_TARGET",
  /** Phaser -> React: throttled stamina/sprint state for the Story HUD. */
  STORY_STAMINA_CHANGED: "STORY_STAMINA_CHANGED",
} as const;

export type GameEventName = (typeof GAME_EVENTS)[keyof typeof GAME_EVENTS];

export interface InteractablePayload {
  objectId: string;
  objectType: InteractableType;
  label: string;
  missionId: MissionId | null;
  progress: { visited: number; total: number };
}

export interface DialogueRequestPayload {
  objectId: string;
  npcId: string;
  label: string;
  missionId: MissionId | null;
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
  /** Visual world state derived from domain decisions (never the source of truth). */
  visualState?: string[];
}

export interface DistrictSelectedPayload {
  districtId: DistrictId;
  fromPointer: boolean;
}

export interface SetMapStatePayload {
  statuses?: Partial<Record<DistrictId, MissionStatus>>;
  selectedDistrictId?: DistrictId;
}

export interface FocusDistrictPayload {
  districtId: DistrictId;
}

export interface MapZoomPayload {
  direction: "in" | "out" | "fit";
}

export interface MissionSceneReadyPayload {
  missionId: MissionId;
  districtId: DistrictId;
  /** Number of interactable objectives in the scene (drives the HUD denominator). */
  objectiveTotal?: number;
}

export interface PlayerInputPayload {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  /**
   * Optional analog vector in screen space (-1..1 each). Absent or zero means
   * "no analog input" and the booleans above are used (keyboard/D-pad path).
   */
  axisX?: number;
  axisY?: number;
  /**
   * Hold-to-sprint flag from the on-screen sprint button. Only Story Mode
   * consumes it; Mission Mode ignores it. Absent means "not held".
   */
  sprint?: boolean;
}

export interface FocusHotspotPayload {
  objectId: string;
}

/**
 * Phaser -> React: nearest interactable. `objectId: null` means nothing is in
 * range, which is what disables the interact button instead of guessing.
 */
export interface InteractTargetPayload {
  objectId: string | null;
  label: string;
  /** Short verb shown on the prompt chip, e.g. "Periksa saluran air". */
  prompt: string;
  objectType: InteractableType | null;
}

/**
 * Preferences the Phaser layer must honour to stay consistent with the React
 * settings UI. Sent whenever the relevant preferences change and re-sent on
 * GAME_READY/MAP_READY, because a scene may mount after the first push.
 */
export interface WorldPreferencesPayload {
  /** Show the in-world "E ·" interaction chip. */
  interactionPrompts: boolean;
  /** Camera follows the player instead of staying fixed. */
  cameraFollow: boolean;
  /** Disable decorative motion inside the scene. */
  reducedMotion: boolean;
  /** CSS font stack for body/label text. */
  bodyFont: string;
  /** CSS font stack for headings. */
  displayFont: string;
  /** Multiplier applied to in-canvas font sizes. */
  fontScale: number;
  /** Allow tap/click-to-move on empty ground. */
  tapToMove?: boolean;
}

export interface EmptyPayload {
  reason?: string;
}

/** Status rute yang dilaporkan Phaser ke React untuk panduan. */
export type QuestRouteStatePayload = "path" | "arrived" | "unreachable" | "missing-hotspot";

export interface NavigationUpdatePayload {
  objectiveId: string | null;
  hotspotId: string | null;
  state: QuestRouteStatePayload;
  /** Perkiraan jarak tempuh dalam satuan tile. */
  distanceTiles: number;
}

export interface PlayerMovedPayload {
  /** World position, useful for validation and debug only. */
  x: number;
  y: number;
  /** True when this frame applied manual or auto movement. */
  moving: boolean;
}

export type StoryFacingPayload = "up" | "down" | "left" | "right";

export interface StorySceneReadyPayload {
  regionId: string;
  episodeId: string;
}

/** Regexp-free union of Story interactable kinds (kept in sync with content). */
export type StoryInteractKindPayload = "npc" | "object" | "inspect" | "collect" | "wildlife" | "exit";

export interface StoryInteractTargetPayload {
  id: string | null;
  label: string;
  prompt: string;
  kind: StoryInteractKindPayload | null;
}

export interface StoryInteractionPayload {
  id: string;
  kind: StoryInteractKindPayload;
  objectId: string;
  characterId?: string;
  dialogueId?: string;
  collectibleId?: string;
}

/** Phaser -> React: the player observed a wildlife species. */
export interface StoryWildlifeObservedPayload {
  wildlifeId: string;
  species: string;
  observation: string;
}

export interface StoryLocationDiscoveredPayload {
  locationId: string;
  label: string;
}

export interface StoryExitPayload {
  exitId: string;
  label: string;
  toRegionId: string;
  toEpisodeId: string;
}

export interface StoryExitLockedPayload {
  exitId: string;
  label: string;
  toRegionId: string;
}

export interface StoryRegionChangedPayload {
  regionId: string;
  episodeId: string;
}

export interface StoryCheckpointPayload {
  regionId: string;
  episodeId: string;
  x: number;
  y: number;
  facing: StoryFacingPayload;
}

export interface StorySetRegionPayload {
  regionId: string;
  episodeId: string;
  spawn?: { x: number; y: number; facing: StoryFacingPayload };
}

export interface StoryPlayerMovedPayload {
  x: number;
  y: number;
  facing: StoryFacingPayload;
  tileX: number;
  tileY: number;
}

export interface StoryStaminaPayload {
  /** Rounded 0..100 stamina for the HUD bar. */
  stamina: number;
  sprinting: boolean;
  exhausted: boolean;
}

export interface StorySetNavTargetPayload {
  targetId: string;
  label: string;
  x: number;
  y: number;
  /** Route state so the scene can render arrival vs. active path. */
  state?: "path" | "arrived" | "unreachable" | "missing-target";
  /** World-pixel waypoints (first = player) for the soft-gold route line. */
  route?: Array<{ x: number; y: number }>;
  /**
   * Objective this target belongs to. The world scene only renders markers
   * whose objective is still the authoritative active objective, so a
   * completed objective's marker can never outlive its completion.
   */
  objectiveId?: string;
  /** Region the target was resolved in; mismatches against the live scene clear. */
  regionId?: string;
  /**
   * Monotonically increasing navigation request id. Payloads at or below the
   * last accepted revision are stale duplicates and must be ignored so an
   * older event cannot resurrect a superseded target.
   */
  revision?: number;
}

/**
 * Typed mapping of every event to its payload. Used to make the bridge fully typed.
 */
export interface GameEventMap {
  GAME_READY: GameReadyPayload;
  GAME_ERROR: GameErrorPayload;
  MAP_READY: GameReadyPayload;
  DISTRICT_SELECTED: DistrictSelectedPayload;
  SET_MAP_STATE: SetMapStatePayload;
  FOCUS_DISTRICT: FocusDistrictPayload;
  MAP_ZOOM: MapZoomPayload;
  RESET_MAP_VIEW: EmptyPayload;
  MISSION_SCENE_READY: MissionSceneReadyPayload;
  PLAYER_INTERACTED: InteractablePayload;
  REQUEST_OPEN_LEARNING_PANEL: InteractablePayload;
  REQUEST_OPEN_DECISION_PANEL: InteractablePayload;
  REQUEST_OPEN_DIALOGUE: DialogueRequestPayload;
  PAUSE_GAME: PauseGamePayload;
  RESUME_GAME: ResumeGamePayload;
  SET_GAME_STATE: SetGameStatePayload;
  MISSION_OBJECTIVE_UPDATED: InteractablePayload;
  INTERACT_TARGET_CHANGED: InteractTargetPayload;
  PLAYER_INPUT: PlayerInputPayload;
  REQUEST_INTERACT: EmptyPayload;
  FOCUS_HOTSPOT: FocusHotspotPayload;
  SET_WORLD_PREFS: WorldPreferencesPayload;
  RESTART_MISSION: EmptyPayload;
  NAVIGATION_UPDATED: NavigationUpdatePayload;
  PLAYER_MOVED: PlayerMovedPayload;
  STORY_SCENE_READY: StorySceneReadyPayload;
  STORY_INTERACT_TARGET_CHANGED: StoryInteractTargetPayload;
  STORY_INTERACTION_REQUESTED: StoryInteractionPayload;
  STORY_LOCATION_DISCOVERED: StoryLocationDiscoveredPayload;
  STORY_WILDLIFE_OBSERVED: StoryWildlifeObservedPayload;
  STORY_EXIT_ENTERED: StoryExitPayload;
  /** Phaser -> React: the player is standing near a locked exit (no travel). */
  STORY_EXIT_LOCKED: StoryExitLockedPayload | null;
  STORY_REGION_CHANGED: StoryRegionChangedPayload;
  STORY_CHECKPOINT_SAVED: StoryCheckpointPayload;
  STORY_SET_REGION: StorySetRegionPayload;
  STORY_PAUSE_GAME: EmptyPayload;
  STORY_RESUME_GAME: EmptyPayload;
  STORY_REQUEST_INTERACT: EmptyPayload;
  STORY_DIALOGUE_OPEN: EmptyPayload;
  STORY_DIALOGUE_CLOSE: EmptyPayload;
  STORY_PLAYER_MOVED: StoryPlayerMovedPayload;
  STORY_SET_NAV_TARGET: (StorySetNavTargetPayload & { clear?: false }) | { clear: true; revision?: number } | null;
  STORY_STAMINA_CHANGED: StoryStaminaPayload;
}
