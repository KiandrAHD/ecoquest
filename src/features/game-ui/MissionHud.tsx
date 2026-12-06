import { useState, type ReactNode } from "react";
import { ChevronDownIcon, FullscreenIcon, GamepadIcon, InfoIcon, JournalIcon, MusicIcon, PauseIcon, QuizIcon, ScaleIcon, SettingsIcon } from "@/components/ui/Icons";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { summarizeInspection } from "@/engine/mission";
import { getMissionDefinition } from "@/data/missionDefinitions";
import { selectActiveObjective } from "@/game/systems/navigation/activeObjective";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import { useSettingsStore } from "@/stores/settingsStore";
import type { MissionId } from "@/types";

interface MissionHudProps {
  missionNumber: number;
  title: string;
  districtLabel: string;
  missionId: MissionId;
  /** Optional fullscreen controls supplied by GameplayStage. */
  isFullscreen?: boolean;
  canFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onToggleController?: () => void;
  controllerVisible?: boolean;
  /** Open journal from fullscreen HUD. */
  onOpenJournal?: () => void;
  /** Open the city decision panel from the HUD (normal and fullscreen). */
  onOpenDecision?: () => void;
  /** Open the mission mini-game from the HUD (normal and fullscreen). */
  onOpenMiniGame?: () => void;
  miniGameOpen?: boolean;
  miniGamePassed?: boolean;
  /** Active state for the decision button while the panel is open. */
  decisionOpen?: boolean;
  /** Quest guidance slot, stacked under mission identity so it never covers controls. */
  guide?: ReactNode;
  paused: boolean;
  onPause: () => void;
}

const HUD_BUTTON =
  "grid h-11 w-11 place-items-center rounded-control text-forest transition-colors hover:bg-mint focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest";

/**
 * In-world HUD overlay.
 *
 * Sits above the Phaser canvas but stays small: a mission chip, a collapsible
 * objective tracker, and quick controls (audio, settings, pause). Values come
 * from the same Zustand state that Phaser reports, so progress is never
 * hardcoded. The tracker can be collapsed to keep the world visible.
 */
