import { useCallback, useEffect, useRef, useState } from "react";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS } from "@/game/bridge/events";

export type Direction = "up" | "down" | "left" | "right";

type PointerState = Record<Direction, boolean>;
type ControlMode = "joystick" | "dpad";

/** Synthetic pointer id for keyboard-driven D-pad presses (real pointers never collide). */
const KEYBOARD_POINTER_ID = -1;

const DIR_ARROWS: Record<Direction, string> = {
  up: "▲",
  down: "▼",
  left: "◀",
  right: "▶",
};

const JOYSTICK_RADIUS = 38;
const JOYSTICK_DEADZONE = 0.15;
const IDLE_INPUT = { up: false, down: false, left: false, right: false, axisX: 0, axisY: 0 } as const;

/**
 * Touch movement controls.
 *
 * The primary control is an analog joystick that feeds the *same* `PLAYER_INPUT`
 * bridge payload as the D-pad (see `PlayerInputPayload.axisX/axisY`), so the world
 * still has exactly one movement system. A compact D-pad remains one tap away
 * (`Mode` toggle) and keeps full keyboard operability for players who prefer
 * discrete directions. Both paths release immediately on pointerup/cancel,
 * window blur, tab hide, unmount, or when paused, so the character never keeps
 * walking after the finger/key is gone.
 */
