import { useEffect, useRef } from "react";
import { EcoMascot } from "@/components/ui/EcoMascot";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS } from "@/game/bridge/events";
import { formatDelta } from "@/engine/simulation";
import { INDICATOR_KEYS } from "@/domain/invariants";
import { getMissionDefinition } from "@/data/missionDefinitions";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import type { IndicatorKey } from "@/domain/types";
import type { MissionId } from "@/types";

const INDICATOR_LABELS: Record<IndicatorKey, string> = {
  environment: "Lingkungan",
  community: "Komunitas",
  economy: "Ekonomi",
  resourceEfficiency: "Efisiensi Sumber Daya",
};

function effectSummary(effects: Partial<Record<IndicatorKey, number>>): string {
  return INDICATOR_KEYS.filter((key) => typeof effects[key] === "number")
    .map((key) => `${INDICATOR_LABELS[key]} ${formatDelta(effects[key] as number)}`)
    .join(" · ");
}

/** Decision stage: spend Eco Coins to change city indicators. */
export function DecisionPanel() {
  const panel = useAppStore((s) => s.activePanel);
  const closePanel = useAppStore((s) => s.closePanel);
  const setPaused = useAppStore((s) => s.setPaused);
  const selectedMissionId = useAppStore((s) => s.selectedMissionId);
  const ecoCoins = useGameStore((s) => s.player.ecoCoins);
  const indicators = useGameStore((s) => s.city.indicators);
  const appliedDecisionIds = useGameStore((s) => s.city.appliedDecisionIds);
  const applyDecision = useGameStore((s) => s.applyDecision);
  const panelRef = useRef<HTMLElement>(null);

  const missionId: MissionId = selectedMissionId ?? "save-our-river";
  const mission = getMissionDefinition(missionId) ?? getMissionDefinition("save-our-river");

  useEffect(() => {
    if (panel !== "decision") return;
    const frame = requestAnimationFrame(() => panelRef.current?.focus());
    gameBridge.emit(GAME_EVENTS.PAUSE_GAME, { reason: "decision-panel-open" });
    setPaused(true);
    return () => {
      cancelAnimationFrame(frame);
      gameBridge.emit(GAME_EVENTS.RESUME_GAME, { reason: "decision-panel-close" });
      setPaused(false);
    };
  }, [panel, setPaused]);

  if (panel !== "decision" || !mission) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/50 p-3 sm:p-6" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closePanel(); }}>
      <section ref={panelRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="decision-title" className="max-h-[90dvh] w-full max-w-3xl overflow-y-auto rounded-card border border-border bg-paper p-5 shadow-2xl sm:p-8">
        <div className="flex items-start gap-4"><EcoMascot size={64} mood="hint" /><div className="min-w-0 flex-1"><p className="font-body text-sm font-bold text-leaf">TAHAP KEPUTUSAN · MISI 0{mission.number}</p><h2 id="decision-title" className="font-display text-2xl font-bold text-ink sm:text-3xl">Pilih rencana kota</h2></div><button type="button" onClick={closePanel} aria-label="Tutup panel keputusan" className="grid h-11 w-11 shrink-0 place-items-center rounded-control border border-border text-xl text-muted hover:bg-mint focus-visible:outline-3 focus-visible:outline-forest">×</button></div>
        <div className="mt-4 grid grid-cols-2 gap-2 rounded-control bg-mint p-3 sm:grid-cols-4">
          {INDICATOR_KEYS.map((key) => <div key={key} className="text-center"><p className="font-body text-[0.65rem] font-bold text-muted">{INDICATOR_LABELS[key]}</p><p className="font-display text-lg font-bold text-forest">{indicators[key]}</p></div>)}
        </div>
        <p className="mt-3 font-body text-sm text-muted">Eco Coins tersedia: <b className="font-display text-base text-forest">{ecoCoins}</b></p>
        <ul className="mt-4 space-y-3">
          {mission.decisions.map((decision) => {
            const applied = appliedDecisionIds.includes(decision.id);
            const affordable = ecoCoins >= decision.cost;
            return (
              <li key={decision.id} className="rounded-control border border-border bg-cream/40 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2"><h3 className="font-display text-lg font-bold text-ink">{decision.title}</h3><span className="rounded-badge bg-paper px-2 py-0.5 font-body text-xs font-bold text-forest">{decision.cost} Eco Coins</span></div>
                <p className="mt-1 font-body text-sm text-muted">{decision.explanation}</p>
                <p className="mt-2 font-body text-sm font-semibold text-forest">{effectSummary(decision.effects)}</p>
                <button
                  type="button"
                  disabled={applied || !affordable}
                  onClick={() => applyDecision(decision.id)}
                  className="mt-3 rounded-control bg-forest px-4 py-2 font-body text-sm font-bold text-paper disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest"
                >
                  {applied ? "Sudah diterapkan" : affordable ? "Terapkan keputusan" : "Eco Coins tidak cukup"}
                </button>
              </li>
            );
          })}
        </ul>
        <div className="mt-6 flex justify-end"><SecondaryButton variant="outline" onClick={closePanel}>Tutup</SecondaryButton></div>
      </section>
    </div>
  );
}