export function MissionHud({
  missionNumber,
  title,
  districtLabel,
  missionId,
  paused,
  onPause,
  isFullscreen = false,
  canFullscreen = false,
  onToggleFullscreen,
  onToggleController,
  controllerVisible = false,
  onOpenJournal,
  onOpenDecision,
  onOpenMiniGame,
  miniGameOpen = false,
  miniGamePassed = false,
  decisionOpen = false,
  guide = null,
}: MissionHudProps) {
  const [expanded, setExpanded] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);
  const openSettings = useAppStore((state) => state.openSettings);
  const progress = useGameStore((state) => state.progression.missions[missionId]);
  const musicEnabled = useSettingsStore((state) => state.musicEnabled);
  const updateSettings = useSettingsStore((state) => state.update);

  const definition = getMissionDefinition(missionId);
  const stats = progress ? summarizeInspection(progress) : { inspected: 0, completed: 0, total: definition?.objectives.length ?? 0 };
  const total = stats.total;
  const visited = stats.inspected;
  const remaining = Math.max(total - visited, 0);
  const activeObjective = definition ? selectActiveObjective(definition, progress) : null;
  const missionCompleted = progress?.status === "completed";

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col gap-2 pb-[12rem] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pt-[max(0.75rem,env(safe-area-inset-top))]">
      <div className="flex min-h-0 flex-1 items-start justify-between gap-2">
      <div className="pointer-events-auto flex min-h-0 max-h-full min-w-0 flex-col gap-2 overflow-hidden pb-1">
        <div className="hidden shrink-0 rounded-control border border-border/70 bg-paper/92 px-3 py-2 shadow-sm backdrop-blur-sm sm:block">
          <p className="font-body text-[0.68rem] font-extrabold tracking-[0.12em] text-leaf">
            MISI 0{missionNumber} · {districtLabel.toUpperCase()}
          </p>
          <h2 className="mt-0.5 font-display text-base font-bold leading-tight text-ink">{title}</h2>
        </div>

        <div className="w-fit max-w-[60vw] shrink-0 overflow-hidden rounded-control border border-border/70 bg-paper/92 shadow-sm backdrop-blur-sm sm:max-w-xs">
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            aria-expanded={expanded}
            aria-controls="hud-objective-details"
            className="flex min-h-11 w-full items-center justify-between gap-2 px-3 py-2 text-left focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest"
          >
            <span className="truncate font-body text-xs font-bold text-ink" aria-live="polite">
              <span className="hidden sm:inline">Tujuan · </span>
              {visited}/{total}
            </span>
            <ChevronDownIcon open={expanded} className="h-4 w-4 shrink-0 text-muted" />
          </button>
          {expanded ? (
            <div id="hud-objective-details" className="max-h-44 overflow-y-auto border-t border-border px-3 py-2">
              {activeObjective ? (
                <div className="mb-2 rounded-control border border-yellow/70 bg-yellow-soft px-2 py-1.5">
                  <p className="font-body text-[0.6rem] font-extrabold uppercase tracking-[0.1em] text-market">
                    Tujuan aktif
                  </p>
                  <p className="font-body text-xs font-semibold leading-tight text-ink">{activeObjective.title}</p>
                  <p className="mt-0.5 font-body text-[0.65rem] text-muted">Ikuti jalur emas menuju penanda tujuan.</p>
                </div>
              ) : missionCompleted ? (
                <p className="mb-2 rounded-control bg-mint px-2 py-1.5 font-body text-xs font-semibold text-forest">
                  Misi selesai. Lanjutkan ke misi berikutnya dari layar penyelesaian.
                </p>
              ) : null}
              <ProgressBar
                value={visited}
                max={Math.max(total, 1)}
                label={`Progres tujuan: ${visited} dari ${total} objek`}
                barClassName="bg-leaf"
              />
              {definition && progress ? (
                <ul className="mt-2 space-y-1">
                  {definition.objectives.map((objective) => {
                    const status = progress.objectives[objective.id] ?? "not-started";
                    const done = status === "completed";
                    const found = status === "in-progress" || done;
                    return (
                      <li key={objective.id} className="flex items-center justify-between gap-2 font-body text-xs text-ink">
                        <span className="flex min-w-0 items-center gap-1.5">
                          <span aria-hidden="true" className={found ? "text-leaf" : "text-muted"}>{done ? "✓" : found ? "◐" : "○"}</span>
                          <span className="truncate">{objective.title}</span>
                        </span>
                        <span className="shrink-0 text-[0.65rem] font-bold text-muted">{status}</span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="mt-2 font-body text-xs text-muted">Belum ada objek diperiksa.</p>
              )}
              <p className="mt-1.5 font-body text-[0.7rem] font-semibold text-muted">
                {total === 0
                  ? "Menyiapkan tujuan…"
                  : remaining > 0
                    ? `${remaining} objek lagi untuk investigasi lengkap.`
                    : "Semua objek sudah diperiksa."}
              </p>
            </div>
          ) : null}
        </div>
        {guide}
        {hintOpen && activeObjective ? (
          <div className="pointer-events-auto w-fit max-w-[min(22rem,calc(100vw-1.5rem))] rounded-control border border-water/40 bg-water-soft/95 px-3 py-2 shadow-sm backdrop-blur-sm">
            <div className="flex items-start justify-between gap-2">
              <p className="font-body text-[0.62rem] font-extrabold uppercase tracking-[0.12em] text-water">Petunjuk tujuan</p>
              <button type="button" onClick={() => setHintOpen(false)} className="rounded-control px-1 font-body text-xs font-bold text-muted hover:bg-cream focus-visible:outline-3 focus-visible:outline-water" aria-label="Tutup petunjuk">✕</button>
            </div>
            <p className="mt-0.5 font-body text-xs font-bold text-ink">{activeObjective.title}</p>
            <p className="mt-1 font-body text-xs leading-relaxed text-ink">{activeObjective.guidance?.hint ?? "Ikuti penanda tujuan dan jalur emas."}</p>
            {activeObjective.guidance?.targetLabel ? <p className="mt-1 font-body text-[0.65rem] font-bold text-market">Cari: {activeObjective.guidance.targetLabel}</p> : null}
          </div>
        ) : null}
      </div>

      <div className="pointer-events-auto mr-0 flex max-w-[calc(100vw-8.5rem)] shrink-0 items-center gap-0.5 overflow-x-auto rounded-control border border-border/70 bg-paper/92 p-1 shadow-sm backdrop-blur-sm sm:max-w-[calc(100vw-1.5rem)]">
        {onOpenDecision ? (
          <button
            type="button"
            className={`${HUD_BUTTON} ${decisionOpen ? "bg-mint" : ""}`}
            aria-label="Keputusan Kota"
            aria-pressed={decisionOpen}
            title="Keputusan Kota"
            onClick={onOpenDecision}
          >
            <ScaleIcon />
          </button>
        ) : null}
        {onOpenMiniGame ? (
          <button
            type="button"
            className={`${HUD_BUTTON} ${miniGameOpen ? "bg-mint" : ""} ${miniGamePassed ? "ring-2 ring-leaf" : ""}`}
            aria-label={miniGamePassed ? "Mini-game (lulus)" : "Mini-game pembelajaran"}
            aria-pressed={miniGameOpen}
            title={miniGamePassed ? "Mini-game (lulus)" : "Mini-game"}
            onClick={onOpenMiniGame}
          >
            <QuizIcon />
          </button>
        ) : null}
        {onOpenJournal ? (
          <button type="button" className={HUD_BUTTON} aria-label="Buka jurnal" title="Jurnal" onClick={onOpenJournal}>
            <JournalIcon />
          </button>
        ) : null}
        <button
          type="button"
          className={`${HUD_BUTTON} ${hintOpen ? "bg-water-soft" : ""}`}
          aria-label={hintOpen ? "Sembunyikan petunjuk tujuan" : "Tampilkan petunjuk tujuan"}
          aria-pressed={hintOpen}
          title="Petunjuk tujuan"
          onClick={() => setHintOpen((value) => !value)}
        >
          <InfoIcon />
        </button>
        <button
          type="button"
          className={HUD_BUTTON}
          aria-label={musicEnabled ? "Matikan musik" : "Nyalakan musik"}
          aria-pressed={musicEnabled}
          title={musicEnabled ? "Matikan musik" : "Nyalakan musik"}
          onClick={() => updateSettings({ musicEnabled: !musicEnabled })}
        >
          <MusicIcon muted={!musicEnabled} />
        </button>
        <button
          type="button"
          className={`${HUD_BUTTON} ${controllerVisible ? "bg-mint" : ""}`}
          aria-label={controllerVisible ? "Sembunyikan kontrol virtual" : "Tampilkan kontrol virtual"}
          aria-pressed={controllerVisible}
          title="Kontrol virtual"
          onClick={onToggleController}
        >
          <GamepadIcon />
        </button>
        <button type="button" className={HUD_BUTTON} aria-label="Buka pengaturan" title="Pengaturan" onClick={openSettings}>
          <SettingsIcon />
        </button>
        {canFullscreen && onToggleFullscreen ? (
          <button type="button" className={HUD_BUTTON} aria-label={isFullscreen ? "Keluar layar penuh" : "Layar penuh"} title={isFullscreen ? "Keluar layar penuh" : "Layar penuh"} onClick={onToggleFullscreen}>
            <FullscreenIcon active={isFullscreen} />
          </button>
        ) : null}
        <button type="button" className={HUD_BUTTON} aria-label={paused ? "Buka menu jeda" : "Jeda permainan"} aria-pressed={paused} title={paused ? "Menu jeda" : "Jeda"} onClick={onPause}>
          <PauseIcon />
        </button>
      </div>
      </div>
    </div>
  );
}