import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import type Phaser from "phaser";
import { createGame } from "@/game/config/gameConfig";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS } from "@/game/bridge/events";
import { useAppStore } from "@/stores/appStore";
import { useSettingsStore } from "@/stores/settingsStore";
import type { GameKind } from "@/game/config/sceneKeys";

interface GameCanvasProps {
  className?: string;
  /** Which Phaser scene set to render. Defaults to the mission world. */
  kind?: GameKind;
  /** Render the on-screen d-pad and interact button for touch devices. */
  showControls?: boolean;
  /** Render a fullscreen toggle (with vendor fallbacks) in the corner. */
  allowFullscreen?: boolean;
}

type Direction = "up" | "down" | "left" | "right";

interface FullscreenDocument extends Document {
  webkitExitFullscreen?: () => Promise<void> | void;
  webkitFullscreenElement?: Element | null;
}

interface FullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

const FULLSCREEN_EVENTS = ["fullscreenchange", "webkitfullscreenchange"] as const;

/**
 * Owns the Phaser lifecycle.
 *
 * Exactly one Phaser.Game is created per mounted instance and destroyed on
 * unmount. The instance lives in a ref, so React re-renders never create a
 * second game. Listeners are subscribed before the runtime starts and every
 * subscription is released on cleanup.
 */
