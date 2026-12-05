import { useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useDialogContainer } from "@/features/game-ui/fullscreenStage";
import { useDialogFocusTrap } from "@/features/game-ui/useDialogFocusTrap";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { useGameStore } from "@/stores/gameStore";
import { INDICATOR_KEYS, INDICATOR_LABELS } from "@/domain/invariants";
import type { CityIndicators } from "@/domain/types";
import { evaluateEnding } from "@/engine/ending";
import { STORY_CHAPTERS, STORY_FLAG_LABELS } from "@/data/story";

const STARTING_INDICATORS: CityIndicators = {
  waterQuality: 42,
  wasteManagement: 38,
  environmentalAwareness: 45,
  biodiversity: 40,
  energyEfficiency: 36,
  circularEconomy: 30,
};

function delta(value: number, base: number): string {
  const diff = value - base;
  if (diff > 0) return `+${diff}`;
  return String(diff);
}

function deltaTone(value: number, base: number): string {
  if (value > base) return "text-leaf";
  if (value < base) return "text-ink";
  return "text-muted";
}

interface CityReportScreenProps {
  open: boolean;
  /** Returns the player to the world map after reading the report. */
  onClose: () => void;
  /** Opens the post-test that closes the learning loop. */
  onTakePostTest?: () => void;
}

/**
 * Final City Report (chapter 06 epilogue).
 *
 * Presentation only: every number is derived from persisted game state, so the
 * report can never disagree with the simulation. The ending is resolved by the
 * pure `evaluateEnding` engine from the six indicators plus the completion
 * count, and the report explains *why* that ending was reached (average,
 * strong dimensions, applied decisions, story flags). Rendered inside the
 * fullscreen stage so it never drops out of fullscreen.
 */
