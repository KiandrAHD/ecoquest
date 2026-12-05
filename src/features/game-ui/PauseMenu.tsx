import { useEffect, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { useAppStore } from "@/stores/appStore";
import { useSettingsStore } from "@/stores/settingsStore";
import { useDialogFocusTrap } from "@/features/game-ui/useDialogFocusTrap";

interface PauseMenuProps {
  open: boolean;
  visited: number;
  total: number;
  onResume: () => void;
  onRestart: () => void;
  onExit: () => void;
}

type PendingAction = "restart" | "exit" | null;

/**
 * Pause overlay with real actions only.
 *
 * Resume and Settings always work. Restart and Exit are implemented by the
 * mission screen (scene restart + archived progress reset, and navigation back
 * to the district detail page) and are guarded by a confirmation when the player
 * enabled "confirm before leaving an active mission".
 */
export function PauseMenu({ open, visited, total, onResume, onRestart, onExit }: PauseMenuProps) {
  const confirmBeforeExit = useSettingsStore((state) => state.confirmBeforeExit);
  const keyboardHints = useSettingsStore((state) => state.keyboardHints);
  const openSettings = useAppStore((state) => state.openSettings);
  const openJournal = useAppStore((state) => state.openJournal);
  const [showControls, setShowControls] = useState(false);
  const [pending, setPending] = useState<PendingAction>(null);
  const [wasOpen, setWasOpen] = useState(open);
  const resumeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  useDialogFocusTrap(open, panelRef, { initialFocusSelector: "button" });

  // Adjust-stating-during-render: reopening the menu always starts with no
  // pending confirmation, without an effect that would cascade a render.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setPending(null);
  }

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => resumeRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open]);

  if (!open) return null;

  const request = (action: Exclude<PendingAction, null>): void => {
    if (confirmBeforeExit) {
      setPending(action);
      return;
    }
    if (action === "restart") onRestart();
    else onExit();
  };

  return (
    <>
      <div
        ref={panelRef}
        tabIndex={-1}
        className="absolute inset-0 z-30 grid place-items-center overflow-y-auto bg-ink/65 p-3 backdrop-blur-[2px] sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pause-title"
      >
        <div className="w-full max-w-md rounded-card border border-border bg-paper p-5 shadow-2xl sm:p-6">
          <p className="font-body text-xs font-extrabold tracking-[0.14em] text-leaf">PERMAINAN DIJEDA</p>
          <h2 id="pause-title" className="mt-1 font-display text-2xl font-bold text-ink">
            Istirahat sejenak?
          </h2>
          <p className="mt-1 font-body text-sm text-muted">
            Dunia berhenti menerima input. Progres investigasi tetap tersimpan.
          </p>

          <div className="mt-3 flex items-center justify-between rounded-control bg-mint px-3 py-2">
            <span className="font-body text-sm font-semibold text-forest">Objek diperiksa</span>
            <span className="font-display text-xl font-bold text-forest">
              {visited}/{total}
            </span>
          </div>

          <div className="mt-4 grid gap-2">
            <PrimaryButton ref={resumeRef} onClick={onResume}>
              Lanjutkan petualangan
            </PrimaryButton>
            <div className="grid grid-cols-2 gap-2">
              <SecondaryButton variant="outline" onClick={openSettings}>
                Pengaturan
              </SecondaryButton>
              <SecondaryButton variant="outline" onClick={openJournal}>
                Jurnal
              </SecondaryButton>
              <SecondaryButton
                variant="outline"
                aria-expanded={showControls}
                aria-controls="pause-controls"
                onClick={() => setShowControls((value) => !value)}
              >
                {showControls ? "Sembunyikan kontrol" : "Kontrol"}
              </SecondaryButton>
              <SecondaryButton variant="outline" onClick={() => request("restart")}>
                Mulai ulang misi
              </SecondaryButton>
            </div>
            <SecondaryButton onClick={() => request("exit")}>Keluar dari misi</SecondaryButton>
          </div>

          {showControls ? (
            <div id="pause-controls" className="mt-4 rounded-control border border-border bg-cream/60 p-3">
              <div className="grid gap-1.5 font-body text-sm text-ink sm:grid-cols-2">
                <p><kbd>WASD</kbd> / <kbd>↑ ↓ ← →</kbd> bergerak</p>
                <p><kbd>E</kbd> berinteraksi</p>
                <p>Klik hotspot untuk mendekati objek</p>
                <p><kbd>Esc</kbd> jeda / lanjutkan</p>
              </div>
              {!keyboardHints ? (
                <p className="mt-2 font-body text-xs text-muted">
                  Panduan keyboard dimatikan di Aksesibilitas; daftar ini hanya tampil saat diminta.
                </p>
              ) : null}
              <p className="mt-2 font-body text-xs text-muted">
                Pada perangkat sentuh, gunakan D-pad dan tombol Interaksi di dalam dunia.
              </p>
            </div>
          ) : null}
        </div>
      </div>

      <ConfirmDialog
        open={open && pending === "restart"}
        title="Mulai ulang misi?"
        body="Posisi pemain dan seluruh penemuan misi ini akan direset, lalu dunia dimulai dari awal."
        warning="Jurnal misi ini ikut dihapus. Pengaturan aplikasi tidak terpengaruh."
        confirmLabel="Ya, mulai ulang"
        tone="danger"
        onConfirm={() => {
          setPending(null);
          onRestart();
        }}
        onCancel={() => setPending(null)}
      />

      <ConfirmDialog
        open={open && pending === "exit"}
        title="Keluar dari misi?"
        body="Kamu akan kembali ke halaman detail distrik misi ini."
        warning="Penemuan yang sudah tercatat tetap tersimpan di jurnal lokal."
        confirmLabel="Ya, keluar misi"
        onCancel={() => setPending(null)}
        onConfirm={() => {
          setPending(null);
          onExit();
        }}
      />
    </>
  );
}