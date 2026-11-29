import { useCallback, useEffect, useState } from "react";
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
import { ExpeditionDashboard } from "@/features/game-ui/ExpeditionDashboard";
import { GameplayStage } from "@/features/game-ui/GameplayStage";
import { toggleStageFullscreen, useFullscreenStage } from "@/features/game-ui/fullscreenStage";
import { InteractButton, InteractionPrompt } from "@/features/game-ui/InteractButton";
import { MissionHud } from "@/features/game-ui/MissionHud";
import { PauseMenu } from "@/features/game-ui/PauseMenu";
import { VirtualController } from "@/features/game-ui/VirtualController";

/** Coarse pointer = phone/tablet, where the D-pad should appear by default. */
function prefersCoarsePointer(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  try {
    return window.matchMedia("(pointer: coarse)").matches;
  } catch {
    return false;
  }
}

/** Mission gameplay: one fullscreen-capable stage owns canvas and every overlay. */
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
  const interactTarget = useAppStore((state) => state.interactTarget);
  const resetMissionProgress = useAppStore((state) => state.resetMissionProgress);
  const openJournal = useAppStore((state) => state.openJournal);
  const settingsOpen = useAppStore((state) => state.settingsOpen);
  const journalOpen = useAppStore((state) => state.journalOpen);
  const activePanel = useAppStore((state) => state.activePanel);
  const touchControls = useSettingsStore((state) => state.touchControls);
  const showTutorialHints = useSettingsStore((state) => state.showTutorialHints);
  const showInteractionPrompts = useSettingsStore((state) => state.showInteractionPrompts);
  const keyboardHints = useSettingsStore((state) => state.keyboardHints);
  const [controllerVisible, setControllerVisible] = useState(
    () => touchControls !== "never" && (touchControls === "always" || prefersCoarsePointer()),
  );
  const [prevTouchMode, setPrevTouchMode] = useState(touchControls);

  // Adjust-stating-during-render: the settings choice re-seeds visibility.
  if (touchControls !== prevTouchMode) {
    setPrevTouchMode(touchControls);
    setControllerVisible(touchControls !== "never" && (touchControls === "always" || prefersCoarsePointer()));
  }

  const missionDiscoveries = discoveries.filter((entry) => !entry.missionId || entry.missionId === mission.id);
  const visited = missionDiscoveries.length;

  useEffect(() => {
    if (gameStatus === "ready") setPaused(false);
  }, [gameStatus, setPaused]);

  const setPause = useCallback((next: boolean, reason: string) => {
    setPaused(next);
    gameBridge.emit(next ? GAME_EVENTS.PAUSE_GAME : GAME_EVENTS.RESUME_GAME, { reason });
  }, [setPaused]);

  const togglePause = useCallback(() => setPause(!useAppStore.getState().isPaused, "react-pause-button"), [setPause]);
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

  useEffect(() => {
    if (!settingsOpen && !journalOpen) return;
    const wasPaused = useAppStore.getState().isPaused;
    if (!wasPaused) setPause(true, "modal-open");
    return () => {
      if (!wasPaused) setPause(false, "modal-close");
    };
  }, [settingsOpen, journalOpen, setPause]);

  const statusLabel = gameStatus === "ready" ? "Dunia siap · progres tersimpan lokal" : gameStatus === "error" ? "Dunia bermasalah" : "Memuat dunia…";
  const touchVisible = touchControls !== "never" && controllerVisible;
  const { isFullscreen, canFullscreen } = useFullscreenStage();

  return (
    <main className="mx-auto max-w-[1700px] px-3 py-3 sm:px-6 sm:py-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-body text-xs font-bold tracking-wide text-leaf">MISI 0{mission.number} · {district?.name ?? "River District"}</p>
          <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">{mission.titleIndonesia}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SecondaryButton variant="outline" size="sm" onClick={openJournal}><JournalIcon className="h-4 w-4" /> Jurnal</SecondaryButton>
          <SecondaryButton variant="ghost" size="sm" onClick={() => navigate("world-map")}><ArrowLeftIcon className="h-4 w-4" /> Peta dunia</SecondaryButton>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section aria-label="Dunia game ECOQUEST" className="min-w-0">
          <GameplayStage
            label="Dunia misi ECOQUEST"
            className="h-[min(76vh,900px)] min-h-[520px] w-full overflow-hidden rounded-card border border-border bg-mint shadow-sm max-md:h-[70vh] max-md:min-h-[430px]"
            fullscreenClassName="h-[100dvh] min-h-0 w-screen rounded-none border-0 shadow-none"
          >
            <GameCanvas className="absolute inset-0 h-full w-full" />
            <MissionHud
              missionNumber={mission.number}
              title={mission.titleIndonesia}
              districtLabel={district?.name ?? "River District"}
              missionId={mission.id}
              paused={paused}
              onPause={togglePause}
              isFullscreen={isFullscreen}
              canFullscreen={canFullscreen}
              onToggleFullscreen={toggleStageFullscreen}
              onToggleController={() => setControllerVisible((value) => !value)}
              controllerVisible={controllerVisible}
              onOpenJournal={openJournal}
            />
            <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex items-end justify-between gap-3">
              <VirtualController visible={touchVisible} compact={isFullscreen} disabled={paused} />
              <InteractButton target={interactTarget} paused={paused} compact={isFullscreen} />
            </div>
            <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center px-24">
              <InteractionPrompt target={interactTarget} paused={paused} />
            </div>
            <PauseMenu open={paused && !settingsOpen && !journalOpen && !activePanel} visited={visited} total={objectiveTotal} onResume={resume} onRestart={restartMission} onExit={exitMission} />
            <LearningPanel />
            <DialoguePanel />
          </GameplayStage>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-control border border-border bg-paper px-3 py-2 font-body text-xs text-muted">
            <span>
              {keyboardHints ? (
                <>
                  <kbd>WASD</kbd> / <kbd>↑↓←→</kbd> Bergerak · <kbd>E</kbd> Interaksi · <kbd>ESC</kbd> Jeda
                </>
              ) : (
                "Gunakan kontrol yang tersedia untuk menjelajah."
              )}
            </span>
            <span>Klik objek — berjalan menuju objek</span>
            <span aria-live="polite">{statusLabel}</span>
          </div>

          <div className="mt-3">
            <ExpeditionDashboard
              missionId={mission.id}
              missionTitle={mission.titleIndonesia}
              missionStatus={gameStatus}
              showInteractionPrompts={showInteractionPrompts}
              onOpenJournal={openJournal}
            />
          </div>

          {showTutorialHints ? (
            <p className="mt-2 font-body text-xs text-muted">
              Tip: periksa saluran air, tempat sampah, papan ECO, Bu Sari, dan posko warga secara berurutan untuk
              melengkapi investigasi. Penemuan tersimpan otomatis di perangkat ini.
            </p>
          ) : null}
        </section>

        <aside className="space-y-3 xl:sticky xl:top-20 xl:self-start">
          <section className="rounded-card border border-border bg-paper p-4 shadow-sm">
            <p className="font-body text-xs font-bold text-leaf">TUJUAN INVESTIGASI</p>
            <h2 className="mt-1 font-display text-lg font-bold text-ink">Temukan petunjuk</h2>
            <p className="mt-1 font-body text-sm text-muted">Dekati karakter, saluran air, atau papan ECO.</p>
            <div className="mt-3 flex items-center justify-between rounded-control bg-mint p-2"><span className="font-body text-sm">Diperiksa</span><b className="font-display text-xl text-forest">{visited}/{objectiveTotal}</b></div>
            <p className="mt-2 font-body text-xs text-muted" aria-live="polite">{showInteractionPrompts && interactTarget ? `${interactTarget.prompt} · tekan E` : "Jelajahi area untuk menemukan objek investigasi."}</p>
          </section>
          <section className="rounded-card border border-border bg-paper p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2"><p className="font-body text-xs font-bold text-leaf">CATATAN LAPANGAN</p><button type="button" onClick={openJournal} className="rounded-control px-2 py-1 font-body text-xs font-bold text-forest hover:bg-mint focus-visible:outline-3 focus-visible:outline-forest">Jurnal</button></div>
            {missionDiscoveries.length > 0 ? <ul className="mt-2 space-y-1.5">{missionDiscoveries.slice(0, 3).map((entry) => <li key={entry.id} className="flex items-start gap-2 font-body text-sm text-ink"><span aria-hidden="true" className="text-leaf">✓</span><span className="truncate">{entry.label}</span></li>)}</ul> : <p className="mt-2 font-body text-sm text-muted">Belum ada penemuan.</p>}
          </section>
          <section className="rounded-card border border-border bg-cream/60 p-4"><p className="font-body text-xs font-bold text-leaf">TAHAP KEPUTUSAN</p><p className="mt-1 font-body text-sm text-muted">Alur keputusan dan penilaian belum tersedia pada fase ini.</p><PrimaryButton className="mt-3 w-full opacity-60" disabled>Lanjut ke Keputusan — belum tersedia</PrimaryButton></section>
        </aside>
      </div>
    </main>
  );
}
