import { useCallback, useEffect, useState } from "react";
import { GameCanvas } from "@/game/components/GameCanvas";
import { GAME_EVENTS } from "@/game/bridge/events";
import { gameBridge } from "@/game/bridge/eventBridge";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import { useSettingsStore } from "@/stores/settingsStore";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { ArrowLeftIcon, JournalIcon } from "@/components/ui/Icons";
import { MISSIONS } from "@/data/missions";
import { getMissionDefinition } from "@/data/missionDefinitions";
import { summarizeInspection } from "@/engine/mission";
import { DISTRICTS } from "@/data/districts";
import { LearningPanel, DialoguePanel } from "@/features/learning/LearningPanel";
import { DecisionPanel } from "@/features/decisions/DecisionPanel";
import { MiniGamePanel } from "@/features/assessment/MiniGamePanel";
import { ExpeditionDashboard } from "@/features/game-ui/ExpeditionDashboard";
import { GameplayStage } from "@/features/game-ui/GameplayStage";
import { toggleStageFullscreen, useFullscreenStage } from "@/features/game-ui/fullscreenStage";
import { InteractButton, InteractionPrompt } from "@/features/game-ui/InteractButton";
import { MissionHud } from "@/features/game-ui/MissionHud";
import { PauseMenu } from "@/features/game-ui/PauseMenu";
import { VirtualController } from "@/features/game-ui/VirtualController";
import { InteractiveTutorial } from "@/features/onboarding/InteractiveTutorial";
import { useOnboardingStore, shouldAutoShowTutorial } from "@/stores/onboardingStore";
import { MissionTransitionOverlay } from "@/features/missions/transitions/MissionTransitionOverlay";
import { MissionBriefing } from "@/features/missions/guidance/MissionBriefing";
import { QuestGuideCard } from "@/features/missions/guidance/QuestGuideCard";
import { EcoToast, type EcoDialogueEvent } from "@/features/missions/guidance/EcoToast";
import { MissionDiagnosticsPanel } from "@/features/missions/guidance/MissionDiagnosticsPanel";
import { getObjectiveCompletionInstruction } from "@/engine/missionFlow";
import type { MissionId } from "@/types";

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
  const missionDefinition = getMissionDefinition(mission.id);
  const district = DISTRICTS.find((item) => item.id === mission.districtId);
  const missionDistrictId = mission.districtId;
  const gameStatus = useAppStore((state) => state.gameStatus);
  const paused = useAppStore((state) => state.isPaused);
  const setPaused = useAppStore((state) => state.setPaused);
  const discoveries = useAppStore((state) => state.discoveries);
  
  const interactTarget = useAppStore((state) => state.interactTarget);
  const resetMissionProgress = useAppStore((state) => state.resetMissionProgress);
  const selectDistrict = useAppStore((state) => state.selectDistrict);

  const openJournal = useAppStore((state) => state.openJournal);
  const openJournalAtReflection = useAppStore((state) => state.openJournalAtReflection);
  const settingsOpen = useAppStore((state) => state.settingsOpen);
  const journalOpen = useAppStore((state) => state.journalOpen);
  const activePanel = useAppStore((state) => state.activePanel);
  const openPanel = useAppStore((state) => state.openPanel);
  const ecoCoins = useGameStore((state) => state.player.ecoCoins);
  const indicators = useGameStore((state) => state.city.indicators);
  const saveStatus = useGameStore((state) => state.saveStatus);
  const lastSavedAt = useGameStore((state) => state.lastSavedAt);
  const objectives = useGameStore((state) => state.progression.missions[mission.id]?.objectives);
  const missionStatus = useGameStore((state) => state.progression.missions[mission.id]?.status);
  const decisionCount = useGameStore((state) => state.progression.missions[mission.id]?.appliedDecisionIds.length ?? 0);
  const miniGamePassed = useGameStore((s) => s.miniGames[mission.id]?.passed ?? false);
  const briefingsSeen = useGameStore((s) => s.briefingsSeen);
  const reflectionCount = useGameStore(
    (s) => s.reflections.filter((entry) => entry.missionId === mission.id).length,
  );
  const markBriefingSeen = useGameStore((s) => s.markBriefingSeen);
  const showTutorialHints = useSettingsStore((state) => state.showTutorialHints);
  const showInteractionPrompts = useSettingsStore((state) => state.showInteractionPrompts);
  const autoTutorial = useSettingsStore((state) => state.autoTutorial);
  const onboardingStatus = useOnboardingStore((state) => state.status);
  const replayingTutorial = useOnboardingStore((state) => state.replaying);
  const hydrateOnboarding = useOnboardingStore((state) => state.hydrate);
  const onboardingHydrated = useOnboardingStore((state) => state.hydrated);
  const keyboardHints = useSettingsStore((state) => state.keyboardHints);
  const touchControls = useSettingsStore((state) => state.touchControls);
  const [controllerVisible, setControllerVisible] = useState(
    () => touchControls !== "never" && (touchControls === "always" || prefersCoarsePointer()),
  );
  const [prevTouchMode, setPrevTouchMode] = useState(touchControls);
  // True while a completion/intro/finale surface is up; keeps the pause menu hidden.
  const [transitionActive, setTransitionActive] = useState(false);

  // Adjust-stating-during-render: the settings choice re-seeds visibility.
  if (touchControls !== prevTouchMode) {
    setPrevTouchMode(touchControls);
    setControllerVisible(touchControls !== "never" && (touchControls === "always" || prefersCoarsePointer()));
  }

  const missionProgress = useGameStore((state) => state.progression.missions[mission.id]);
  const resetMission = useGameStore((state) => state.resetMission);
  const missionDiscoveries = discoveries.filter((entry) => !entry.missionId || entry.missionId === mission.id);
  const inspection = missionProgress ? summarizeInspection(missionProgress) : { inspected: 0, completed: 0, total: missionDefinition?.objectives.length ?? 0 };
  const visited = inspection.inspected;
  const objectiveTotalCount = inspection.total;
  const briefingOpen = Boolean(missionDefinition?.guidance && !briefingsSeen.includes(mission.id));

  // Pesan ECO muncul saat langkah benar-benar selesai, bukan saat panel dibuka.
  const completedObjectives = missionDefinition
    ? missionDefinition.objectives.filter((objective) => objectives?.[objective.id] === "completed").length
    : 0;

  /**
   * Pesan ECO tidak disimpan di state: diturunkan dari progres authoritative.
   * `key` unik membuat EcoToast hanya menampilkan pesan baru (bukan saat muat).
   */
  let ecoToast: { event: EcoDialogueEvent; message: string; key: string } | null = null;
  if (missionDefinition?.guidance && missionProgress && !briefingOpen) {
    if (missionStatus === "completed") {
      ecoToast = {
        event: "mission-complete",
        message: missionDefinition.guidance.completion.instructions,
        key: `mission-complete-${mission.id}`,
      };
    } else if (reflectionCount > 0) {
      ecoToast = {
        event: "reflection-prompt",
        message: missionDefinition.guidance.completion.instructions,
        key: `reflection-${mission.id}-${reflectionCount}`,
      };
    } else if (decisionCount > 0) {
      ecoToast = {
        event: "world-impact",
        message: missionDefinition.guidance.consequence.instructions,
        key: `decision-${mission.id}-${decisionCount}`,
      };
    } else if (completedObjectives > 0) {
      const instruction = getObjectiveCompletionInstruction(missionDefinition, missionProgress);
      if (instruction) {
        ecoToast = { event: "objective-complete", message: instruction, key: `obj-${mission.id}-${completedObjectives}` };
      }
    }
  }

  useEffect(() => {
    hydrateOnboarding();
  }, [hydrateOnboarding]);

  useEffect(() => {
    if (gameStatus === "ready") setPaused(false);
  }, [gameStatus, setPaused]);

  const setPause = useCallback((next: boolean, reason: string) => {
    setPaused(next);
    gameBridge.emit(next ? GAME_EVENTS.PAUSE_GAME : GAME_EVENTS.RESUME_GAME, { reason });
  }, [setPaused]);

  const togglePause = useCallback(() => setPause(!useAppStore.getState().isPaused, "react-pause-button"), [setPause]);
  const resume = useCallback(() => setPause(false, "pause-menu-resume"), [setPause]);
  const restartMission = (): void => {
    resetMissionProgress();
    resetMission(mission.id);
    setPaused(false);
    gameBridge.emit(GAME_EVENTS.RESTART_MISSION, { reason: "pause-menu-restart" });
  };
  const exitMission = (): void => {
    setPaused(false);
    selectDistrict(missionDistrictId);
    navigate("district-detail");
  };

  // Transition surfaces (complete/intro/finale) pause the world so the player
  // reads them without the simulation running behind the overlay.
  const handleTransitionActive = useCallback(
    (active: boolean) => {
      setTransitionActive(active);
      setPaused(active);
      gameBridge.emit(active ? GAME_EVENTS.PAUSE_GAME : GAME_EVENTS.RESUME_GAME, {
        reason: "mission-transition",
      });
    },
    [setPaused],
  );

  const startNextMission = useCallback(
    (nextMissionId: MissionId) => {
      const app = useAppStore.getState();
      app.selectMission(nextMissionId);
      // Journal discoveries from completed missions are history, not transient
      // mission state: keep them so the mission-02 log is not erased by Mission 03.
      useGameStore.getState().startMission(nextMissionId);
      setPaused(false);
    },
    [setPaused],
  );

  const finishFinale = useCallback(() => {
    setPaused(false);
    navigate("world-map");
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
  const tutorialEnabled = onboardingHydrated && mission.id === "save-our-river" && !briefingOpen
    && shouldAutoShowTutorial({ status: onboardingStatus, replaying: replayingTutorial }, autoTutorial);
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
            <GameCanvas className="absolute inset-0 h-full w-full" missionId={mission.id} />
            <EcoToast missionId={mission.id} event={ecoToast?.event ?? null} message={ecoToast?.message ?? null} messageKey={ecoToast?.key ?? null} />
            {missionDefinition && briefingOpen ? (
              <MissionBriefing
                mission={missionDefinition}
                onStart={() => markBriefingSeen(mission.id)}
                onHowToPlay={() => navigate("how-to-play")}
                onSkip={() => markBriefingSeen(mission.id)}
              />
            ) : null}
            {tutorialEnabled ? <InteractiveTutorial enabled /> : null}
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
              onOpenDecision={() => openPanel("decision")}
              onOpenMiniGame={() => openPanel("minigame")}
              miniGameOpen={activePanel === "minigame"}
              miniGamePassed={miniGamePassed}
              guide={
                <QuestGuideCard
                  missionId={mission.id}
                  onOpenDecision={() => openPanel("decision")}
                  onOpenMiniGame={() => openPanel("minigame")}
                  onOpenJournal={openJournalAtReflection}
                />
              }
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))]">
              {touchVisible ? <VirtualController visible compact={isFullscreen} disabled={paused} /> : null}
              <div className="ml-auto flex items-end">
                <InteractButton target={interactTarget} paused={paused} compact={isFullscreen} />
              </div>
            </div>
            <div className="pointer-events-none absolute inset-x-0 bottom-[max(5.25rem,calc(env(safe-area-inset-bottom)+5.25rem))] z-20 flex justify-center px-[6.5rem] sm:bottom-[max(0.75rem,env(safe-area-inset-bottom))]">
              <InteractionPrompt target={interactTarget} paused={paused} />
            </div>
            {import.meta.env.DEV ? (
              <MissionDiagnosticsPanel missionId={mission.id} transitionActive={transitionActive} />
            ) : null}
            <PauseMenu open={paused && !transitionActive && !settingsOpen && !journalOpen && !activePanel} visited={visited} total={objectiveTotalCount} onResume={resume} onRestart={restartMission} onExit={exitMission} />
            <LearningPanel />
            <DialoguePanel />
            <DecisionPanel />
            <MiniGamePanel />
            <MissionTransitionOverlay
              missionId={mission.id}
              onStartMission={startNextMission}
              onFinishFinale={finishFinale}
              onActiveChange={handleTransitionActive}
            />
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
              Tip: periksa petunjuk, papan pengetahuan, dan NPC sesuai urutan tujuan. Penemuan
              tersimpan otomatis di perangkat ini.
            </p>
          ) : null}
        </section>

        <aside className="space-y-3 xl:sticky xl:top-20 xl:self-start">
          <section className="rounded-card border border-border bg-paper p-4 shadow-sm" aria-label="Ekonomi dan indikator kota">
            <div className="flex items-center justify-between gap-2"><p className="font-body text-xs font-bold text-leaf">KOTA & EKONOMI</p><span className="rounded-badge bg-cream px-2 py-0.5 font-body text-xs font-bold text-forest" aria-live="polite">{ecoCoins} Eco Coins</span></div>
            <ul className="mt-3 grid grid-cols-2 gap-2">
              <li className="rounded-control bg-mint p-2"><p className="font-body text-[0.65rem] font-bold text-muted">Kualitas Air</p><b className="font-display text-lg text-forest">{indicators.waterQuality}</b></li>
              <li className="rounded-control bg-mint p-2"><p className="font-body text-[0.65rem] font-bold text-muted">Pengelolaan Sampah</p><b className="font-display text-lg text-forest">{indicators.wasteManagement}</b></li>
              <li className="rounded-control bg-mint p-2"><p className="font-body text-[0.65rem] font-bold text-muted">Kesadaran</p><b className="font-display text-lg text-forest">{indicators.environmentalAwareness}</b></li>
              <li className="rounded-control bg-mint p-2"><p className="font-body text-[0.65rem] font-bold text-muted">Biodiversitas</p><b className="font-display text-lg text-forest">{indicators.biodiversity}</b></li>
              <li className="rounded-control bg-mint p-2"><p className="font-body text-[0.65rem] font-bold text-muted">Efisiensi Energi</p><b className="font-display text-lg text-forest">{indicators.energyEfficiency}</b></li>
              <li className="rounded-control bg-mint p-2"><p className="font-body text-[0.65rem] font-bold text-muted">Ekonomi Sirkular</p><b className="font-display text-lg text-forest">{indicators.circularEconomy}</b></li>
            </ul>
            <p className="mt-2 font-body text-[0.7rem] text-muted">
              {saveStatus === "saved" && lastSavedAt ? `Tersimpan ${new Date(lastSavedAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}` : saveStatus === "unavailable" ? "Penyimpanan lokal tidak tersedia." : "Progres tersimpan otomatis."}
            </p>
          </section>

          <section className="rounded-card border border-border bg-paper p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2"><p className="font-body text-xs font-bold text-leaf">TUJUAN INVESTIGASI</p><span className="rounded-badge bg-mint px-2 py-0.5 font-body text-[0.65rem] font-bold text-forest">{missionStatus ?? "available"}</span></div>
            <h2 className="mt-1 font-display text-lg font-bold text-ink">Temukan petunjuk</h2>
            <div className="mt-3 flex items-center justify-between rounded-control bg-mint p-2"><span className="font-body text-sm">Diperiksa</span><b className="font-display text-xl text-forest">{visited}/{objectiveTotalCount}</b></div>
            {missionDefinition ? (
              <ul className="mt-2 space-y-1">
                {missionDefinition.objectives.map((objective) => {
                  const status = objectives?.[objective.id] ?? "not-started";
                  const done = status === "completed";
                  return (
                    <li key={objective.id} className="flex items-center justify-between gap-2 font-body text-xs text-ink">
                      <span className="min-w-0 truncate">{done ? "✓" : "○"} {objective.title}</span>
                      <span className={`shrink-0 rounded-badge px-1.5 py-0.5 font-bold ${done ? "bg-mint text-forest" : "bg-cream text-muted"}`}>{status}</span>
                    </li>
                  );
                })}
              </ul>
            ) : null}
            <p className="mt-2 font-body text-xs text-muted" aria-live="polite">{showInteractionPrompts && interactTarget ? `${interactTarget.prompt} · tekan E` : "Jelajahi area untuk menemukan objek investigasi."}</p>
          </section>

          <section className="rounded-card border border-border bg-paper p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2"><p className="font-body text-xs font-bold text-leaf">CATATAN LAPANGAN</p><button type="button" onClick={openJournal} className="rounded-control px-2 py-1 font-body text-xs font-bold text-forest hover:bg-mint focus-visible:outline-3 focus-visible:outline-forest">Jurnal</button></div>
            {missionDiscoveries.length > 0 ? <ul className="mt-2 space-y-1.5">{missionDiscoveries.slice(0, 3).map((entry) => <li key={entry.id} className="flex items-start gap-2 font-body text-sm text-ink"><span aria-hidden="true" className="text-leaf">✓</span><span className="truncate">{entry.label}</span></li>)}</ul> : <p className="mt-2 font-body text-sm text-muted">Belum ada penemuan.</p>}
          </section>

          <section className="rounded-card border border-border bg-cream/60 p-4">
            <p className="font-body text-xs font-bold text-leaf">TAHAP KEPUTUSAN</p>
            <p className="mt-1 font-body text-sm text-muted">{decisionCount} keputusan diterapkan. Pilih rencana kota untuk mengubah indikator secara permanen.</p>
            <PrimaryButton className="mt-3 w-full" onClick={() => openPanel("decision")}>Buka Keputusan <span aria-hidden="true">→</span></PrimaryButton>
          </section>
        </aside>
      </div>
    </main>
  );
}
