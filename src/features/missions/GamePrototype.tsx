import { useEffect } from "react";
import { GameCanvas } from "@/game/components/GameCanvas";
import { GAME_EVENTS } from "@/game/bridge/events";
import { gameBridge } from "@/game/bridge/eventBridge";
import { useAppStore } from "@/stores/appStore";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { MISSIONS } from "@/data/missions";
import { LearningPanel, DialoguePanel } from "@/features/learning/LearningPanel";

export function GamePrototype() {
  const navigate = useAppStore((s) => s.navigate);
  const selectedMissionId = useAppStore((s) => s.selectedMissionId);
  const mission = MISSIONS.find((m) => m.id === selectedMissionId) ?? MISSIONS[0];
  const gameStatus = useAppStore((s) => s.gameStatus);
  const paused = useAppStore((s) => s.isPaused);
  const setPaused = useAppStore((s) => s.setPaused);
  const visited = useAppStore((s) => Object.keys(s.visitedObjects).length);

  useEffect(() => {
    if (gameStatus === "ready") {
      setPaused(false);
    }
  }, [gameStatus, setPaused]);

  const togglePause = (): void => {
    const next = !paused;
    setPaused(next);
    gameBridge.emit(next ? GAME_EVENTS.PAUSE_GAME : GAME_EVENTS.RESUME_GAME, {
      reason: "react-pause-button",
    });
  };

  return (
    <main className="mx-auto max-w-[1500px] px-3 py-4 sm:px-6 sm:py-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div><p className="font-body text-xs font-bold tracking-wide text-leaf">MISI 01 · RIVER DISTRICT</p><h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">{mission.titleIndonesia}</h1></div>
        <div className="flex items-center gap-2"><SecondaryButton variant="outline" onClick={togglePause}>{paused ? "Lanjutkan" : "Jeda"}</SecondaryButton><SecondaryButton variant="ghost" onClick={() => navigate("mission-select")}>Keluar</SecondaryButton></div>
      </div>
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_240px]">
        <section aria-label="Dunia game ECOQUEST" className="min-w-0">
          <div className="relative h-[75vh] min-h-[600px] max-h-[820px] w-full overflow-hidden rounded-card bg-mint shadow-sm max-md:h-[70vh] max-md:min-h-[420px]">
            <GameCanvas className="h-full w-full" showControls allowFullscreen />
            <div className="pointer-events-none absolute left-3 top-3 rounded-control bg-ink/80 px-3 py-2 text-xs text-white shadow-sm"><b>Tujuan</b><span className="ml-2">Temukan petunjuk · {Math.min(visited, 3)}/3</span></div>
            {paused && <div className="absolute inset-0 z-10 grid place-items-center bg-ink/60 p-4"><div className="rounded-card bg-paper p-6 text-center shadow-lg"><h2 className="font-display text-2xl font-bold text-ink">Game dijeda</h2><p className="mt-1 text-sm text-muted">Eksplorasi berhenti sementara.</p><SecondaryButton className="mt-4" onClick={togglePause}>Lanjutkan</SecondaryButton></div></div>}
          </div>
          <p className="mt-2 text-xs text-muted">WASD/panah bergerak · E berinteraksi · klik objek untuk berjalan ke sana.</p>
        </section>
        <aside className="space-y-3">
          <section className="rounded-card border border-border bg-paper p-4"><p className="text-xs font-bold text-leaf">TUJUAN INVESTIGASI</p><h2 className="mt-1 font-display text-lg font-bold text-ink">Temukan petunjuk</h2><p className="mt-1 text-sm text-muted">Dekati karakter, saluran air, atau papan ECO.</p><div className="mt-3 flex items-center justify-between rounded-control bg-mint p-2"><span className="text-sm">Diperiksa</span><b className="font-display text-xl text-forest">{Math.min(visited, 3)}/3</b></div><p className="mt-3 text-xs text-muted" aria-live="polite">{gameStatus === "ready" ? "● Phaser siap" : gameStatus === "error" ? "● Phaser bermasalah" : "● Memuat Phaser…"}</p></section>
          <section className="rounded-card border border-border bg-paper p-4"><p className="text-xs font-bold text-leaf">KONTEKS</p><p className="mt-1 text-sm text-muted">Periksa saluran, sampah, papan ECO, Bu Sari, dan posko warga.</p></section>
          <PrimaryButton className="w-full" disabled title="Keputusan dan gameplay misi belum tersedia pada Phase 1">Lanjut ke Keputusan — belum tersedia</PrimaryButton>
        </aside>
      </div><LearningPanel /><DialoguePanel />
    </main>
  );
}