export function GameCanvas({
  className,
  kind = "mission",
  showControls = false,
  allowFullscreen = false,
}: GameCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const touchRef = useRef<Record<Direction, boolean>>({
    up: false,
    down: false,
    left: false,
    right: false,
  });
  const [failure, setFailure] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);

  const setGameStatus = useAppStore((state) => state.setGameStatus);
  const openPanel = useAppStore((state) => state.openPanel);
  const recordGameEvent = useAppStore((state) => state.recordGameEvent);
  const recordVisit = useAppStore((state) => state.recordVisit);
  const selectDistrict = useAppStore((state) => state.selectDistrict);
  const setObjectiveTotal = useAppStore((state) => state.setObjectiveTotal);
  const touchControls = useSettingsStore((state) => state.touchControls);
  const largerControls = useSettingsStore((state) => state.largerControls);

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
      setObjectiveTotal(payload.progress.total);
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
      offMissionReady();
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
  }, [kind, openPanel, recordGameEvent, recordVisit, selectDistrict, setGameStatus, setObjectiveTotal]);

  // --- fullscreen --------------------------------------------------------

  useEffect(() => {
    if (!allowFullscreen) return;
    const doc = document as FullscreenDocument;
    const element = (wrapperRef.current ?? containerRef.current) as FullscreenElement | null;
    const supported =
      Boolean(document.fullscreenEnabled) ||
      typeof element?.webkitRequestFullscreen === "function" ||
      typeof doc.webkitExitFullscreen === "function";
    setCanFullscreen(supported);

    const sync = (): void => {
      const active = document.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
      setIsFullscreen(Boolean(active));
    };
    for (const name of FULLSCREEN_EVENTS) document.addEventListener(name, sync);
    return () => {
      for (const name of FULLSCREEN_EVENTS) document.removeEventListener(name, sync);
    };
  }, [allowFullscreen]);

  const toggleFullscreen = useCallback((): void => {
    const doc = document as FullscreenDocument;
    const element = (wrapperRef.current ?? containerRef.current) as FullscreenElement | null;
    const active = document.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
    if (active) {
      if (typeof document.exitFullscreen === "function") {
        void document.exitFullscreen().catch(() => undefined);
      } else if (typeof doc.webkitExitFullscreen === "function") {
        void doc.webkitExitFullscreen();
      }
      return;
    }
    if (typeof element?.requestFullscreen === "function") {
      void element.requestFullscreen().catch(() => undefined);
    } else if (typeof element?.webkitRequestFullscreen === "function") {
      void element.webkitRequestFullscreen();
    }
  }, []);

  // --- touch controls ----------------------------------------------------

  const emitTouch = useCallback((): void => {
    const state = touchRef.current;
    gameBridge.emit(GAME_EVENTS.PLAYER_INPUT, { ...state });
  }, []);

  const setDirection = useCallback(
    (direction: Direction, active: boolean) => (event: ReactPointerEvent): void => {
      event.preventDefault();
      if (touchRef.current[direction] === active) return;
      touchRef.current[direction] = active;
      emitTouch();
    },
    [emitTouch],
  );

  const releaseAll = useCallback((): void => {
    const state = touchRef.current;
    if (!state.up && !state.down && !state.left && !state.right) return;
    touchRef.current = { up: false, down: false, left: false, right: false };
    emitTouch();
  }, [emitTouch]);

  useEffect(() => () => releaseAll(), [releaseAll]);

  const interact = useCallback((event: ReactPointerEvent): void => {
    event.preventDefault();
    gameBridge.emit(GAME_EVENTS.REQUEST_INTERACT, { reason: "react-touch-control" });
  }, []);

  const padButton =
    `pointer-events-auto grid ${largerControls ? "h-14 w-14" : "h-12 w-12"} select-none touch-none place-items-center rounded-full border border-white/40 bg-ink/60 text-lg font-bold text-white backdrop-blur-sm active:bg-ink/80`;

  return (
    <div ref={wrapperRef} className={`relative ${className ?? ""}`}>
      <div
        ref={containerRef}
        data-testid="phaser-container"
        className="h-full w-full overflow-hidden rounded-card border border-border bg-mint [&>canvas]:block [&>canvas]:h-full [&>canvas]:w-full"
      />
      {allowFullscreen && canFullscreen ? (
        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label={isFullscreen ? "Keluar layar penuh" : "Layar penuh"}
          aria-pressed={isFullscreen}
          className="absolute right-3 top-3 z-20 grid h-9 w-9 place-items-center rounded-control border border-border bg-paper/90 text-ink shadow-sm backdrop-blur-sm transition-colors hover:bg-mint focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {isFullscreen ? (
              <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
            ) : (
              <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
            )}
          </svg>
        </button>
      ) : null}
      {showControls && touchControls !== "never" ? (
        <div className={`pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-4 p-4 ${touchControls === "auto" ? "[@media(pointer:fine)]:hidden" : ""}`}>
          <div className="grid grid-cols-3 grid-rows-3 gap-1">
            <button type="button" aria-label="Gerak ke atas" className={`${padButton} col-start-2 row-start-1`} onPointerDown={setDirection("up", true)} onPointerUp={setDirection("up", false)} onPointerLeave={setDirection("up", false)} onPointerCancel={setDirection("up", false)}>▲</button>
            <button type="button" aria-label="Gerak ke kiri" className={`${padButton} col-start-1 row-start-2`} onPointerDown={setDirection("left", true)} onPointerUp={setDirection("left", false)} onPointerLeave={setDirection("left", false)} onPointerCancel={setDirection("left", false)}>◀</button>
            <button type="button" aria-label="Gerak ke kanan" className={`${padButton} col-start-3 row-start-2`} onPointerDown={setDirection("right", true)} onPointerUp={setDirection("right", false)} onPointerLeave={setDirection("right", false)} onPointerCancel={setDirection("right", false)}>▶</button>
            <button type="button" aria-label="Gerak ke bawah" className={`${padButton} col-start-2 row-start-3`} onPointerDown={setDirection("down", true)} onPointerUp={setDirection("down", false)} onPointerLeave={setDirection("down", false)} onPointerCancel={setDirection("down", false)}>▼</button>
          </div>
          <button type="button" aria-label="Interaksi" className={`${padButton} h-16 w-16 text-sm`} onPointerDown={interact} onPointerUp={releaseAll} onPointerCancel={releaseAll}>E</button>
        </div>
      ) : null}
      {failure ? (
        <p role="alert" className="mt-2 text-sm text-market">
          Terjadi kesalahan saat memuat dunia game: {failure}
        </p>
      ) : null}
    </div>
  );
}
