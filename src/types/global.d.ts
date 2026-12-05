import type { GameDomainState } from "@/domain/types";

export {};

declare global {
  interface Window {
    /**
     * Dev/preview-only control handle used by the visual QA harness
     * (`scripts/visual-qa.mjs`) to drive React screens in a real browser.
     */
    __ECOQUEST__?: {
      screen: () => string;
      navigate: (screen: import("@/types").ScreenId) => void;
      selectDistrict: (id: string) => void;
      selectMission: (id: import("@/types").MissionId) => void;
      /** Drives the active Phaser scene through the typed input bridge. */
      walk: (direction: "up" | "down" | "left" | "right", duration: number) => Promise<void>;
      /** Walks the player toward a hotspot via the typed bridge (browser QA). */
      focusHotspot: (objectId: string) => Promise<void>;
      /** Interacts with the currently hovered hotspot (browser QA). */
      interact: () => Promise<void>;
      /** Reads the authoritative domain state (browser QA evidence). */
      gameState: () => Promise<GameDomainState>;
      /** Dev-only visual-QA helper: makes authored missions available in one store instance. */
      makeAllMissionsAvailableForVisualQa: () => Promise<void>;
      /** Objective scene inspection for automated visual QA. */
      diagnostics: () => {
        scenes: Array<{
          key: string;
          active: boolean;
          objects: number;
          graphics: number;
          zones: number;
          texts: number;
          zoom: number;
          scrollX: number;
          scrollY: number;
          depthRange: [number, number];
        }>;
      } | null;
    };
    /** Dev/preview-only reference to the single live Phaser.Game instance. */
    __ECOQUEST_GAME__?: import("phaser").Game;
  }
}