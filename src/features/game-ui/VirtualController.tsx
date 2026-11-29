import { useCallback, useEffect, useRef } from "react";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS } from "@/game/bridge/events";

export type Direction = "up" | "down" | "left" | "right";

type PointerState = Record<Direction, boolean>;

const DIR_ARROWS: Record<Direction, string> = {
  up: "▲",
  down: "▼",
  left: "◀",
  right: "▶",
};

/**
 * On-screen D-pad and interact button.
 *
 * Lives inside the {@link GameplayStage} so it travels with fullscreen. Pointer
 * events are released immediately on pointerup, pointerleave, pointercancel and
 * when the component unmounts so the character never gets "stuck walking".
 *
 * `visible` toggles between auto-displayed (touch/always) and user-triggered
 * overlay. `compact` removes padding and shrinks buttons for space-constrained
 * fullscreen layouts.
 */
export function VirtualController({
  visible = true,
  compact = false,
  disabled = false,
}: {
  visible?: boolean;
  /** Smaller hit area and tighter spacing — used in fullscreen bottom-left. */
  compact?: boolean;
  disabled?: boolean;
}) {
  const stateRef = useRef<PointerState>({ up: false, down: false, left: false, right: false });
  const directionPointers = useRef<Map<number, Direction>>(new Map());

  const emit = useCallback((): void => {
    const s = stateRef.current;
    gameBridge.emit(GAME_EVENTS.PLAYER_INPUT, { ...s });
  }, []);

  const releaseAll = useCallback((): void => {
    directionPointers.current.clear();
    const s = stateRef.current;
    if (!s.up && !s.down && !s.left && !s.right) return;
    stateRef.current = { up: false, down: false, left: false, right: false };
    emit();
  }, [emit]);

  // Release all on unmount or when the pause overlay shows
  useEffect(() => {
    return () => releaseAll();
  }, [releaseAll]);

  // A pause/modal must never leave the character walking.
  useEffect(() => {
    if (disabled) releaseAll();
  }, [disabled, releaseAll]);

  // Release on window blur (finger lifted off-screen, tab hidden)
  useEffect(() => {
    const onBlur = (): void => releaseAll();
    const onVisibility = (): void => {
      if (document.hidden) releaseAll();
    };
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [releaseAll]);

  const pressDir = useCallback(
    (direction: Direction, down: boolean, pointerId: number): void => {
      if (disabled) return;
      if (down) {
        if (directionPointers.current.has(pointerId)) return;
        directionPointers.current.set(pointerId, direction);
      } else {
        directionPointers.current.delete(pointerId);
      }
      const next: PointerState = { up: false, down: false, left: false, right: false };
      for (const heldDirection of directionPointers.current.values()) next[heldDirection] = true;
      stateRef.current = next;
      emit();
    },
    [disabled, emit],
  );

  if (!visible) return null;

  const btnBase = `pointer-events-auto select-none touch-none grid place-items-center rounded-full border border-white/40 bg-ink/60 font-bold text-white backdrop-blur-sm transition-colors active:bg-ink/80`;
  const up = compact ? "h-9 w-9 text-sm" : "h-12 w-12 text-lg";

  return (
    <div
      className="pointer-events-auto flex items-end gap-3"
      role="group"
      aria-label="Kontrol virtual"
    >
      {/* D-pad */}
      <div
        className={`grid grid-cols-3 grid-rows-3 gap-1 ${compact ? "p-1" : "p-2"} rounded-2xl border border-white/20 bg-ink/40 backdrop-blur-sm`}
      >
        <div />
        <button
          type="button"
          aria-label="Bergerak ke atas"
          className={`${btnBase} ${up} col-start-2 row-start-1`}
          onPointerDown={(e) => pressDir("up", true, e.pointerId)}
          onPointerUp={(e) => pressDir("up", false, e.pointerId)}
          onPointerLeave={(e) => pressDir("up", false, e.pointerId)}
          onPointerCancel={(e) => pressDir("up", false, e.pointerId)}
        >
          {DIR_ARROWS.up}
        </button>
        <div />
        <button
          type="button"
          aria-label="Bergerak ke kiri"
          className={`${btnBase} ${up} col-start-1 row-start-2`}
          onPointerDown={(e) => pressDir("left", true, e.pointerId)}
          onPointerUp={(e) => pressDir("left", false, e.pointerId)}
          onPointerLeave={(e) => pressDir("left", false, e.pointerId)}
          onPointerCancel={(e) => pressDir("left", false, e.pointerId)}
        >
          {DIR_ARROWS.left}
        </button>
        <div className="col-start-2 row-start-2 grid h-8 w-8 place-items-center rounded-full border border-white/20 text-xs text-white/40">
          ⏺
        </div>
        <button
          type="button"
          aria-label="Bergerak ke kanan"
          className={`${btnBase} ${up} col-start-3 row-start-2`}
          onPointerDown={(e) => pressDir("right", true, e.pointerId)}
          onPointerUp={(e) => pressDir("right", false, e.pointerId)}
          onPointerLeave={(e) => pressDir("right", false, e.pointerId)}
          onPointerCancel={(e) => pressDir("right", false, e.pointerId)}
        >
          {DIR_ARROWS.right}
        </button>
        <div />
        <button
          type="button"
          aria-label="Bergerak ke bawah"
          className={`${btnBase} ${up} col-start-2 row-start-3`}
          onPointerDown={(e) => pressDir("down", true, e.pointerId)}
          onPointerUp={(e) => pressDir("down", false, e.pointerId)}
          onPointerLeave={(e) => pressDir("down", false, e.pointerId)}
          onPointerCancel={(e) => pressDir("down", false, e.pointerId)}
        >
          {DIR_ARROWS.down}
        </button>
        <div />
      </div>

      {/* Interact lives at bottom-right (adjacent cluster), see InteractButton. */}
    </div>
  );
}
