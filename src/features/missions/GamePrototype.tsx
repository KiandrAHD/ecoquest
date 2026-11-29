import { useCallback, useEffect } from "react";
import { GameCanvas } from "@/game/components/GameCanvas";
import { GAME_EVENTS } from "@/game/bridge/events";
import { gameBridge } from "@/game/bridge/eventBridge";
import { useAppStore } from "@/stores/appStore";
import { useSettingsStore } from "@/stores/settingsStore";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { ArrowLeftIcon, JournalIcon } from "@/components/ui/Icons";
import { MISSIONS } from "@/data/missions";
import { DISTRICTS } from "@/data/districts";
import { LearningPanel, DialoguePanel } from "@/features/learning/LearningPanel";
import { MissionHud } from "@/features/game-ui/MissionHud";
import { PauseMenu } from "@/features/game-ui/PauseMenu";

/**
 * Mission 01 — River District gameplay screen.
 *
 * React owns the HUD, pause menu, dialogs and objective state. Phaser owns the
 * world. Progress shown in the HUD comes from the same store the mission scene
 * reports into, so it always reflects real exploration.
 */
export function GamePrototype() {
  const navigate = useAppStore((state) => state.navigate);
  const selectedMissionId = useAppStore((state) => state.selectedMissionId);
  const mission = MISSIONS.find((item) => item.id === selectedMissionId) ?? MISSIONS[0];
  const district = DISTRICTS.find((item) => item.id === mission.districtId);
  const gameStatus = useAppStore((state) => state.gameStatus);
  const paused = useAppStore((state) => state.isPaused);
  const setPaused = useAppStore((state) => state.setPaused);
  const discoveries = useAppStore((state) => state.discoveries);
  const objectiveTotal = useAppStore((state) => state.objectiveTotal);
  const resetMissionProgress = useAppStore((state) => state.resetMissionProgress);
  const openJournal = useAppStore((state) => state.openJournal);
  const settingsOpen = useAppStore((state) => state.settingsOpen);
  const journalOpen = useAppStore((state) => state.journalOpen);

  const showTutorialHints = useSettingsStore((state) => state.showTutorialHints);
  const showInteractionPrompts = useSettingsStore((state) => state.showInteractionPrompts);
  const keyboardHints = useSettingsStore((state) => state.keyboardHints);

  const missionDiscoveries = discoveries.filter(
    (entry) => !entry.missionId || entry.missionId === mission.id,
  );
  const visited = missionDiscoveries.length;

  // The first time the runtime becomes ready, make sure the game is not stuck paused.
  useEffect(() => {
    if (gameStatus === "ready") setPaused(false);
  }, [gameStatus, setPaused]);

  const setPause = useCallback(
    (next: boolean, reason: string) => {
      setPaused(next);
      gameBridge.emit(next ? GAME_EVENTS.PAUSE_GAME : GAME_EVENTS.RESUME_GAME, { reason });
    },
    [setPaused],
  );

  const togglePause = useCallback(() => {
    setPause(!useAppStore.getState().isPaused, "react-pause-button");
  }, [setPause]);

  const resume = useCallback(() => setPause(false, "pause-menu-resume"), [setPause]);

  const restartMission = useCallback(() => {
    resetMissionProgress();
    setPaused(false);
    gameBridge.emit(GAME_EVENTS.RESTART_MISSION, { reason: "pause-menu-restart" });
  }, [resetMissionProgress, setPaused]);

  const exitMission = useCallback(() => {
    setPaused(false);
    navigate("mission-select");
  }, [navigate, setPaused]);

  // Escape toggles pause from anywhere in the mission, except while a modal or
  // panel owns the keyboard (those stop propagation themselves).
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== "Escape") return;
      const state = useAppStore.getState();
      if (state.settingsOpen || state.journalOpen || state.activePanel) return;
      event.preventDefault();
      const next = !state.isPaused;
      state.setPaused(next);
      gameBridge.emit(next ? GAME_EVENTS.PAUSE_GAME : GAME_EVENTS.RESUME_GAME, { reason: "escape" });
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Opening Settings or the Journal mid-mission freezes the world, then restores
  // the previous pause state so the Phaser scene is never left running unseen.
  useEffect(() => {
    if (!settingsOpen && !journalOpen) return;
    const wasPaused = useAppStore.getState().isPaused;
    if (!wasPaused) setPause(true, "modal-open");
    return () => {
      if (!wasPaused) setPause(false, "modal-close");
    };
  }, [settingsOpen, journalOpen, setPause]);

  const statusLabel =
    gameStatus === "ready"
      ? "Dunia siap · progres tersimpan lokal"
      : gameStatus === "error"
        ? "Dunia bermasalah"
        : "Memuat dunia…";

  return (
    <main className="mx-auto max-w-[1500px] px-3 py-3 sm:px-6 sm:py-5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-body text-xs font-bold tracking-wide text-leaf">
            MISI 0{mission.number} · {district?.name ?? "River District"}
          </p>
          <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">{mission.titleIndonesia}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SecondaryButton variant="outline" size="sm" onClick={openJournal}>
            <JournalIcon className="h-4 w-4" /> Jurnal
          </SecondaryButton>
          <SecondaryButton variant="ghost" size="sm" onClick={() => navigate("world-map")}>
            <ArrowLeftIcon className="h-4 w-4" /> Peta dunia
          </SecondaryButton>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
        <section aria-label="Dunia game ECOQUEST" className="min-w-0">
          <div className="relative h-[75vh] min-h-[600px] max-h-[820px] w-full overflow-hidden rounded-card bg-mint shadow-sm max-md:h-[70vh] max-md:min-h-[420px]">
            <GameCanvas className="h-full w-full" showControls allowFullscreen />
            <MissionHud
              missionNumber={mission.number}
              title={mission.titleIndonesia}
              districtLabel={district?.name ?? "River District"}
              missionId={mission.id}
              paused={paused}
              onPause={togglePause}
            />
            <PauseMenu
              open={paused}
              visited={visited}
              total={objectiveTotal}
              onResume={resume}
              onRestart={restartMission}
              onExit={exitMission}
            />
          </div>

          {showTutorialHints ? (
            <p className="mt-2 font-body text-xs text-muted">
              {keyboardHints ? (
                <>
                  <kbd>WASD</kbd>/<kbd>panah</kbd> bergerak · <kbd>E</kbd> berinteraksi · <kbd>Esc</kbd> jeda
                </>
              ) : (
                "Gunakan kontrol yang tersedia untuk menjelajah."
              )}
              {" · "}klik objek untuk berjalan ke sana.
            </p>
          ) : (
            <p className="mt-2 font-body text-xs text-muted">Petunjuk tutorial disembunyikan (Pengaturan → Gameplay).</p>
          )}
        </section>

        <aside className="space-y-3">
          <section className="rounded-card border border-border bg-paper p-4">
            <p className="font-body text-xs font-bold text-leaf">TUJUAN INVESTIGASI</p>
            <h2 className="mt-1 font-display text-lg font-bold text-ink">Temukan petunjuk</h2>
            <p className="mt-1 font-body text-sm text-muted">Dekati karakter, saluran air, atau papan ECO.</p>
            <div className="mt-3 flex items-center justify-between rounded-control bg-mint p-2">
              <span className="font-body text-sm">Diperiksa</span>
              <b className="font-display text-xl text-forest">
                {visited}/{objectiveTotal}
              </b>
            </div>
            {showInteractionPrompts && objectiveTotal > 0 && visited < objectiveTotal ? (
              <p className="mt-2 font-body text-xs text-muted" aria-live="polite">
                Dekati objek bertanda lalu tekan <kbd>E</kbd> atau tombol Interaksi.
              </p>
            ) : null}
            <p className="mt-2 font-body text-xs text-muted" aria-live="polite">
              {statusLabel}
            </p>
          </section>

          <section className="rounded-card border border-border bg-paper p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="font-body text-xs font-bold text-leaf">CATATAN LAPANGAN</p>
              <button
                type="button"
                onClick={openJournal}
                className="rounded-control px-2 py-1 font-body text-xs font-bold text-forest hover:bg-mint focus-visible:outline-3 focus-visible:outline-forest"
              >
                Jurnal
              </button>
            </div>
            {missionDiscoveries.length === 0 ? (
              <p className="mt-2 font-body text-sm text-muted">Belum ada penemuan. Mulai dari Bu Sari atau saluran air.</p>
            ) : (
              <ul className="mt-2 space-y-1.5">
                {missionDiscoveries.slice(0, 5).map((entry) => (
                  <li key={entry.id} className="flex items-start gap-2 font-body text-sm text-ink">
                    <span aria-hidden="true" className="text-leaf">✓</span>
                    <span className="min-w-0 truncate">{entry.label}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 font-body text-xs text-muted">Periksa saluran, sampah, papan ECO, Bu Sari, dan posko warga.</p>
          </section>

          <PrimaryButton className="w-full" disabled title="Alur keputusan dan penilaian misi belum tersedia pada fase ini">
            Lanjut ke Keputusan — belum tersedia
          </PrimaryButton>
        </aside>
      </div>

      <LearningPanel />
      <DialoguePanel />
    </main>
  );
}