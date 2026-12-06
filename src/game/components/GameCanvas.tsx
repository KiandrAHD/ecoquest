import { useEffect, useRef, useState } from "react";
import type Phaser from "phaser";
import { createGame } from "@/game/config/gameConfig";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS } from "@/game/bridge/events";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import type { GameKind } from "@/game/config/sceneKeys";
import type { MissionId } from "@/types";

interface GameCanvasProps {
  className?: string;
  /** Which Phaser scene set to render. Defaults to the mission world. */
  kind?: GameKind;
  /** Mission whose district the shared WorldScene should load. */
  missionId?: MissionId | null;
  /** Story region the Story WorldScene should load (kind "story" only). */
  storyRegionId?: string | null;
  storyEpisodeId?: string | null;
}

/**
 * Owns the Phaser lifecycle.
 *
 * Exactly one Phaser.Game is created per mounted instance and destroyed on
 * unmount. The instance lives in a ref, so React re-renders never create a
 * second game. Listeners are subscribed before the runtime starts and every
 * subscription is released on cleanup.
 *
 * This component owns *only* the runtime. Overlays (HUD, controller, pause) and
 * the Fullscreen API live in the surrounding {@link GameplayStage}, so the whole
 * stage — not just the canvas — becomes the fullscreen element.
 */
export function GameCanvas({ className, kind = "mission", missionId, storyRegionId, storyEpisodeId }: GameCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const setGameStatus = useAppStore((state) => state.setGameStatus);
  const openPanel = useAppStore((state) => state.openPanel);
  const recordGameEvent = useAppStore((state) => state.recordGameEvent);
  const recordVisit = useAppStore((state) => state.recordVisit);
  const storeMissionId = useAppStore((state) => state.selectedMissionId);
  const selectedMissionId = missionId ?? storeMissionId;
  const recordDiscovery = useGameStore((state) => state.recordDiscovery);
  const selectDistrict = useAppStore((state) => state.selectDistrict);
  const setObjectiveTotal = useAppStore((state) => state.setObjectiveTotal);
  const setInteractTarget = useAppStore((state) => state.setInteractTarget);
  const setLearningObjectId = useAppStore((state) => state.setLearningObjectId);
  const setDialogueObjectId = useAppStore((state) => state.setDialogueObjectId);
  const setNavigationTarget = useAppStore((state) => state.setNavigationTarget);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || gameRef.current) {
      return;
    }

    const offReady = gameBridge.on(GAME_EVENTS.GAME_READY, () => {
      setGameStatus("ready");
      recordGameEvent("GAME_READY — runtime siap");
    });
    const offMapReady = gameBridge.on(GAME_EVENTS.MAP_READY, () => {
      setGameStatus("ready");
      recordGameEvent("MAP_READY — peta dunia siap");
    });
    const offError = gameBridge.on(GAME_EVENTS.GAME_ERROR, (payload) => {
      setGameStatus("error", payload.message);
      setFailure(payload.message);
    });
    const offMissionReady = gameBridge.on(GAME_EVENTS.MISSION_SCENE_READY, (payload) => {
      if (typeof payload.objectiveTotal === "number") setObjectiveTotal(payload.objectiveTotal);
    });
    const offInteracted = gameBridge.on(GAME_EVENTS.PLAYER_INTERACTED, (payload) => {
      recordVisit(payload.objectId, {
        label: payload.label,
        type: payload.objectType,
        missionId: payload.missionId,
      });
      recordDiscovery(payload.objectId);
      setObjectiveTotal(payload.progress.total);
      recordGameEvent(
        `PLAYER_INTERACTED — ${payload.label} (${payload.progress.visited}/${payload.progress.total})`,
      );
    });
    const offTarget = gameBridge.on(GAME_EVENTS.INTERACT_TARGET_CHANGED, (payload) => {
      if (!payload.objectId || !payload.objectType) {
        setInteractTarget(null);
        return;
      }
      setInteractTarget({
        objectId: payload.objectId,
        label: payload.label,
        prompt: payload.prompt,
        objectType: payload.objectType,
      });
    });
    const offLearning = gameBridge.on(GAME_EVENTS.REQUEST_OPEN_LEARNING_PANEL, (payload) => {
      recordGameEvent(`REQUEST_OPEN_LEARNING_PANEL — ${payload.label}`);
      setLearningObjectId(payload.objectId);
      openPanel("learning");
    });
    const offDistrict = gameBridge.on(GAME_EVENTS.DISTRICT_SELECTED, (payload) => {
      selectDistrict(payload.districtId);
      recordGameEvent(`DISTRICT_SELECTED — ${payload.districtId}`);
    });
    const offDialogue = gameBridge.on(GAME_EVENTS.REQUEST_OPEN_DIALOGUE, (payload) => {
      recordGameEvent(`REQUEST_OPEN_DIALOGUE — ${payload.label}`);
      setDialogueObjectId(payload.objectId);
      openPanel("dialogue");
    });
    const offNavigation = gameBridge.on(GAME_EVENTS.NAVIGATION_UPDATED, (payload) => {
      setNavigationTarget(payload);
    });

    try {
      gameRef.current = createGame(container, { kind, missionId: selectedMissionId, storyRegionId, storyEpisodeId });
      if (import.meta.env.DEV || import.meta.env.PREVIEW) {
        window.__ECOQUEST_GAME__ = gameRef.current;
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Gagal memulai Phaser";
      queueMicrotask(() => {
        gameBridge.emit(GAME_EVENTS.GAME_ERROR, { message });
      });
    }

    return () => {
      offReady();
      offMapReady();
      offError();
      offMissionReady();
      offInteracted();
      offTarget();
      offLearning();
      offDistrict();
      offDialogue();
      offNavigation();
      setInteractTarget(null);
      setDialogueObjectId(null);
      setNavigationTarget(null);
      const game = gameRef.current;
      if (game) {
        game.destroy(true);
        gameRef.current = null;
        if (window.__ECOQUEST_GAME__ === game) window.__ECOQUEST_GAME__ = undefined;
      }
    };
  }, [
    kind,
    selectedMissionId,
    storyRegionId,
    storyEpisodeId,
    openPanel,
    recordGameEvent,
    recordVisit,
    recordDiscovery,
    selectDistrict,
    setGameStatus,
    setInteractTarget,
    setLearningObjectId,
    setDialogueObjectId,
    setNavigationTarget,
    setObjectiveTotal,
  ]);

  return (
    <div
      ref={containerRef}
      data-testid="phaser-container"
      className={`h-full w-full overflow-hidden [&>canvas]:block [&>canvas]:h-full [&>canvas]:w-full ${className ?? ""}`}
    >
      {failure ? (
        <p role="alert" className="p-3 text-sm text-market">
          Terjadi kesalahan saat memuat dunia game: {failure}
        </p>
      ) : null}
    </div>
  );
}
