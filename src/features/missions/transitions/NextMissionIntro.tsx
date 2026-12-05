import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useDialogContainer } from "@/features/game-ui/fullscreenStage";
import { useDialogFocusTrap } from "@/features/game-ui/useDialogFocusTrap";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecondaryButton } from "@/components/ui/SecondaryButton";

interface NextMissionIntroProps {
  open: boolean;
  missionNumber: number;
  missionTitle: string;
  tagline: string;
  districtName: string;
  /** Seconds before auto-start. Ignored when reduced motion is on. */
  countdownSeconds?: number;
  reducedMotion: boolean;
  onStart: () => void;
  /** "Tunda": close the intro without starting; the player starts it manually. */
  onDefer: () => void;
}

/**
 * Next Mission intro (Feature D).
 *
 * Announces the unlocked mission and counts down to a smooth start. The countdown
 * is skipped under `prefers-reduced-motion` so the player always starts with an
 * explicit button press there. Rendered inside the fullscreen stage, so the
 * transition never drops out of fullscreen.
 */
export function NextMissionIntro({
  open,
  missionNumber,
  missionTitle,
  tagline,
  districtName,
  countdownSeconds = 5,
  reducedMotion,
  onStart,
  onDefer,
}: NextMissionIntroProps): ReactNode {
  const container = useDialogContainer();
  const panelRef = useRef<HTMLDivElement>(null);
  useDialogFocusTrap(open, panelRef);
  const [remaining, setRemaining] = useState(countdownSeconds);

  // Reset on every open so a later intro cannot start at a stale 0.
  useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() => setRemaining(countdownSeconds));
    return () => window.cancelAnimationFrame(frame);
  }, [open, countdownSeconds]);

  useEffect(() => {
    if (!open || reducedMotion) return;
    const startedAt = Date.now();
    let frame = 0;
    const tick = (): void => {
      const left = countdownSeconds - Math.floor((Date.now() - startedAt) / 1000);
      setRemaining(left > 0 ? left : 0);
      if (left > 0) frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [open, reducedMotion, countdownSeconds]);

  useEffect(() => {
    if (!open || reducedMotion) return;
    if (remaining === 0) onStart();
  }, [open, reducedMotion, remaining, onStart]);

  if (!open || typeof document === "undefined") return null;

  const surface = (
    <div
      className="absolute inset-0 z-[90] grid place-items-center overflow-y-auto bg-forest-dark/75 p-3 backdrop-blur-[2px] sm:p-6"
      role="presentation"
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Misi berikutnya"
        className="w-full max-w-md rounded-card border border-border bg-paper p-6 text-center shadow-2xl sm:p-8"
      >
        <p className="font-body text-xs font-bold uppercase tracking-wide text-leaf">Misi baru terbuka</p>
        <h2 className="mt-1 font-display text-3xl font-bold text-ink">
          Misi 0{missionNumber}
        </h2>
        <p className="font-display text-xl font-bold text-forest">{missionTitle}</p>
        <p className="mt-1 font-body text-sm text-muted">{tagline}</p>
        <p className="mt-3 font-body text-sm text-muted">
          Lokasi baru: <span className="font-semibold text-ink">{districtName}</span>
        </p>

        {reducedMotion ? null : (
          <p className="mt-4 font-body text-sm text-muted" aria-live="polite">
            Mulai otomatis dalam <span className="font-bold text-ink">{remaining}</span> detik…
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <SecondaryButton variant="outline" size="md" onClick={onDefer}>
            Tunda
          </SecondaryButton>
          <PrimaryButton size="md" onClick={onStart}>
            Mulai Mission Berikutnya
          </PrimaryButton>
        </div>
      </div>
    </div>
  );

  return createPortal(surface, container ?? document.body);
}
