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
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-body text-sm font-bold text-leaf">MISI 01 · RIVER DISTRICT</p>
          <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">{mission.titleIndonesia}</h1>
        </div>
        <div className="flex items-center gap-2">
          <SecondaryButton variant="outline" onClick={togglePause}>{paused ? "Lanjutkan" : "Jeda"}</SecondaryButton>
          <SecondaryButton variant="ghost" onClick={() => navigate("mission-select")}>Keluar</SecondaryButton>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
        <section aria-label="Dunia game ECOQUEST" className="min-w-0">
          <div className="aspect-[16/9] min-h-[280px] w-full overflow-hidden rounded-card">
            <GameCanvas className="h-full w-full" />
          </div>
          <p className="mt-2 font-body text-xs text-muted">Jelajahi desa sungai · WASD/panah bergerak · E berinteraksi · klik objek untuk berjalan ke sana.</p>
        </section>

        <aside className="space-y-4">
          <section className="rounded-card border border-border bg-paper p-5">
            <p className="font-body text-sm font-bold text-leaf">TUJUAN INVESTIGASI</p>
            <h2 className="mt-1 font-display text-xl font-bold text-ink">Temukan petunjuk</h2>
            <p className="mt-2 font-body text-sm text-muted">Dekati karakter, saluran air, atau papan ECO. Gunakan E atau klik objek.</p>
            <div className="mt-4 flex items-center justify-between rounded-control bg-mint p-3"><span className="font-body text-sm text-ink">Petunjuk diperiksa</span><b className="font-display text-xl text-forest">{Math.min(visited, 3)}/3</b></div>
            <div className="mt-4 flex gap-2"><span className={`h-3 w-3 rounded-full ${gameStatus === "ready" ? "bg-leaf" : "bg-yellow"}`} aria-hidden="true"/><p className="font-body text-sm text-muted" aria-live="polite">{gameStatus === "ready" ? "Phaser siap" : gameStatus === "error" ? "Phaser bermasalah" : "Memuat Phaser…"}</p></div>
          </section>
          <section className="rounded-card border border-border bg-paper p-5"><p className="font-body text-sm font-bold text-leaf">MATERI</p><p className="mt-2 font-body text-sm text-muted">Periksa saluran, sampah, papan ECO, Bu Sari, dan posko warga. Setiap temuan membuka konteks belajar atau dialog.</p></section>
          <PrimaryButton className="w-full" disabled title="Keputusan dan gameplay misi belum tersedia pada Phase 1">Lanjut ke Keputusan — belum tersedia</PrimaryButton>
        </aside>
      </div>
      <LearningPanel />
      <DialoguePanel />
    </main>
  );
}
