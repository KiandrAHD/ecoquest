import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { EcoMascot } from "@/components/ui/EcoMascot";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS } from "@/game/bridge/events";
import { formatDelta } from "@/engine/simulation";
import { INDICATOR_KEYS } from "@/domain/invariants";
import { getMissionDefinition, missingPrerequisites } from "@/data/missionDefinitions";
import { useDialogContainer } from "@/features/game-ui/fullscreenStage";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import type { DecisionDefinition, DecisionResult, IndicatorKey } from "@/domain/types";
import type { MissionId } from "@/types";

const INDICATOR_LABELS: Record<IndicatorKey, string> = {
  waterQuality: "Kualitas Air",
  wasteManagement: "Pengelolaan Sampah",
  environmentalAwareness: "Kesadaran Lingkungan",
  biodiversity: "Keanekaragaman Hayati",
  energyEfficiency: "Efisiensi Energi",
  circularEconomy: "Ekonomi Sirkular",
};

function effectSummary(effects: Partial<Record<IndicatorKey, number>>): string {
  return INDICATOR_KEYS.filter((key) => typeof effects[key] === "number")
    .map((key) => `${INDICATOR_LABELS[key]} ${formatDelta(effects[key] as number)}`)
    .join(" · ");
}

function deltaTone(delta: number): string {
  if (delta > 0) return "text-forest";
  if (delta < 0) return "text-market";
  return "text-muted";
}

/** Fullscreen-safe decision workflow: inspect, preview, confirm, apply, review. */
export function DecisionPanel() {
  const panel = useAppStore((s) => s.activePanel);
  const closePanel = useAppStore((s) => s.closePanel);
  const setPaused = useAppStore((s) => s.setPaused);
  const selectedMissionId = useAppStore((s) => s.selectedMissionId);
  const ecoCoins = useGameStore((s) => s.player.ecoCoins);
  const indicators = useGameStore((s) => s.city.indicators);
  const appliedDecisionIds = useGameStore((s) => s.city.appliedDecisionIds);
  const progression = useGameStore((s) => s.progression);
  const decisionHistory = useGameStore((s) => s.decisionHistory);
  const previewDecision = useGameStore((s) => s.previewDecision);
  const applyDecision = useGameStore((s) => s.applyDecision);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [result, setResult] = useState<DecisionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const wasPausedRef = useRef(false);
  const panelRef = useRef<HTMLElement>(null);
  const container = useDialogContainer();

  const missionId: MissionId = selectedMissionId ?? "save-our-river";
  const mission = getMissionDefinition(missionId) ?? getMissionDefinition("save-our-river");

  const reset = useCallback(() => {
    setSelectedId(null);
    setConfirming(false);
    setResult(null);
    setError(null);
  }, []);

  const close = useCallback(() => {
    reset();
    closePanel();
  }, [closePanel, reset]);

  // Pause Phaser + lock page scroll for the lifetime of the open panel.
  useEffect(() => {
    if (panel !== "decision") return;
    wasPausedRef.current = useAppStore.getState().isPaused;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    gameBridge.emit(GAME_EVENTS.PAUSE_GAME, { reason: "decision-panel-open" });
    setPaused(true);
    const frame = requestAnimationFrame(() => panelRef.current?.focus());
    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
      if (!wasPausedRef.current) {
        gameBridge.emit(GAME_EVENTS.RESUME_GAME, { reason: "decision-panel-close" });
        setPaused(false);
      }
    };
  }, [panel, setPaused]);

  // Escape closes the confirmation first, then the panel. Never applies.
  useEffect(() => {
    if (panel !== "decision") return;
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      if (confirming) { setConfirming(false); return; }
      if (result) { close(); return; }
      if (selectedId) { reset(); return; }
      close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panel, confirming, result, selectedId, reset, close]);

  if (panel !== "decision" || !mission) return null;

  if (result) {
    // eslint-disable-next-line react-hooks/refs
    return renderSurface(container, panelRef, close, "decision-result-title", (
      <DecisionImpact result={result} remainingCoins={ecoCoins} onDone={close} />
    ));
  }

  const selected = mission.decisions.find((decision) => decision.id === selectedId) ?? null;
  const preview = selected ? previewDecision(selected.id) : null;

  // eslint-disable-next-line react-hooks/refs
  return renderSurface(container, panelRef, close, "decision-title", (
    <>
      <Header ecoCoins={ecoCoins} onClose={close} />
      <CityOverview indicators={indicators} />

      {selected ? (
        <DecisionDetails
          decision={selected}
          preview={preview}
          confirming={confirming}
          error={error}
          onBack={() => { setSelectedId(null); setConfirming(false); setError(null); }}
          onConfirm={() => setConfirming(true)}
          onCancelConfirm={() => setConfirming(false)}
          onApply={() => {
            const applied = applyDecision(selected.id);
            if (!applied) { setError("Keputusan tidak dapat diterapkan."); setConfirming(false); return; }
            if (!applied.ok) { setError(applied.reason ?? "Keputusan tidak valid."); setConfirming(false); return; }
            setConfirming(false);
            setError(null);
            setResult(applied);
          }}
        />
      ) : (
        <>
          <DecisionCatalog
            decisions={mission.decisions}
            progression={progression}
            ecoCoins={ecoCoins}
            appliedDecisionIds={appliedDecisionIds}
            onSelect={(id) => { setSelectedId(id); setConfirming(false); setError(null); }}
          />
          <DecisionJournal entries={decisionHistory} />
        </>
      )}
    </>
  ));
}

