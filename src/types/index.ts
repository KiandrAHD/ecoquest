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
  | "game-prototype";

export type PanelId = "learning" | "dialogue";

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
