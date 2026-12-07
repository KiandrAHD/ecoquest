import { useEffect, useState } from "react";
import { GAME_EVENTS, type StoryPlayerMovedPayload } from "@/game/bridge/events";
import { gameBridge } from "@/game/bridge/eventBridge";
import type { StoryRegionMap } from "@/data/story-mode/regionMaps";

interface Props { map: StoryRegionMap; target?: { x: number; y: number; label: string } | null; }

export function StoryMinimap({ map, target }: Props) {
  const [player, setPlayer] = useState<StoryPlayerMovedPayload | null>(null);
  useEffect(() => gameBridge.on(GAME_EVENTS.STORY_PLAYER_MOVED, setPlayer), []);
  const px = player ? (player.x / (map.cols * map.tileSize)) * 100 : 50;
  const py = player ? (player.y / (map.rows * map.tileSize)) * 100 : 50;
  const tx = target ? (target.x / (map.cols * map.tileSize)) * 100 : null;
  const ty = target ? (target.y / (map.rows * map.tileSize)) * 100 : null;
  return <section aria-label="Minimap" className="w-44 rounded-card border border-paper/70 bg-ink/80 p-2 text-paper shadow-card sm:w-52">
    <div className="mb-1 flex items-center justify-between text-xs font-bold"><span>{map.regionId}</span><span>MAP</span></div>
    <div className="relative aspect-square overflow-hidden rounded border border-paper/40" style={{ background: `#${map.palette.ground.toString(16).padStart(6, "0")}` }}>
      {map.water.map((b, i) => <i key={`w${i}`} className="absolute bg-water/80" style={{ left: `${b.x / map.cols * 100}%`, top: `${b.y / map.rows * 100}%`, width: `${b.w / map.cols * 100}%`, height: `${b.h / map.rows * 100}%` }} />)}
      {map.blockers.map((b, i) => <i key={`b${i}`} className="absolute bg-ink/55" style={{ left: `${b.x / map.cols * 100}%`, top: `${b.y / map.rows * 100}%`, width: `${b.w / map.cols * 100}%`, height: `${b.h / map.rows * 100}%` }} />)}
      {tx !== null && ty !== null && <i aria-label={target?.label} className="absolute z-10 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-yellow ring-2 ring-white" style={{ left: `${tx}%`, top: `${ty}%` }} />}
      <i className="absolute z-20 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-water ring-2 ring-white" style={{ left: `${px}%`, top: `${py}%`, transform: `translate(-50%,-50%) rotate(${player?.facing === "up" ? 0 : player?.facing === "right" ? 90 : player?.facing === "down" ? 180 : 270}deg)` }} />
    </div>
  </section>;
}
