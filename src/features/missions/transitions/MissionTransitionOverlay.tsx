import { useCallback, useEffect, useRef, useState } from "react";
import type { MissionId } from "@/types";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import { MISSIONS } from "@/data/missions";
import { DISTRICTS } from "@/data/districts";
import { getMissionDefinition, MISSION_COMPLETE_REWARD } from "@/data/missionDefinitions";
import { MissionCompleteScreen, type MissionCompleteSummary } from "./MissionCompleteScreen";
import { NextMissionIntro } from "./NextMissionIntro";
import { FinaleScreen } from "./FinaleScreen";
import { CityReportScreen } from "./CityReportScreen";
import { useReducedMotion } from "./useReducedMotion";

interface MissionTransitionOverlayProps {
  /** Mission currently being played. Drives which completion is watched. */
  missionId: MissionId;
  /** Starts the given mission (selects + begins it) after the intro. */
  onStartMission: (missionId: MissionId) => void;
  /** Leaves the gameplay screen after the finale. */
  onFinishFinale: () => void;
  /** Notifies when a transition surface is shown (so the world can pause). */
  onActiveChange?: (active: boolean) => void;
}

type Stage = "hidden" | "complete" | "intro" | "finale" | "city-report";

/**
 * Completion → transition orchestrator (Features C/D/F).
 *
 * Watches the persisted completion ledger for the active mission. When the
 * domain records a completion, it shows the Mission Complete screen exactly
 * once. Continue → Next Mission intro (with countdown) → start the next mission;
 * the final mission shows the finale instead. Every surface renders inside the
 * stage, so the flow never exits fullscreen and never recreates Phaser early.
 */
export function MissionTransitionOverlay({
  missionId,
  onStartMission,
  onFinishFinale,
  onActiveChange,
}: MissionTransitionOverlayProps) {
  const reducedMotion = useReducedMotion();
  const openJournalAtReflection = useAppStore((state) => state.openJournalAtReflection);
  const navigate = useAppStore((state) => state.navigate);
  const record = useGameStore(
    (state) => state.missionCompletions.find((entry) => entry.missionId === missionId) ?? null,
  );
  const missionProgress = useGameStore((state) => state.progression.missions[missionId]);
  const [stage, setStage] = useState<Stage>("hidden");
  const handled = useRef<Set<MissionId>>(new Set());
  const seeded = useRef(false);

  // Seed only *other* completed missions. The mission currently open keeps its
  // completion surface after a reload, so the player still sees the summary and
  // the next-mission intro instead of returning to a completed world silently.
  useEffect(() => {
    if (seeded.current) return;
    seeded.current = true;
    for (const completion of useGameStore.getState().missionCompletions) {
      if (completion.missionId !== missionId) handled.current.add(completion.missionId);
    }
  }, [missionId]);

  // Pause the world while a transition surface is visible.
  useEffect(() => {
    onActiveChange?.(stage !== "hidden");
  }, [stage, onActiveChange]);

  // Show the complete screen once per completion. A replayed mission leaves the
  // "completed" state first, so the surface becomes eligible again when the
  // replay is actually finished — the ledger record alone is not enough.
  useEffect(() => {
    if (missionProgress?.status !== "completed") {
      handled.current.delete(missionId);
      return;
    }
    if (!record) return;
    if (handled.current.has(missionId)) return;
    handled.current.add(missionId);
    setStage("complete");
  }, [record, missionId, missionProgress?.status]);

  const definition = getMissionDefinition(missionId);
  const summaryData = MISSIONS.find((item) => item.id === missionId);
  const nextMissionId = definition?.unlocks ?? null;
  const nextMission = nextMissionId ? MISSIONS.find((item) => item.id === nextMissionId) : undefined;
  const nextDistrict = nextMission ? DISTRICTS.find((item) => item.id === nextMission.districtId) : undefined;

  const objectivesCompleted = missionProgress
    ? Object.values(missionProgress.objectives).filter((status) => status === "completed").length
    : 0;

  const summary: MissionCompleteSummary = {
    missionNumber: summaryData?.number ?? 0,
    missionTitle: summaryData?.titleIndonesia ?? "",
    objectivesCompleted,
    objectivesTotal: definition?.objectives.length ?? 0,
    decisionsApplied: missionProgress?.appliedDecisionIds.length ?? 0,
    reward: MISSION_COMPLETE_REWARD,
  };

  const handleContinue = useCallback(() => {
    // The terminal chapter (no `unlocks`) opens the Final City Report; every
    // other chapter proceeds to the next-mission intro.
    setStage(nextMissionId ? "intro" : "city-report");
  }, [nextMissionId]);

  const handleStart = useCallback(() => {
    setStage("hidden");
    if (nextMissionId) onStartMission(nextMissionId);
  }, [nextMissionId, onStartMission]);

  const handleDefer = useCallback(() => setStage("hidden"), []);

  const handleReportClose = useCallback(() => setStage("finale"), []);

  const handleFinish = useCallback(() => {
    setStage("hidden");
    onFinishFinale();
  }, [onFinishFinale]);

  const handleTakePostTest = useCallback(() => {
    setStage("hidden");
    navigate("post-test");
  }, [navigate]);

  return (
    <>
      <MissionCompleteScreen
        open={stage === "complete"}
        summary={summary}
        nextMissionTitle={nextMission?.titleIndonesia}
        nextDistrictName={nextDistrict?.name}
        onOpenJournal={openJournalAtReflection}
        onContinue={handleContinue}
      />
      <NextMissionIntro
        open={stage === "intro"}
        missionNumber={nextMission?.number ?? 0}
        missionTitle={nextMission?.titleIndonesia ?? ""}
        tagline={nextMission?.tagline ?? ""}
        districtName={nextDistrict?.name ?? nextMission?.districtId ?? ""}
        reducedMotion={reducedMotion}
        onStart={handleStart}
        onDefer={handleDefer}
      />
      <CityReportScreen open={stage === "city-report"} onClose={handleReportClose} onTakePostTest={handleTakePostTest} />
      <FinaleScreen open={stage === "finale"} onFinish={handleFinish} onTakePostTest={handleTakePostTest} />
    </>
  );
}