export function CityReportScreen({ open, onClose, onTakePostTest }: CityReportScreenProps): ReactNode {
  const container = useDialogContainer();
  const city = useGameStore((state) => state.city);
  const progression = useGameStore((state) => state.progression);
  const decisionHistory = useGameStore((state) => state.decisionHistory);
  const story = useGameStore((state) => state.story);
  const miniGames = useGameStore((state) => state.miniGames);
  const panelRef = useRef<HTMLDivElement>(null);
  useDialogFocusTrap(open, panelRef);

  if (!open || typeof document === "undefined") return null;

  const evaluation = evaluateEnding(useGameStore.getState());

  const { ending, average, strongCount, completedMissions } = evaluation;
  const passedMiniGames = Object.values(miniGames).filter((progress) => progress && progress.passed).length;
  const flagLabels = story.flags.map((flag) => STORY_FLAG_LABELS[flag] ?? flag);

  const surface = (
    <div
      className="absolute inset-0 z-[90] grid place-items-start overflow-y-auto bg-forest-dark/85 p-3 backdrop-blur-[2px] sm:p-6"
      role="presentation"
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Laporan Akhir Kota"
        className="mx-auto w-full max-w-3xl rounded-card border border-border bg-paper p-6 shadow-2xl sm:p-9"
      >
        <p className="font-body text-xs font-bold uppercase tracking-[0.14em] text-leaf">ECOQUEST · Laporan Akhir Kota</p>
        <h2 className="mt-1 font-display text-3xl font-bold text-ink sm:text-4xl">{ending.title}</h2>
        <p className="mt-3 font-body text-sm leading-relaxed text-muted">{ending.summary}</p>

        <dl className="mt-5 grid grid-cols-2 gap-2 rounded-control bg-mint p-3 sm:grid-cols-4">
          {[
            { label: "Rata-rata kota", value: average.toFixed(1) },
            { label: "Dimensi kuat", value: `${strongCount}/6` },
            { label: "Distrik tuntas", value: `${completedMissions}/6` },
            { label: "Mini-game lulus", value: `${passedMiniGames}/6` },
          ].map((stat) => (
            <div key={stat.label} className="text-center">
              <dt className="font-body text-[0.65rem] font-bold uppercase tracking-wide text-muted">{stat.label}</dt>
              <dd className="font-display text-xl font-bold text-forest">{stat.value}</dd>
            </div>
          ))}
        </dl>

        <section aria-labelledby="report-indicators" className="mt-6">
          <h3 id="report-indicators" className="font-display text-lg font-bold text-ink">
            Enam indikator kota
          </h3>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {INDICATOR_KEYS.map((key) => {
              const value = city.indicators[key];
              return (
                <li key={key} className="rounded-control border border-border bg-cream/40 p-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-body text-xs font-bold text-muted">{INDICATOR_LABELS[key]}</span>
                    <span className="font-body text-xs font-bold">
                      <span className="text-ink">{value}</span>{" "}
                      <span className={deltaTone(value, STARTING_INDICATORS[key])}>
                        ({delta(value, STARTING_INDICATORS[key])})
                      </span>
                    </span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-mint" role="presentation">
                    <div className="h-full rounded-full bg-leaf" style={{ width: `${value}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 font-body text-xs text-muted">
            Angka dalam kurung adalah perubahan sejak awal kampanye. Semua nilai berasal dari keputusanmu, bukan acak.
          </p>
        </section>

        <section aria-labelledby="report-decisions" className="mt-6">
          <h3 id="report-decisions" className="font-display text-lg font-bold text-ink">
            Keputusan yang kamu terapkan ({decisionHistory.length})
          </h3>
          {decisionHistory.length === 0 ? (
            <p className="mt-2 font-body text-sm text-muted">Belum ada keputusan yang diterapkan.</p>
          ) : (
            <ul className="mt-3 grid gap-2">
              {decisionHistory.map((entry) => (
                <li key={entry.id} className="rounded-control border border-border bg-cream/40 p-3">
                  <p className="font-body text-sm font-bold text-ink">{entry.title}</p>
                  <p className="mt-1 font-body text-xs text-muted">{entry.summary}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        {flagLabels.length > 0 ? (
          <section aria-labelledby="report-story" className="mt-6">
            <h3 id="report-story" className="font-display text-lg font-bold text-ink">
              Jejak cerita yang kamu tinggalkan
            </h3>
            <ul className="mt-3 flex flex-wrap gap-2">
              {flagLabels.map((label) => (
                <li
                  key={label}
                  className="rounded-badge border border-leaf/40 bg-mint px-2.5 py-1 font-body text-xs font-bold text-forest"
                >
                  {label}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section aria-labelledby="report-chapters" className="mt-6">
          <h3 id="report-chapters" className="font-display text-lg font-bold text-ink">
            Perjalanan enam bab
          </h3>
          <ol className="mt-3 grid gap-2">
            {STORY_CHAPTERS.map((chapter) => {
              const status = progression.missions[chapter.missionId]?.status;
              const done = status === "completed";
              const applied = progression.missions[chapter.missionId]?.appliedDecisionIds.length ?? 0;
              return (
                <li
                  key={chapter.missionId}
                  className="flex flex-wrap items-start justify-between gap-2 rounded-control border border-border bg-cream/40 p-3"
                >
                  <div className="min-w-0">
                    <p className="font-body text-sm font-bold text-ink">{chapter.title}</p>
                    <p className="mt-0.5 font-body text-xs text-muted">{chapter.logline}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-badge px-2.5 py-1 font-body text-xs font-bold ${
                      done ? "bg-leaf/15 text-forest" : "bg-mint text-muted"
                    }`}
                  >
                    {done ? `Selesai · ${applied} keputusan` : "Belum tuntas"}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>

        <p className="mt-6 rounded-control border border-border bg-cream p-3 font-body text-xs text-muted">
          Syarat akhir ditentukan dari rata-rata enam indikator dan jumlah distrik yang tuntas. Nilai dan
          status adalah simulasi game, bukan data lapangan.
        </p>

        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <SecondaryButton variant="outline" size="md" onClick={onClose}>
            Kembali ke Peta Dunia
          </SecondaryButton>
          {onTakePostTest ? (
            <PrimaryButton size="md" onClick={onTakePostTest}>
              Kerjakan Post-Test
            </PrimaryButton>
          ) : null}
        </div>
      </div>
    </div>
  );

  return createPortal(surface, container ?? document.body);
}
