import { useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useDialogContainer } from "@/features/game-ui/fullscreenStage";
import { useDialogFocusTrap } from "@/features/game-ui/useDialogFocusTrap";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecondaryButton } from "@/components/ui/SecondaryButton";

interface FinaleScreenProps {
  open: boolean;
  /** Returns the player to the world map after the finale. */
  onFinish: () => void;
  /** Opens the post-test that closes the learning loop. */
  onTakePostTest?: () => void;
}

/**
 * Finale (Feature F). Shown after the last mission completes: all three
 * districts restored, no further mission to unlock. Rendered inside the
 * fullscreen stage so the ending never drops out of fullscreen.
 */
export function FinaleScreen({ open, onFinish, onTakePostTest }: FinaleScreenProps): ReactNode {
  const container = useDialogContainer();
  const panelRef = useRef<HTMLDivElement>(null);
  useDialogFocusTrap(open, panelRef);
  if (!open || typeof document === "undefined") return null;

  const surface = (
    <div
      className="absolute inset-0 z-[90] grid place-items-center overflow-y-auto bg-forest-dark/80 p-3 backdrop-blur-[2px] sm:p-6"
      role="presentation"
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Penutup"
        className="w-full max-w-lg rounded-card border border-border bg-paper p-7 text-center shadow-2xl sm:p-9"
      >
        <p className="font-body text-xs font-bold uppercase tracking-wide text-leaf">ECOQUEST tamat</p>
        <h2 className="mt-1 font-display text-3xl font-bold text-ink">Enam distrik telah pulih!</h2>
        <p className="mt-3 font-body text-sm text-muted">
          Sungai jernih, pasar minim sampah, sekolah menumbuhkan kesadaran, kota menghijau, energi
          beralih bersih, dan sampah berubah menjadi sumber daya. Setiap keputusanmu membentuk kota
          yang lebih tangguh.
        </p>
        <p className="mt-3 font-body text-sm text-muted">
          Kamu bisa kembali kapan saja untuk mengulang investigasi misi yang sudah selesai. Bangunan dan
          dampak kota yang permanen tetap dipertahankan.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <SecondaryButton variant="outline" size="md" onClick={onFinish}>
            Kembali ke Peta Dunia
          </SecondaryButton>
          {onTakePostTest ? (
            <PrimaryButton size="md" onClick={onTakePostTest}>
              Kerjakan Post-Test
            </PrimaryButton>
          ) : null}
        </div>
      </div>
    </div>
  );

  return createPortal(surface, container ?? document.body);
}
