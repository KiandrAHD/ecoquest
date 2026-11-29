import { useState } from "react";
import { evaluateMissionCompletion } from "@/engine/mission";
import { getMissionDefinition } from "@/data/missionDefinitions";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import type { MissionId } from "@/types";

interface MissionDiagnosticsPanelProps {
  missionId: MissionId;
  transitionActive: boolean;
}

/**
 * Development-only requirement inspector.
 *
 * Mission completion must never be guessed from the UI. This panel reads the
 * same authoritative store and the same evaluator the completion settlement
 * uses, so a blocked mission shows exactly which requirement is missing.
 */
export function MissionDiagnosticsPanel({ missionId, transitionActive }: MissionDiagnosticsPanelProps) {
  const [open, setOpen] = useState(false);
  const definition = getMissionDefinition(missionId);
  const progression = useGameStore((state) => state.progression);
  const learning = useGameStore((state) => state.learning);
  const miniGames = useGameStore((state) => state.miniGames);
  const reflections = useGameStore((state) => state.reflections);
  const completions = useGameStore((state) => state.missionCompletions);
  const selectedMissionId = useAppStore((state) => state.selectedMissionId);

  if (!definition) return null;
  const progress = progression.missions[missionId];
  const evaluation = progress
    ? evaluateMissionCompletion(progress, definition, learning, reflections, miniGames)
    : null;
  const missionReflections = reflections.filter((entry) => entry.missionId === missionId);

  return (
    <div className="absolute right-3 top-32 z-[80] max-w-[min(19rem,calc(100vw-1.5rem))] font-body text-[0.65rem]">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="pointer-events-auto ml-auto block rounded-control border border-market/60 bg-ink/85 px-2 py-1 font-bold text-paper shadow"
      >
        {open ? "Tutup diagnostik" : "Diagnostik misi"}
      </button>
      {open ? (
        <dl className="pointer-events-auto mt-1 grid max-h-[60dvh] grid-cols-[auto_1fr] gap-x-2 gap-y-0.5 overflow-y-auto rounded-control border border-market/40 bg-paper/97 p-2 text-ink shadow-xl">
          <dt className="font-bold">Mission</dt><dd>{missionId}</dd>
          <dt className="font-bold">Selected</dt><dd>{selectedMissionId ?? "—"}</dd>
          <dt className="font-bold">Status</dt><dd>{progress?.status ?? "missing"}</dd>
          <dt className="font-bold">Objectives</dt><dd>{Object.entries(progress?.objectives ?? {}).map(([id, status]) => `${id}:${status}`).join(" · ")}</dd>
          <dt className="font-bold">Learning</dt><dd>{learning.completedIds.join(", ") || "—"}</dd>
          <dt className="font-bold">Decisions</dt><dd>{progress?.appliedDecisionIds.join(", ") || "—"}</dd>
          <dt className="font-bold">Mini-game</dt><dd>{miniGames[missionId]?.passed ? "passed" : "not passed"}</dd>
          <dt className="font-bold">Reflections</dt><dd>{missionReflections.length}</dd>
          <dt className="font-bold">Ledger</dt><dd>{completions.some((record) => record.missionId === missionId) ? "recorded" : "none"}</dd>
          <dt className="font-bold">Next</dt><dd>{evaluation?.nextMissionId ?? "none"}</dd>
          <dt className="font-bold">Transition</dt><dd>{transitionActive ? "visible" : "hidden"}</dd>
          <dt className="font-bold">Complete</dt><dd>{evaluation?.completed ? "yes" : "no"}</dd>
          <dt className="col-span-2 mt-1 font-bold text-market">Missing</dt>
          <dd className="col-span-2">{evaluation?.missingRequirements.join(" | ") || "none"}</dd>
        </dl>
      ) : null}
    </div>
  );
}