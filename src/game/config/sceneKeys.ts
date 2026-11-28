export const SCENE_KEYS = {
  BOOT: "BootScene",
  PRELOAD: "PreloadScene",
  WORLD: "WorldScene",
  WORLD_MAP: "WorldMapScene",
} as const;

export type SceneKey = (typeof SCENE_KEYS)[keyof typeof SCENE_KEYS];

/** Game kinds rendered by one canvas host. */
export type GameKind = "world-map" | "mission";
