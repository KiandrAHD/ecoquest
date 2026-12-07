import { useState } from "react";
import type { StoryRegionMap } from "@/data/story-mode/regionMaps";
import type { StoryActiveObjective } from "./storyNavigation";
import { StoryMinimap } from "./StoryMinimap";

export const STORY_HINT_QUESTION = "Apa yang harus saya lakukan?";

export interface StoryHudProps {
  map: StoryRegionMap;
  regionName: string;
  objective: StoryActiveObjective | null;
  /** "Misi Utama" / "Misi Sampingan" / "Penemuan". */
  questTypeLabel?: string;
  instruction: string;
  hint: string;
  statusLine: string;
  target: { x: number; y: number; label: string } | null;
  player: { x: number; y: number; facing: string } | null;
  onJournal: () => void;
  onPause: () => void;
  paused: boolean;
}

/**
 * Story Mode quest HUD: main-quest panel (objective, instruction, progress,
 * target, location), a hint button, and the live minimap. All content comes
 * from the runtime objective/route, never hardcoded sample text.
 */
export function StoryHud({
  map,
  regionName,
  objective,
  questTypeLabel,
  instruction,
  hint,
  statusLine,
  target,
  player,
  onJournal,
  onPause,
  paused,
}: StoryHudProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);

  return (
    <>
      {/* Top-left: quest panel */}
      <section
        aria-label="Panel misi utama"
        className="pointer-events-auto absolute left-3 top-3 z-20 w-[calc(100%-6rem)] max-w-[20rem] rounded-card border border-paper/70 bg-ink/80 p-3 text-paper shadow-card backdrop-blur sm:w-[20rem]"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-body text-[10px] font-extrabold tracking-[0.16em] text-yellow">
              {objective ? (questTypeLabel ?? "Misi Utama") : "TIDAK ADA MISI"}
            </p>
            <h2 className="truncate font-display text-base font-bold leading-tight">
              {objective?.questTitle ?? "Jelajahi " + regionName}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Perluas panel misi" : "Ringkas panel misi"}
            className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-paper/40 text-paper/90"
          >
            {collapsed ? "▸" : "▾"}
          </button>
        </div>

        {!collapsed && objective ? (
          <div className="mt-2 space-y-1.5">
            <div>
              <p className="font-body text-[10px] font-bold tracking-wide text-paper/60">OBJECTIVE SAAT INI</p>
              <p className="font-body text-sm font-bold leading-snug text-paper">{objective.description}</p>
            </div>
            <p className="font-body text-xs leading-snug text-paper/85">{instruction}</p>
            <div className="flex items-center gap-3 font-body text-xs">
              <span>
                <span className="text-paper/60">PROGRESS </span>
                <strong>
                  {objective.current} / {objective.required}
                </strong>
              </span>
              <span className="min-w-0 truncate">
                <span className="text-paper/60">TARGET </span>
                <strong>{target?.label ?? "—"}</strong>
              </span>
            </div>
            <p className="truncate font-body text-[11px] text-paper/70">LOKASI · {regionName}</p>
          </div>
        ) : null}

        {!collapsed && !objective ? (
          <p className="mt-2 font-body text-xs text-paper/85">
            Belum ada misi aktif. Jelajahi {regionName} untuk menemukan petunjuk.
          </p>
        ) : null}

        <button
          type="button"
          onClick={() => setHintOpen((value) => !value)}
          className="mt-2.5 min-h-9 w-full rounded-full bg-yellow px-3 font-body text-xs font-extrabold text-forest-dark"
        >
          {STORY_HINT_QUESTION}
        </button>
        {hintOpen ? (
          <p role="status" className="mt-2 rounded-control bg-paper/12 p-2 font-body text-xs leading-snug text-paper">
            {hint}
          </p>
        ) : null}
      </section>

      {/* Top-right: minimap + navigation status */}
      <div className="pointer-events-none absolute right-3 top-3 z-20 flex flex-col items-end gap-2">
        <div className="pointer-events-auto">
          <StoryMinimap map={map} target={target} />
          <p
            role="status"
            className="mt-1.5 hidden max-w-[13rem] rounded-full bg-ink/80 px-2.5 py-1 text-right font-body text-[11px] font-bold text-paper sm:block"
          >
            {statusLine}
          </p>
        </div>
        <div className="pointer-events-auto hidden gap-1.5 sm:flex">
          <button
            type="button"
            onClick={onJournal}
            className="min-h-9 rounded-full border border-paper/60 bg-ink/80 px-3 font-body text-xs font-bold text-paper"
          >
            Jurnal
          </button>
          <button
            type="button"
            onClick={onPause}
            className="min-h-9 rounded-full border border-paper/60 bg-ink/80 px-3 font-body text-xs font-bold text-paper"
          >
            {paused ? "Lanjut" : "Jeda"}
          </button>
        </div>
        <p className="pointer-events-none hidden font-body text-[10px] text-paper/70 sm:block">
          Pemain {player ? `${Math.round(player.x)},${Math.round(player.y)}` : "—"}
        </p>
      </div>
    </>
  );
}