function renderSurface(
  container: HTMLElement | null,
  panelRef: RefObject<HTMLElement | null>,
  onClose: () => void,
  titleId: string,
  children: ReactNode,
) {
  const surface = (
    <div className="absolute inset-0 z-50 grid place-items-center bg-ink/50 p-3 sm:p-6" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section ref={panelRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titleId} className="max-h-[92dvh] w-full max-w-4xl overflow-y-auto overscroll-contain rounded-card border border-border bg-paper p-5 shadow-2xl sm:p-8">
        {children}
      </section>
    </div>
  );
  // Fullscreen: portal inside the stage so the browser keeps painting it.
  if (container) return createPortal(surface, container);
  return surface;
}

function Header({ ecoCoins, onClose }: { ecoCoins: number; onClose: () => void }) {
  return (
    <div className="flex items-start gap-4">
      <EcoMascot size={64} mood="hint" />
      <div className="min-w-0 flex-1">
        <p className="font-body text-sm font-bold text-leaf">KEPUTUSAN KOTA</p>
        <h2 id="decision-title" className="font-display text-2xl font-bold text-ink sm:text-3xl">Rencanakan masa depan kota</h2>
        <p className="mt-1 font-body text-sm text-muted">{ecoCoins} Eco Coins tersedia</p>
      </div>
      <button type="button" onClick={onClose} aria-label="Tutup panel keputusan" className="grid h-11 w-11 shrink-0 place-items-center rounded-control border border-border text-xl text-muted hover:bg-mint focus-visible:outline-3 focus-visible:outline-forest">×</button>
    </div>
  );
}

function CityOverview({ indicators }: { indicators: Record<IndicatorKey, number> }) {
  return (
    <section aria-label="Ringkasan kota" className="mt-5">
      <div className="grid grid-cols-2 gap-2 rounded-control bg-mint p-3 sm:grid-cols-4">
        {INDICATOR_KEYS.map((key) => (
          <div key={key} className="text-center">
            <p className="font-body text-[0.65rem] font-bold text-muted">{INDICATOR_LABELS[key]}</p>
            <p className="font-display text-lg font-bold text-forest">{indicators[key]}</p>
          </div>
        ))}
      </div>
      <p className="mt-2 font-body text-xs text-muted">Indikator 0–100. Eco Coins tidak pernah negatif.</p>
    </section>
  );
}

