import { useEffect, useMemo, useState } from "react";
import { GAME_EVENTS, type StoryPlayerMovedPayload } from "@/game/bridge/events";
import { gameBridge } from "@/game/bridge/eventBridge";
import type { StoryRegionMap } from "@/data/story-mode/regionMaps";
import { storyCollisionBlocks } from "@/data/story-mode/storyMapCollision";

interface Props {
  map: StoryRegionMap;
  /**
   * Active incomplete objective target. `null` means there is no objective to
   * guide (completed/reset) so no yellow objective marker is drawn; the player
   * arrow stays independent of it.
   */
  target?: { x: number; y: number; label: string } | null;
}

const FACING_ROTATION: Record<string, number> = { up: 0, right: 90, down: 180, left: 270 };

function hex(value: number): string {
  return `#${value.toString(16).padStart(6, "0")}`;
}

/**
 * Story minimap. Terrain, water, props, bridges, landmarks and the live player
 * arrow are all derived from the authoritative region map + collision model, so
 * what you see here matches what actually blocks you in the world.
 */
export function StoryMinimap({ map, target }: Props) {
  const [player, setPlayer] = useState<StoryPlayerMovedPayload | null>(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => gameBridge.on(GAME_EVENTS.STORY_PLAYER_MOVED, setPlayer), []);

  const solids = useMemo(() => storyCollisionBlocks(map), [map]);

  const pct = (value: number, total: number): number => (total === 0 ? 0 : (value / total) * 100);
  const worldW = map.cols * map.tileSize;
  const worldH = map.rows * map.tileSize;

  const px = player ? pct(player.x, worldW) : pct(map.spawn.tileX + 0.5, map.cols);
  const py = player ? pct(player.y, worldH) : pct(map.spawn.tileY + 0.5, map.rows);
  const facing = player?.facing ?? "down";
  const tx = target ? pct(target.x, worldW) : null;
  const ty = target ? pct(target.y, worldH) : null;

  return (
    <section
      aria-label={`Minimap ${map.regionId}`}
      className={`pointer-events-auto rounded-card border border-paper/60 bg-ink/85 p-2 text-paper shadow-card backdrop-blur ${
        expanded ? "w-[min(22rem,88vw)]" : "w-auto sm:w-48"
      }`}
    >
      <div className="mb-1 flex items-center justify-between gap-2 font-body text-[10px] font-extrabold uppercase tracking-[0.12em]">
        <span className={`min-w-0 truncate text-paper/80 ${expanded ? "block" : "hidden sm:block"}`}>
          {map.regionId}
        </span>
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          aria-label={expanded ? "Perkecil peta" : "Perbesar peta"}
          className="shrink-0 rounded-full border border-paper/40 px-1.5 py-0.5 text-paper/90"
        >
          {expanded ? "Kecilkan" : "Peta"}
        </button>
      </div>

      <div
        className={`relative aspect-square overflow-hidden rounded-control border border-paper/30 ${
          expanded ? "block" : "hidden sm:block"
        }`}
        style={{ background: hex(map.palette.ground) }}
      >
        {/* Walkable ground tint (paths/plaza read lighter than grass). */}
        {map.paths?.map((path, index) => (
          <i
            key={`p${index}`}
            className="absolute bg-yellow/25"
            style={{
              left: `${pct(path.x, map.cols)}%`,
              top: `${pct(path.y, map.rows)}%`,
              width: `${pct(path.w, map.cols)}%`,
              height: `${pct(path.h, map.rows)}%`,
            }}
          />
        ))}

        {/* Water is drawn first so bridges read as crossing it. */}
        {map.water.map((block, index) => (
          <i
            key={`w${index}`}
            className="absolute bg-water/85"
            style={{
              left: `${pct(block.x, map.cols)}%`,
              top: `${pct(block.y, map.rows)}%`,
              width: `${pct(block.w, map.cols)}%`,
              height: `${pct(block.h, map.rows)}%`,
            }}
          />
        ))}

        {/* Bridges are walkable crossings. */}
        {map.bridges?.map((bridge, index) => (
          <i
            key={`br${index}`}
            className="absolute bg-yellow/70"
            style={{
              left: `${pct(bridge.x, map.cols)}%`,
              top: `${pct(bridge.y, map.rows)}%`,
              width: `${pct(bridge.w, map.cols)}%`,
              height: `${pct(bridge.h, map.rows)}%`,
            }}
          />
        ))}

        {/* Solid geometry from the shared collision model. */}
        {solids.map((block, index) => (
          <i
            key={`b${index}`}
            className={`absolute rounded-[1px] ${block.kind === "tree" ? "bg-leaf/70" : "bg-ink/60"}`}
            style={{
              left: `${pct(block.x, map.cols)}%`,
              top: `${pct(block.y, map.rows)}%`,
              width: `${Math.max(1.2, pct(block.w, map.cols))}%`,
              height: `${Math.max(1.2, pct(block.h, map.rows))}%`,
            }}
          />
        ))}

        {/* Landmarks give the map recognisable anchors. */}
        {map.landmarks?.map((landmark) => (
          <i
            key={landmark.id}
            title={landmark.label}
            aria-label={landmark.label}
            className="absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-paper/85"
            style={{ left: `${pct(landmark.x + 0.5, map.cols)}%`, top: `${pct(landmark.y + 0.5, map.rows)}%` }}
          />
        ))}

        {/* Region exits (world-pixel positions). */}
        {map.exits?.map((exit) => (
          <i
            key={exit.id}
            title={exit.label}
            aria-label={exit.label}
            className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-paper bg-forest"
            style={{ left: `${pct(exit.x, worldW)}%`, top: `${pct(exit.y, worldH)}%` }}
          />
        ))}

        {/* Objective target. */}
        {tx !== null && ty !== null ? (
          <i
            aria-label={`Tujuan ${target?.label ?? ""}`}
            className="absolute z-10 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-yellow ring-2 ring-white"
            style={{ left: `${tx}%`, top: `${ty}%` }}
          />
        ) : null}

        {/* Player: an arrow that shows the actual facing direction. */}
        <i
          aria-label="Posisi pemain"
          className="absolute z-20 h-0 w-0 -translate-x-1/2 -translate-y-1/2"
          style={{
            left: `${px}%`,
            top: `${py}%`,
            borderLeft: "5px solid transparent",
            borderRight: "5px solid transparent",
            borderBottom: "9px solid #ffffff",
            transform: `translate(-50%, -50%) rotate(${FACING_ROTATION[facing] ?? 180}deg)`,
          }}
        />
      </div>

      {target ? (
        <p
          className={`mt-1 truncate font-body text-[10px] font-bold text-yellow ${
            expanded ? "block" : "hidden sm:block"
          }`}
        >
          ◎ {target.label}
        </p>
      ) : null}
    </section>
  );
}
