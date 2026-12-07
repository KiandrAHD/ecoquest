/**
 * Shared application types for ECOQUEST.
 * Domain identifiers remain stable in English; UI copy is localized in data files.
 */

export type ScreenId =
  | "landing"
  | "menu"
  | "how-to-play"
  | "world-map"
  | "district-detail"
  | "district-mission"
  | "mission-select"
  | "game-prototype"
  | "pre-test"
  | "post-test"
  | "learning-report"
  | "story-mode"
  | "save-slots"
  | "campaign-save-slots"
  | "story-save-slots";

export type PanelId = "learning" | "dialogue" | "decision" | "minigame";

/**
 * Six missions, in strict progression order. Mission 03 (`power-the-future`)
 * keeps its stable id even though it is now the fifth chapter, so an existing
 * save never loses its energy progress.
 */
export type MissionId =
  | "save-our-river"
  | "zero-waste-neighborhood"
  | "clean-water-lessons"
  | "grow-the-green"
  | "power-the-future"
  | "circular-city";

/** Six districts, one per mission. */
export type DistrictId =
  | "river"
  | "market"
  | "education"
  | "green"
  | "energy"
  | "waste";

export type MissionStatus =
  | "available"
  | "active"
  | "locked"
  | "completed"
  | "supporting";

export type GameStatus = "idle" | "loading" | "ready" | "error";

export type InteractableType = "npc" | "clue" | "knowledge" | "community" | "eco";

/** A world object the player has inspected. Powers the adventure journal. */
export interface DiscoveryEntry {
  id: string;
  label: string;
  type: InteractableType;
  missionId: MissionId | null;
  /** ISO timestamp of the first inspection. */
  at: string;
}
