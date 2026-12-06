import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "@/app/App";
import { useAppStore } from "@/stores/appStore";
import type { MissionId, ScreenId } from "@/types";
import "@/styles/index.css";

/**
 * In dev and preview builds we expose a tiny control handle so automated
 * browser verification can navigate between React screens without a URL
 * router, drive the Phaser scene through the typed input bridge, and read
 * objective scene diagnostics. Production builds keep this handle disabled.
 */
if (import.meta.env.DEV || import.meta.env.PREVIEW) {
  const expose = () => {
    window.__ECOQUEST__ = {
      screen: () => useAppStore.getState().screen,
      navigate: (screen: ScreenId) => useAppStore.getState().navigate(screen),
      selectDistrict: (id: string) => useAppStore.getState().selectDistrict(id),
      selectMission: (id: MissionId) => useAppStore.getState().selectMission(id),
      walk: async (direction: "up" | "down" | "left" | "right", duration: number) => {
        const [{ gameBridge }, { GAME_EVENTS }] = await Promise.all([
          import("@/game/bridge/eventBridge"),
          import("@/game/bridge/events"),
        ]);
        const idle = { up: false, down: false, left: false, right: false };
        gameBridge.emit(GAME_EVENTS.PLAYER_INPUT, { ...idle, [direction]: true });
        await new Promise((resolve) => setTimeout(resolve, duration));
        gameBridge.emit(GAME_EVENTS.PLAYER_INPUT, idle);
      },
      // Browser-QA helpers: drive the real Phaser world through the same typed
      // bridge the UI uses, so a playthrough exercises production code paths.
      focusHotspot: async (objectId: string) => {
        const [{ gameBridge }, { GAME_EVENTS }] = await Promise.all([
          import("@/game/bridge/eventBridge"),
          import("@/game/bridge/events"),
        ]);
        gameBridge.emit(GAME_EVENTS.FOCUS_HOTSPOT, { objectId });
      },
      interact: async () => {
        const [{ gameBridge }, { GAME_EVENTS }] = await Promise.all([
          import("@/game/bridge/eventBridge"),
          import("@/game/bridge/events"),
        ]);
        gameBridge.emit(GAME_EVENTS.REQUEST_INTERACT, { reason: "browser-qa" });
      },
      gameState: async () => {
        const { useGameStore } = await import("@/stores/gameStore");
        const state = useGameStore.getState();
        return {
          player: state.player,
          city: state.city,
          progression: state.progression,
          learning: state.learning,
          miniGames: state.miniGames,
          assessments: state.assessments,
          briefingsSeen: state.briefingsSeen,
          reflections: state.reflections,
          decisionHistory: state.decisionHistory,
          missionCompletions: state.missionCompletions,
          worldState: state.worldState,
          story: state.story,
          storyMode: state.storyMode,
        };
      },
      // Visual QA unlocks every authored mission through the app's own module
      // graph (same instance the UI reads), so district-mission screenshots are
      // real pages instead of a fallback to the world map. Dev-only, inert in
      // production builds.
      makeAllMissionsAvailableForVisualQa: async () => {
        const [{ useGameStore }, { DISTRICTS }, { useAppStore }] = await Promise.all([
          import("@/stores/gameStore"),
          import("@/data/districts"),
          import("@/stores/appStore"),
        ]);
        const progression = useGameStore.getState().progression;
        const missions = { ...progression.missions };
        for (const district of DISTRICTS) {
          if (district.missionId) {
            missions[district.missionId] = { ...missions[district.missionId], status: "available" };
          }
        }
        useGameStore.setState({ progression: { ...progression, missions } });
        useAppStore.getState().resetSession();
      },
      diagnostics: () => {
        const game = window.__ECOQUEST_GAME__;
        if (!game) return null;
        const scenes = game.scene.getScenes(true).map((scene) => {
          const cam = scene.cameras?.main;
          const list = scene.children.list;
          let min = Number.POSITIVE_INFINITY;
          let max = Number.NEGATIVE_INFINITY;
          let graphics = 0;
          let zones = 0;
          let texts = 0;
          for (const child of list) {
            const node = child as unknown as { depth: number; type: string };
            const depth = node.depth;
            if (depth < min) min = depth;
            if (depth > max) max = depth;
            const type = node.type;
            if (type === "Graphics") graphics += 1;
            if (type === "Zone") zones += 1;
            if (type === "Text") texts += 1;
          }
          return {
            key: scene.scene.key,
            active: scene.scene.isActive(),
            objects: list.length,
            graphics,
            zones,
            texts,
            zoom: cam ? Number(cam.zoom.toFixed(3)) : 0,
            scrollX: cam ? Math.round(cam.scrollX) : 0,
            scrollY: cam ? Math.round(cam.scrollY) : 0,
            depthRange: [min === Number.POSITIVE_INFINITY ? 0 : Math.round(min), max === Number.NEGATIVE_INFINITY ? 0 : Math.round(max)] as [number, number],
          };
        });
        return { scenes };
      },
    };
  };
  expose();
  // Re-expose after a possible StrictMode remount.
  setTimeout(expose, 0);
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

export {};