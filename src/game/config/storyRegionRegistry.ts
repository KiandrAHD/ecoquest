import { getStoryRegionMap, type StoryRegionMap } from "@/data/story-mode/regionMaps";

/**
 * Module-level holder for the Story Mode region the runtime should load.
 *
 * Mirrors the Mission Mode `missionWorldRegistry` pattern: React registers the
 * target region before the Phaser runtime boots, and the Story world scene
 * reads the active region in `init()`. It is intentionally separate from the
 * mission registry so neither mode can overwrite the other's selection.
 */
interface ActiveStoryRegion {
  regionId: string;
  episodeId: string;
}

let activeRegion: ActiveStoryRegion = { regionId: "greenhaven-village", episodeId: "ep-prologue" };

export function setActiveStoryRegion(regionId: string, episodeId: string): void {
  activeRegion = { regionId, episodeId };
}

export function getActiveStoryRegion(): ActiveStoryRegion {
  return activeRegion;
}

export function getActiveStoryRegionMap(): StoryRegionMap {
  return getStoryRegionMap(activeRegion.regionId) ?? (getStoryRegionMap("greenhaven-village") as StoryRegionMap);
}
