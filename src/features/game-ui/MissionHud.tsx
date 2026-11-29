import { useState } from "react";
import { ChevronDownIcon, FullscreenIcon, GamepadIcon, JournalIcon, MusicIcon, PauseIcon, SettingsIcon } from "@/components/ui/Icons";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useAppStore } from "@/stores/appStore";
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
}: MissionHudProps) {
  const [expanded, setExpanded] = useState(true);
  const discoveries = useAppStore((state) => state.discoveries);
  const total = useAppStore((state) => state.objectiveTotal);
  const openSettings = useAppStore((state) => state.openSettings);
  const musicEnabled = useSettingsStore((state) => state.musicEnabled);
  const updateSettings = useSettingsStore((state) => state.update);

  const missionDiscoveries = discoveries.filter((entry) => !entry.missionId || entry.missionId === missionId);
  const visited = missionDiscoveries.length;
  const remaining = Math.max(total - visited, 0);

  return (
    <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex items-start justify-between gap-2">
      <div className="pointer-events-auto min-w-0 space-y-2">
        <div className="hidden rounded-control border border-border/70 bg-paper/92 px-3 py-2 shadow-sm backdrop-blur-sm sm:block">
          <p className="font-body text-[0.68rem] font-extrabold tracking-[0.12em] text-leaf">
            MISI 0{missionNumber} · {districtLabel.toUpperCase()}
          </p>
          <h2 className="mt-0.5 font-display text-base font-bold leading-tight text-ink">{title}</h2>
        </div>

        <div className="w-fit max-w-[60vw] overflow-hidden rounded-control border border-border/70 bg-paper/92 shadow-sm backdrop-blur-sm sm:max-w-xs">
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
              <ProgressBar
                value={visited}
                max={Math.max(total, 1)}
                label={`Progres tujuan: ${visited} dari ${total} objek`}
                barClassName="bg-leaf"
              />
              {missionDiscoveries.length > 0 ? (
                <ul className="mt-2 space-y-1">
                  {missionDiscoveries.map((entry) => (
                    <li key={entry.id} className="flex items-center gap-1.5 font-body text-xs text-ink">
                      <span aria-hidden="true" className="text-leaf">✓</span>
                      <span className="truncate">{entry.label}</span>
                    </li>
                  ))}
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
      </div>

      <div className="pointer-events-auto mr-0 flex max-w-[calc(100vw-1.5rem)] shrink-0 items-center gap-0.5 overflow-x-auto rounded-control border border-border/70 bg-paper/92 p-1 shadow-sm backdrop-blur-sm">
        {onOpenJournal ? (
          <button type="button" className={HUD_BUTTON} aria-label="Buka jurnal" title="Jurnal" onClick={onOpenJournal}>
            <JournalIcon />
          </button>
        ) : null}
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
  );
}