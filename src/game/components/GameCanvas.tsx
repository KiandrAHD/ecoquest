import { useEffect, useRef, useState } from "react";
import type Phaser from "phaser";
import { createGame } from "@/game/config/gameConfig";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS } from "@/game/bridge/events";
import { useAppStore } from "@/stores/appStore";
import type { GameKind } from "@/game/config/sceneKeys";

interface GameCanvasProps {
  className?: string;
  /** Which Phaser scene set to render. Defaults to the mission world. */
  kind?: GameKind;
}

/**
 * Owns the Phaser lifecycle.
 *
 * Exactly one Phaser.Game is created per mounted instance and destroyed on
 * unmount. The instance lives in a ref, so React re-renders never create a
 * second game. Listeners are subscribed before the runtime starts and every
 * subscription is released on cleanup.
 */
export function GameCanvas({ className, kind = "mission" }: GameCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const setGameStatus = useAppStore((state) => state.setGameStatus);
  const openPanel = useAppStore((state) => state.openPanel);
  const recordGameEvent = useAppStore((state) => state.recordGameEvent);
  const recordVisit = useAppStore((state) => state.recordVisit);
  const selectDistrict = useAppStore((state) => state.selectDistrict);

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
    const offInteracted = gameBridge.on(GAME_EVENTS.PLAYER_INTERACTED, (payload) => {
      recordVisit(payload.objectId);
      recordGameEvent(
        `PLAYER_INTERACTED — ${payload.label} (${payload.progress.visited}/${payload.progress.total})`,
      );
    });
    const offLearning = gameBridge.on(GAME_EVENTS.REQUEST_OPEN_LEARNING_PANEL, (payload) => {
      recordGameEvent(`REQUEST_OPEN_LEARNING_PANEL — ${payload.label}`);
      openPanel("learning");
    });
    const offDistrict = gameBridge.on(GAME_EVENTS.DISTRICT_SELECTED, (payload) => {
      selectDistrict(payload.districtId);
      recordGameEvent(`DISTRICT_SELECTED — ${payload.districtId}`);
    });
    const offDialogue = gameBridge.on(GAME_EVENTS.REQUEST_OPEN_DIALOGUE, (payload) => {
      recordGameEvent(`REQUEST_OPEN_DIALOGUE — ${payload.label}`);
      openPanel("dialogue");
    });

    try {
      gameRef.current = createGame(container, { kind });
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
      offInteracted();
      offLearning();
      offDistrict();
      offDialogue();
      const game = gameRef.current;
      if (game) {
        game.destroy(true);
        gameRef.current = null;
        if (window.__ECOQUEST_GAME__ === game) window.__ECOQUEST_GAME__ = undefined;
      }
    };
  }, [kind, openPanel, recordGameEvent, recordVisit, selectDistrict, setGameStatus]);

  return (
    <div className={className}>
      <div
        ref={containerRef}
        data-testid="phaser-container"
        className="h-full w-full overflow-hidden rounded-card border border-border bg-mint [&>canvas]:block [&>canvas]:h-full [&>canvas]:w-full"
      />
      {failure ? (
        <p role="alert" className="mt-2 text-sm text-market">
          Terjadi kesalahan saat memuat dunia game: {failure}
        </p>
      ) : null}
    </div>
  );
}
