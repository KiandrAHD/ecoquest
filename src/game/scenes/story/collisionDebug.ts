/**
 * Collision-debug activation policy for the Story Mode world.
 *
 * The overlay is a developer tool. It must never appear in ordinary play, so
 * activation requires BOTH of the following:
 *
 *   1. A development build (`import.meta.env.DEV`). Production bundles ignore
 *      every activation mechanism below.
 *   2. An explicit opt-in for the current page load, either
 *      - the URL query `?storyDebug=1` (also accepts `true` / `collision`), or
 *      - `window.__ECOQUEST_STORY_DEBUG__ = true` from the dev console.
 *
 * When enabled, `F2` toggles the overlay on and off. The state is never
 * persisted: it lives only in memory for the current page load, is never
 * written to localStorage/save data, and is reset whenever the Story world
 * scene is created or shut down.
 */
export const STORY_DEBUG_QUERY_KEY = "storyDebug";

/** Keyboard shortcut that toggles the overlay once debug is enabled. */
export const STORY_DEBUG_KEY = "F2";

type DebugWindow = Window & { __ECOQUEST_STORY_DEBUG__?: boolean };

/** True when the current build is a development build. */
export function isStoryDebugBuild(): boolean {
  try {
    return Boolean(import.meta.env?.DEV);
  } catch {
    return false;
  }
}

function queryOptIn(search: string | undefined): boolean {
  if (!search) return false;
  const params = new URLSearchParams(search);
  const value = params.get(STORY_DEBUG_QUERY_KEY);
  if (value === null) return false;
  const normalised = value.trim().toLowerCase();
  return normalised === "" || normalised === "1" || normalised === "true" || normalised === "collision";
}

/**
 * Resolves the collision-debug opt-in for this page load.
 *
 * Returns false in production regardless of query string or global flags, so a
 * shared link such as `?storyDebug=1` can never show the grid to a player.
 */
export function collisionDebugEnabled(
  win: (Window & Partial<DebugWindow>) | undefined = typeof window === "undefined" ? undefined : window,
  isDev: boolean = isStoryDebugBuild(),
): boolean {
  if (!isDev) return false;
  if (!win) return false;
  if (win.__ECOQUEST_STORY_DEBUG__ === true) return true;
  try {
    return queryOptIn(win.location?.search);
  } catch {
    return false;
  }
}

/** Human-readable activation instructions (kept in sync with the policy above). */
export const STORY_DEBUG_INSTRUCTIONS =
  "Collision debug is developer-only: run a dev build with ?storyDebug=1 (or set window.__ECOQUEST_STORY_DEBUG__ = true) and press F2 to toggle. Disabled in production and never persisted.";
