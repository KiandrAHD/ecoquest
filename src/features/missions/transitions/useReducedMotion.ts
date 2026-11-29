import { useEffect, useState } from "react";
import { useSettingsStore } from "@/stores/settingsStore";

/**
 * Prefers-reduced-motion flag for transition animations. Reads the persisted
 * user setting first and falls back to the OS preference, so countdown motion is
 * suppressed for players who asked for calmer UI.
 */
export function useReducedMotion(): boolean {
  const setting = useSettingsStore((state) => state.reducedMotion);
  const [systemReduced, setSystemReduced] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = (): void => setSystemReduced(query.matches);
    sync();
    query.addEventListener?.("change", sync);
    return () => query.removeEventListener?.("change", sync);
  }, []);

  return setting || systemReduced;
}