function DecisionCatalog({
  decisions,
  progression,
  ecoCoins,
  appliedDecisionIds,
  onSelect,
}: {
  decisions: DecisionDefinition[];
  progression: Parameters<typeof missingPrerequisites>[0];
  ecoCoins: number;
  appliedDecisionIds: string[];
  onSelect: (id: string) => void;
}) {
  return (
    <section aria-labelledby="decision-catalog-title" className="mt-6">
      <h3 id="decision-catalog-title" className="font-display text-lg font-bold text-ink">Katalog keputusan</h3>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
        {decisions.map((decision) => {
          const applied = appliedDecisionIds.includes(decision.id);
          const missing = missingPrerequisites(progression, decision);
          const affordable = ecoCoins >= decision.cost;
          const status = applied ? "Sudah diterapkan" : missing.length > 0 ? "Tujuan belum lengkap" : !affordable ? "Eco Coins tidak cukup" : "Tersedia";
          const disabled = applied || missing.length > 0;
          return (
            <li key={decision.id} className="flex flex-col rounded-control border border-border bg-cream/40 p-4">
              <div className="flex items-start justify-between gap-2">
                <h4 className="font-display text-base font-bold text-ink">{decision.title}</h4>
                <span className="shrink-0 rounded-badge bg-paper px-2 py-0.5 font-body text-xs font-bold text-forest">{decision.cost} Eco Coins</span>
              </div>
              <p className="mt-1 font-body text-xs text-muted">{decision.explanation}</p>
              <p className="mt-2 font-body text-xs font-semibold text-forest">{effectSummary(decision.effects)}</p>
              {decision.requiredObjectives?.length ? (
                <p className="mt-1 font-body text-[0.7rem] text-muted">Syarat: {missing.length > 0 ? missing.join(", ") : "semua tujuan terpenuhi"}</p>
              ) : null}
              <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                <span className="font-body text-[0.7rem] font-bold text-muted">{status}</span>
                <button type="button" disabled={disabled} onClick={() => onSelect(decision.id)} className="rounded-control bg-forest px-3 py-1.5 font-body text-xs font-bold text-paper disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest">
                  {applied ? "Diterapkan" : "Lihat detail"}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function DecisionDetails({
  decision,
  preview,
  confirming,
  error,
  onBack,
  onConfirm,
  onCancelConfirm,
  onApply,
}: {
  decision: DecisionDefinition;
  preview: DecisionResult | null;
  confirming: boolean;
  error: string | null;
  onBack: () => void;
  onConfirm: () => void;
  onCancelConfirm: () => void;
  onApply: () => void;
}) {
  return (
    <section aria-labelledby="decision-detail-title" className="mt-6">
      <button type="button" onClick={onBack} className="font-body text-sm font-bold text-forest hover:underline focus-visible:outline-3 focus-visible:outline-forest">← Kembali ke katalog</button>
      <h3 id="decision-detail-title" className="mt-2 font-display text-xl font-bold text-ink">{decision.title}</h3>
      <p className="mt-1 font-body text-sm text-muted">{decision.explanation}</p>
      {decision.rationale ? <p className="mt-3 rounded-control border border-leaf/20 bg-mint p-3 font-body text-sm text-forest"><b>Alasan edukatif:</b> {decision.rationale}</p> : null}
      {decision.tradeoffs ? <p className="mt-2 rounded-control border border-yellow/40 bg-yellow-soft p-3 font-body text-sm text-ink"><b>Trade-off:</b> {decision.tradeoffs}</p> : null}

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-control border border-border bg-paper p-3">
          <p className="font-body text-xs font-bold text-muted">SEBELUM</p>
          <ul className="mt-1 space-y-0.5">{INDICATOR_KEYS.map((key) => <li key={key} className="flex justify-between font-body text-sm text-ink"><span>{INDICATOR_LABELS[key]}</span><b>{preview?.before[key] ?? 0}</b></li>)}</ul>
        </div>
        <div className="rounded-control border border-leaf/30 bg-mint p-3">
          <p className="font-body text-xs font-bold text-muted">SESUDAH (PRATINJAU)</p>
          <ul className="mt-1 space-y-0.5">{INDICATOR_KEYS.map((key) => {
            const before = preview?.before[key] ?? 0;
            const after = preview?.after[key] ?? before;
            return <li key={key} className="flex justify-between font-body text-sm text-ink"><span>{INDICATOR_LABELS[key]}</span><span><b>{after}</b> <span className={`text-xs font-bold ${deltaTone(after - before)}`}>({formatDelta(after - before)})</span></span></li>;
          })}</ul>
        </div>
      </div>
      <p className="mt-2 font-body text-sm font-semibold text-ink">Biaya: {decision.cost} Eco Coins</p>
      {preview && !preview.ok ? <p role="alert" className="mt-2 font-body text-sm font-bold text-market">{preview.reason ?? "Keputusan tidak valid."}</p> : null}
      {error ? <p role="alert" className="mt-2 font-body text-sm font-bold text-market">{error}</p> : null}

      {confirming ? (
        <div className="mt-4 rounded-control border border-forest/30 bg-mint p-4" role="alertdialog" aria-label="Konfirmasi keputusan">
          <p className="font-body text-sm font-bold text-ink">Terapkan “{decision.title}”?</p>
          <p className="mt-1 font-body text-xs text-muted">Eco Coins akan dikurangi {decision.cost} dan indikator kota berubah permanen.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <PrimaryButton onClick={onApply} disabled={!preview?.ok}>Ya, terapkan</PrimaryButton>
            <SecondaryButton variant="outline" onClick={onCancelConfirm}>Batal</SecondaryButton>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          <PrimaryButton onClick={onConfirm} disabled={!preview?.ok}>Konfirmasi keputusan</PrimaryButton>
          <SecondaryButton variant="outline" onClick={onBack}>Batal</SecondaryButton>
        </div>
      )}
    </section>
  );
}

function DecisionImpact({ result, remainingCoins, onDone }: { result: DecisionResult; remainingCoins: number; onDone: () => void }) {
  const keys = INDICATOR_KEYS;
  const positives = keys.filter((key) => result.after[key] > result.before[key]);
  const negatives = keys.filter((key) => result.after[key] < result.before[key]);
  return (
    <section aria-labelledby="decision-result-title">
      <div className="flex items-start gap-4">
        <EcoMascot size={64} mood="hint" />
        <div>
          <p className="font-body text-sm font-bold text-leaf">KEPUTUSAN DITERAPKAN</p>
          <h2 id="decision-result-title" className="font-display text-2xl font-bold text-ink">Dampak keputusan</h2>
          <p className="mt-1 font-body text-sm text-muted">Biaya {result.cost} Eco Coins · Sisa {remainingCoins} Eco Coins</p>
        </div>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {keys.map((key) => {
          const before = result.before[key];
          const after = result.after[key];
          return (
            <div key={key} className="flex items-center justify-between rounded-control border border-border bg-cream/40 p-2">
              <span className="font-body text-sm text-ink">{INDICATOR_LABELS[key]}</span>
              <span className="font-body text-sm"><span className="text-muted">{before}</span> → <b className={deltaTone(after - before)}>{after} ({formatDelta(after - before)})</b></span>
            </div>
          );
        })}
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <p className="rounded-control bg-mint p-3 font-body text-sm text-forest"><b>Manfaat:</b> {positives.length ? positives.map((key) => INDICATOR_LABELS[key]).join(", ") : "tidak ada kenaikan langsung"}</p>
        <p className="rounded-control bg-yellow-soft p-3 font-body text-sm text-ink"><b>Konsekuensi:</b> {negatives.length ? negatives.map((key) => INDICATOR_LABELS[key]).join(", ") : "tidak ada penurunan"}</p>
      </div>
      <p className="mt-3 rounded-control border border-water/20 bg-water/10 p-3 font-body text-sm text-ink"><b>Pembelajaran:</b> {result.explanation}</p>
      <div className="mt-5 flex justify-end"><PrimaryButton onClick={onDone}>Kembali ke gameplay</PrimaryButton></div>
    </section>
  );
}

function DecisionJournal({ entries }: { entries: { id: string; title: string; appliedAt: string; cost: number }[] }) {
  if (entries.length === 0) return null;
  return (
    <section aria-labelledby="decision-journal-title" className="mt-6 border-t border-border pt-4">
      <h3 id="decision-journal-title" className="font-display text-base font-bold text-ink">Riwayat keputusan</h3>
      <ul className="mt-2 space-y-1">
        {entries.slice(-5).reverse().map((entry) => (
          <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 font-body text-xs text-ink">
            <span>{entry.title}</span>
            <span className="text-muted">{entry.cost} Eco Coins · {new Date(entry.appliedAt).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" })}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}