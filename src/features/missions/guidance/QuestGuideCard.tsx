import { useState } from "react";
import { ChevronDownIcon, JournalIcon, QuizIcon, ScaleIcon } from "@/components/ui/Icons";
import { getMissionFlow } from "@/engine/missionFlow";
import { getMissionDefinition } from "@/data/missionDefinitions";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import type { MissionId } from "@/types";

interface QuestGuideCardProps {
  missionId: MissionId;
  onOpenDecision: () => void;
  onOpenMiniGame: () => void;
  onOpenJournal: () => void;
}

/**
 * Panduan tahap aktif. Copy dan kondisi seluruhnya berasal dari missionFlow,
 * bukan dari status UI lokal. Ukuran ringkas agar tidak menutup dunia/D-pad.
 */
export function QuestGuideCard({ missionId, onOpenDecision, onOpenMiniGame, onOpenJournal }: QuestGuideCardProps) {
  // Desktop starts expanded; compact screens start as a one-line objective pill.
  const [expanded, setExpanded] = useState(() =>
    typeof window === "undefined" || typeof window.matchMedia !== "function"
      ? false
      : window.matchMedia("(min-width: 1024px) and (min-height: 860px)").matches,
  );
  const definition = getMissionDefinition(missionId);
  const progression = useGameStore((state) => state.progression);
  const learning = useGameStore((state) => state.learning);
  const miniGames = useGameStore((state) => state.miniGames);
  const briefingsSeen = useGameStore((state) => state.briefingsSeen);
  const reflections = useGameStore((state) => state.reflections);
  const worldState = useGameStore((state) => state.worldState);
  const navigation = useAppStore((state) => state.navigationTarget);

  if (!definition) return null;
  const flow = getMissionFlow(definition, { progression, learning, miniGames, briefingsSeen, reflections, worldState });
  const active = flow.active;
  const distance = active.destinationHotspotId && active.destinationHotspotId === navigation?.hotspotId ? navigation?.distanceTiles ?? null : null;
  const arrived = active.destinationHotspotId === navigation?.hotspotId && navigation?.state === "arrived";

  const action = active.id === "decision"
    ? { label: "Buka Keputusan", icon: <ScaleIcon className="h-4 w-4" />, onClick: onOpenDecision }
    : active.id === "reflection"
      ? { label: "Buka Jurnal", icon: <JournalIcon className="h-4 w-4" />, onClick: onOpenJournal }
      : active.id === "learning"
        ? { label: "Buka Mini-game", icon: <QuizIcon className="h-4 w-4" />, onClick: onOpenMiniGame }
        : null;

  return (
    <aside className="pointer-events-auto flex min-h-0 w-full max-w-[min(22rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-card border border-yellow/70 bg-paper/95 shadow-lg backdrop-blur-sm">
      <button
        type="button"
        onClick={() => setExpanded((value) => !value)}
        aria-expanded={expanded}
        className="flex min-h-11 w-full items-center justify-between gap-2 px-3 py-2 text-left focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest"
      >
        <span className="min-w-0">
          <span className="block font-body text-[0.62rem] font-extrabold uppercase tracking-[0.12em] text-market">ECO · Tahap aktif</span>
          <span className="block truncate font-display text-sm font-bold text-ink">{active.title}</span>
          {!expanded ? (
            <span className="mt-0.5 block truncate font-body text-[0.68rem] text-muted">
              {active.destinationLabel ? `${active.destinationLabel}${distance !== null ? ` · ${distance} tile` : ""}${arrived ? " · tekan E" : ""}` : active.instructions}
            </span>
          ) : null}
        </span>
        <ChevronDownIcon open={expanded} className="h-4 w-4 shrink-0 text-muted" />
      </button>
      {expanded ? (
        <div className="flex min-h-0 flex-1 flex-col border-t border-border">
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-2.5">
            <p className="font-body text-xs leading-relaxed text-ink">{active.instructions}</p>
            <p className="mt-1 font-body text-[0.68rem] font-semibold text-forest">Tahap: {active.title}</p>
            <p className="mt-1.5 font-body text-[0.7rem] leading-relaxed text-muted">{active.description}</p>
            {active.destinationLabel ? (
              <p className="mt-2 rounded-control bg-yellow-soft px-2 py-1.5 font-body text-[0.68rem] font-bold text-market">
                TUJUAN: {active.destinationLabel}
                {distance !== null ? ` · ${distance} tile` : ""}
                {arrived ? " · Kamu sudah dekat — tekan E" : ""}
              </p>
            ) : null}
            {active.progress ? <p className="mt-2 font-body text-[0.7rem] font-bold text-forest">Progres: {active.progress.done}/{active.progress.total}</p> : null}
            {active.missingRequirements.length > 0 ? <p className="mt-1 font-body text-[0.68rem] text-muted">{active.missingRequirements[0]}</p> : null}
          </div>
          {action ? (
            <div className="shrink-0 border-t border-border px-3 py-2">
              <button type="button" onClick={action.onClick} className="flex min-h-10 w-full items-center gap-2 rounded-control bg-forest px-3 py-2 font-body text-xs font-bold text-paper hover:bg-forest/90 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest">
                {action.icon}{action.label}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </aside>
  );
}