export function VirtualController({
  visible = true,
  compact = false,
  disabled = false,
  sprint = false,
}: {
  /** Story-only hold sprint control. Emits PLAYER_INPUT with sprint state. */
  sprint?: boolean;

  visible?: boolean;
  /** Smaller hit area and tighter spacing — used in fullscreen bottom-left. */
  compact?: boolean;
  disabled?: boolean;
}) {
  const stateRef = useRef<PointerState>({ up: false, down: false, left: false, right: false });
  const directionPointers = useRef<Map<number, Direction>>(new Map());
  // Keep D-pad default for backward-compatible desktop/keyboard tests; touch users
  // can switch to analog joystick without changing bridge or world movement logic.
  const [mode, setMode] = useState<ControlMode>("dpad");

  const baseRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const joyPointer = useRef<number | null>(null);
  const joyCenter = useRef({ x: 0, y: 0 });
  const axisRef = useRef({ x: 0, y: 0 });
  const heldKeys = useRef<Set<string>>(new Set());
  const sprintHeld = useRef(false);

  const emit = useCallback((): void => {
    const s = stateRef.current;
    gameBridge.emit(GAME_EVENTS.PLAYER_INPUT, { ...s, axisX: 0, axisY: 0, sprint: sprintHeld.current });
  }, []);

  /**
   * Hold-to-sprint: emits the current movement state plus `sprint`, so the
   * world keeps exactly one input payload shape. Declared after the refs it
   * reads and never mutates them.
   */
  const emitSprint = useCallback(
    (held: boolean): void => {
      if (!sprint) return;
      sprintHeld.current = held;
      const s = stateRef.current;
      gameBridge.emit(GAME_EVENTS.PLAYER_INPUT, {
        up: s.up,
        down: s.down,
        left: s.left,
        right: s.right,
        axisX: axisRef.current.x,
        axisY: axisRef.current.y,
        sprint: held,
      });
    },
    [sprint],
  );

  // A sprint hold must never survive a pause, blur or unmount.
  useEffect(() => {
    if (!sprint || !disabled) return;
    if (sprintHeld.current) emitSprint(false);
  }, [disabled, emitSprint, sprint]);

  useEffect(() => {
    if (!sprint) return;
    const release = (): void => {
      if (sprintHeld.current) emitSprint(false);
    };
    window.addEventListener("blur", release);
    document.addEventListener("visibilitychange", release);
    return () => {
      window.removeEventListener("blur", release);
      document.removeEventListener("visibilitychange", release);
      release();
    };
  }, [emitSprint, sprint]);

  const moveKnob = useCallback((x: number, y: number): void => {
    const knob = knobRef.current;
    if (knob) knob.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`;
  }, []);

  /** Emits an analog vector, quantizing it so tiny pointer jitter costs no re-renders. */
  const emitAxis = useCallback((rawX: number, rawY: number): void => {
    const magnitude = Math.hypot(rawX, rawY);
    const scale = magnitude < JOYSTICK_DEADZONE || magnitude === 0 ? 0 : 1;
    const quantized = (value: number): number => Math.round(value * scale * 100) / 100;
    const next = { x: quantized(rawX), y: quantized(rawY) };
    if (next.x === axisRef.current.x && next.y === axisRef.current.y) return;
    axisRef.current = next;
    gameBridge.emit(GAME_EVENTS.PLAYER_INPUT, {
      up: false,
      down: false,
      left: false,
      right: false,
      axisX: next.x,
      axisY: next.y,
      sprint: sprintHeld.current,
    });
  }, []);

  const releaseAll = useCallback((): void => {
    directionPointers.current.clear();
    heldKeys.current.clear();
    joyPointer.current = null;
    sprintHeld.current = false;
    moveKnob(0, 0);
    const s = stateRef.current;
    const hadDirection = s.up || s.down || s.left || s.right;
    const hadAxis = axisRef.current.x !== 0 || axisRef.current.y !== 0;
    stateRef.current = { up: false, down: false, left: false, right: false };
    axisRef.current = { x: 0, y: 0 };
    if (!hadDirection && !hadAxis) return;
    gameBridge.emit(GAME_EVENTS.PLAYER_INPUT, { ...IDLE_INPUT });
  }, [moveKnob]);

  const switchMode = useCallback(
    (next: ControlMode): void => {
      releaseAll();
      setMode(next);
    },
    [releaseAll],
  );

  // Release all on unmount or when the pause overlay shows
  useEffect(() => () => releaseAll(), [releaseAll]);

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
    (direction: Direction, down: boolean, pointerId: number, element?: HTMLElement): void => {
      if (disabled) return;
      if (down) {
        if (directionPointers.current.has(pointerId)) return;
        try {
          element?.setPointerCapture(pointerId);
        } catch {
          /* pointer capture unsupported; fall back to leave/cancel handlers */
        }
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

  // --- joystick -----------------------------------------------------------
  const updateJoystickFromPoint = useCallback(
    (clientX: number, clientY: number): void => {
      const dx = clientX - joyCenter.current.x;
      const dy = clientY - joyCenter.current.y;
      const length = Math.hypot(dx, dy);
      const clamped = length > JOYSTICK_RADIUS ? { x: (dx / length) * JOYSTICK_RADIUS, y: (dy / length) * JOYSTICK_RADIUS } : { x: dx, y: dy };
      moveKnob(clamped.x, clamped.y);
      emitAxis(clamped.x / JOYSTICK_RADIUS, clamped.y / JOYSTICK_RADIUS);
    },
    [emitAxis, moveKnob],
  );

  const endJoystick = useCallback((): void => {
    joyPointer.current = null;
    heldKeys.current.clear();
    moveKnob(0, 0);
    emitAxis(0, 0);
    // emitAxis short-circuits when already idle; force a clean idle if it was
    // the only thing holding movement.
    if (axisRef.current.x !== 0 || axisRef.current.y !== 0) emitAxis(0, 0);
  }, [emitAxis, moveKnob]);

  const axisFromKeys = useCallback((): { x: number; y: number } => {
    const held = heldKeys.current;
    return {
      x: Number(held.has("arrowright") || held.has("d")) - Number(held.has("arrowleft") || held.has("a")),
      y: Number(held.has("arrowdown") || held.has("s")) - Number(held.has("arrowup") || held.has("w")),
    };
  }, []);

  const onJoystickKey = useCallback(
    (event: React.KeyboardEvent, down: boolean): void => {
      if (disabled) return;
      const key = event.key.toLowerCase();
      const handled = ["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"].includes(key);
      if (!handled) return;
      event.preventDefault();
      if (down) heldKeys.current.add(key);
      else heldKeys.current.delete(key);
      const axis = axisFromKeys();
      moveKnob(axis.x * JOYSTICK_RADIUS, axis.y * JOYSTICK_RADIUS);
      emitAxis(axis.x, axis.y);
    },
    [axisFromKeys, disabled, emitAxis, moveKnob],
  );

  if (!visible) return null;

  const btnBase =
    "pointer-events-auto select-none touch-none grid place-items-center rounded-full border border-white/40 bg-ink/60 font-bold text-white backdrop-blur-sm transition-colors active:bg-ink/80";
  const up = compact ? "h-11 w-11 text-base" : "h-12 w-12 text-lg";

  const dirButton = (direction: Direction, positionClass: string) => (
    <button
      type="button"
      aria-label={`Bergerak ke ${direction === "up" ? "atas" : direction === "down" ? "bawah" : direction === "left" ? "kiri" : "kanan"}`}
      aria-pressed={undefined}
      className={`${btnBase} ${up} ${positionClass}`}
      onPointerDown={(e) => pressDir(direction, true, e.pointerId, e.currentTarget)}
      onPointerUp={(e) => pressDir(direction, false, e.pointerId)}
      onPointerLeave={(e) => pressDir(direction, false, e.pointerId)}
      onPointerCancel={(e) => pressDir(direction, false, e.pointerId)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          if (e.repeat) return;
          e.preventDefault();
          pressDir(direction, true, KEYBOARD_POINTER_ID);
        }
      }}
      onKeyUp={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          pressDir(direction, false, KEYBOARD_POINTER_ID);
        }
      }}
      onBlur={() => pressDir(direction, false, KEYBOARD_POINTER_ID)}
    >
      {DIR_ARROWS[direction]}
    </button>
  );

  const baseSize = compact ? "h-24 w-24" : "h-28 w-28";
  const knobSize = compact ? "h-12 w-12" : "h-14 w-14";

  return (
    <div className="pointer-events-auto flex flex-col items-start gap-2" role="group" aria-label="Kontrol virtual">
      <div className={`flex rounded-full border border-white/30 bg-ink/60 p-1 backdrop-blur-sm ${disabled ? "opacity-50" : ""}`} role="group" aria-label="Mode kontrol sentuh">
        {(["joystick", "dpad"] as ControlMode[]).map((value) => (
          <button
            key={value}
            type="button"
            data-testid={`control-mode-${value}`}
            aria-pressed={mode === value}
            onClick={() => switchMode(value)}
            className={`min-h-11 rounded-full px-3 font-body text-xs font-bold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-yellow ${
              mode === value ? "bg-paper text-ink" : "text-white hover:bg-white/10"
            }`}
          >
            {value === "joystick" ? "Joystick" : "D-pad"}
          </button>
        ))}
      </div>

      {mode === "joystick" ? (
        <div
          ref={baseRef}
          data-testid="virtual-joystick"
          tabIndex={disabled ? -1 : 0}
          role="slider"
          aria-label="Joystick analog penggerak"
          aria-describedby="virtual-joystick-hint"
          aria-valuemin={-1}
          aria-valuemax={1}
          aria-valuenow={0}
          aria-valuetext="Netral. Seret atau gunakan tombol panah/WASD."
          aria-disabled={disabled || undefined}
          className={`relative ${baseSize} touch-none select-none rounded-full border-2 border-white/50 bg-ink/55 shadow-lg backdrop-blur-sm focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-yellow ${disabled ? "pointer-events-none opacity-50" : ""}`}
          onPointerDown={(e) => {
            if (disabled) return;
            const rect = baseRef.current?.getBoundingClientRect();
            if (!rect) return;
            joyCenter.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
            joyPointer.current = e.pointerId;
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              /* capture unsupported; pointerup on the base still releases */
            }
            updateJoystickFromPoint(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (joyPointer.current === e.pointerId) updateJoystickFromPoint(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            if (joyPointer.current === e.pointerId) endJoystick();
          }}
          onPointerCancel={(e) => {
            if (joyPointer.current === e.pointerId) endJoystick();
          }}
          onLostPointerCapture={() => endJoystick()}
          onKeyDown={(e) => onJoystickKey(e, true)}
          onKeyUp={(e) => onJoystickKey(e, false)}
          onBlur={() => endJoystick()}
        >
          <span aria-hidden="true" className="pointer-events-none absolute inset-3 rounded-full border border-white/25" />
          <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1.5 -translate-x-1/2 text-[10px] font-bold text-white/70">▲</span>
          <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 text-[10px] font-bold text-white/70">▼</span>
          <span aria-hidden="true" className="pointer-events-none absolute left-1.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-white/70">◀</span>
          <span aria-hidden="true" className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-white/70">▶</span>
          <div
            ref={knobRef}
            aria-hidden="true"
            className={`absolute left-1/2 top-1/2 ${knobSize} rounded-full border-2 border-white/70 bg-paper/85 shadow-md`}
            style={{ transform: "translate(-50%, -50%)" }}
          />
        </div>
      ) : (
        <div className={`grid grid-cols-3 grid-rows-3 gap-1 ${compact ? "p-1" : "p-2"} rounded-2xl border border-white/20 bg-ink/40 backdrop-blur-sm ${disabled ? "opacity-50" : ""}`}>
          <div />
          {dirButton("up", "col-start-2 row-start-1")}
          <div />
          {dirButton("left", "col-start-1 row-start-2")}
          <div className="col-start-2 row-start-2 grid h-11 w-11 place-items-center rounded-full border border-white/20 text-xs text-white/40">⏺</div>
          {dirButton("right", "col-start-3 row-start-2")}
          <div />
          {dirButton("down", "col-start-2 row-start-3")}
          <div />
        </div>
      )}
      {sprint ? (
        <button
          type="button"
          aria-label="Tahan untuk berlari"
          className="min-h-11 rounded-full border border-yellow-200/70 bg-yellow-500/80 px-4 font-body text-sm font-bold text-ink touch-none"
          onPointerDown={(event) => {
            try {
              event.currentTarget.setPointerCapture(event.pointerId);
            } catch {
              /* pointer capture unsupported; pointerup/cancel still release */
            }
            emitSprint(true);
          }}
          onPointerUp={() => emitSprint(false)}
          onPointerCancel={() => emitSprint(false)}
          onLostPointerCapture={() => emitSprint(false)}
          onPointerLeave={() => emitSprint(false)}
          onBlur={() => emitSprint(false)}
        >
          Lari
        </button>
      ) : null}
      <span id="virtual-joystick-hint" className="sr-only">
        Di layar sentuh, seret tuas ke arah yang diinginkan. Dengan keyboard, tahan tombol panah atau WASD.
      </span>
    </div>
  );
}
