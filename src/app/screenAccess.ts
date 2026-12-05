import type { GameDomainState } from "@/domain/types";
import type { MissionId, ScreenId } from "@/types";
import { MISSION_DEFINITIONS } from "@/data/missionDefinitions";

/**
 * Single, pure access policy for screens that depend on progression.
 *
 * The app has no separate router, so this module is the one place that decides
 * whether a screen/mission is reachable. It is called from the store's
 * `navigate`/`selectMission` and from the URL deep-link parser, so a locked
 * mission is rejected in *every* entry path — not merely hidden in the UI.
 */

/** A mission is accessible when the player actually reached it. */
export function isMissionAccessible(
  state: GameDomainState,
  missionId: MissionId | null | undefined,
): boolean {
  if (!missionId) return false;
  const status = state.progression.missions[missionId]?.status;
  return status === "available" || status === "in-progress" || status === "completed";
}

/** True only when every mission in the campaign is completed. */
export function allMissionsCompleted(state: GameDomainState): boolean {
  return MISSION_DEFINITIONS.every(
    (definition) => state.progression.missions[definition.id]?.status === "completed",
  );
}

/**
 * Resolves the screen the app should actually show. Gated screens fall back to
 * the world map when their requirement is unmet, so a deep link or a stale
 * selection can never open a locked mission or the post-test early. Every other
 * screen is returned unchanged.
 */
export function screenFallback(
  screen: ScreenId,
  state: GameDomainState,
  selectedMissionId: MissionId | null,
): ScreenId {
  switch (screen) {
    case "game-prototype":
      return isMissionAccessible(state, selectedMissionId) ? "game-prototype" : "world-map";
    case "post-test":
      return allMissionsCompleted(state) ? "post-test" : "world-map";
    default:
      return screen;
  }
}
