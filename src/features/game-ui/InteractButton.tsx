import { InteractIcon } from "@/components/ui/Icons";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS } from "@/game/bridge/events";
import type { InteractTarget } from "@/stores/appStore";

interface InteractButtonProps {
  target: InteractTarget | null;
  paused?: boolean;
  compact?: boolean;
}

/**
 * Single interact control for mouse, touch and fullscreen.
 *
 * Enabled state is driven by the real nearest-interactable reported by Phaser
 * (`INTERACT_TARGET_CHANGED`), so the button is disabled when nothing is in
 * range instead of firing into the void. It emits one request per pointer-down,
 * not per render.
 */
export function InteractButton({ target, paused = false, compact = false }: InteractButtonProps) {
  const disabled = !target || paused;
  const size = compact ? "h-14 w-14" : "h-16 w-16";
  const action = target?.objectType === "npc" || target?.objectType === "community"
    ? "Bicara"
    : target?.objectType === "knowledge"
      ? "Baca"
      : target?.objectType === "clue"
        ? "Periksa"
        : target?.objectType === "eco"
          ? "Tanya"
          : "Interaksi";

  return (
    <div className="flex flex-col items-center gap-1">
      <button
        type="button"
        disabled={disabled}
        aria-label={target ? `Interaksi: ${target.label}` : "Tidak ada objek untuk diperiksa"}
        title={target ? target.prompt : "Dekati objek untuk berinteraksi"}
        onClick={() => {
          if (disabled) return;
          gameBridge.emit(GAME_EVENTS.REQUEST_INTERACT, { reason: "react-interact-button" });
        }}
        className={`pointer-events-auto grid ${size} select-none touch-none place-items-center rounded-full border-2 shadow-lg backdrop-blur-sm transition enabled:border-yellow/70 enabled:bg-forest/90 enabled:hover:bg-forest-dark enabled:active:scale-95 disabled:cursor-not-allowed disabled:border-white/25 disabled:bg-ink/45`}
      >
        <span className="flex flex-col items-center leading-none text-white">
          <InteractIcon className="h-5 w-5" />
          <span className="mt-0.5 font-display text-xs font-extrabold">{action}</span>
        </span>
      </button>
      <span className="rounded-full bg-ink/55 px-2 py-0.5 font-body text-[0.65rem] font-bold text-white/90 backdrop-blur-sm">
        {disabled ? "Dekati objek" : `${action} · E`}
      </span>
    </div>
  );
}

/**
 * Bottom-centre contextual prompt. Mirrors the Phaser chip in React so the cue
 * stays readable on small/fullscreen layouts, and is announced politely.
 */
export function InteractionPrompt({ target, paused = false }: { target: InteractTarget | null; paused?: boolean }) {
  if (!target || paused) return null;
  return (
    <p
      aria-live="polite"
      className="pointer-events-none max-w-[70vw] truncate rounded-full border border-yellow/60 bg-paper/92 px-4 py-1.5 font-body text-xs font-bold text-ink shadow-md backdrop-blur-sm"
    >
      <kbd className="mr-1.5">E</kbd>
      {target.prompt}
    </p>
  );
}