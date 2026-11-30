/**
 * Shared application types for ECOQUEST.
 * Domain identifiers remain stable in English; UI copy is localized in data files.
 */

export type ScreenId =
  | "landing"
  | "menu"
  | "how-to-play"
  | "world-map"
  | "mission-select"
  | "game-prototype"
  | "pre-test"
  | "post-test"
  | "learning-report";

export type PanelId = "learning" | "dialogue" | "decision" | "minigame";

export type MissionId =
  | "save-our-river"
  | "zero-waste-neighborhood"
  | "power-the-future";

export type DistrictId =
  | "river"
  | "market"
  | "education"
  | "green"
  | "energy";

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
