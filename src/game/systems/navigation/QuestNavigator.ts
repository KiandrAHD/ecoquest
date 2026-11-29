import { selectActiveObjective } from "./activeObjective";
import type { GridPoint } from "./gridAStar";
import { GOAL_NEIGHBOURS, type QuestNavigationInput, type QuestRoute } from "./navigationTypes";

/** Bandingkan dua titik grid. */
function samePoint(a: GridPoint, b: GridPoint): boolean {
  return a.x === b.x && a.y === b.y;
}

/** Buang waypoint yang segaris supaya jalur tidak "bergerigi" saat digambar. */
export function simplifyPath(path: GridPoint[]): GridPoint[] {
  if (path.length <= 2) return path.map((point) => ({ ...point }));
  const result: GridPoint[] = [{ ...path[0] }];
  for (let index = 1; index < path.length - 1; index += 1) {
    const prev = path[index - 1];
    const current = path[index];
    const next = path[index + 1];
    const collinear =
      (current.x - prev.x) * (next.y - current.y) === (current.y - prev.y) * (next.x - current.x);
    if (!collinear) result.push({ ...current });
  }
  result.push({ ...path[path.length - 1] });
  return result;
}

/**
 * Merencanakan rute menuju objective aktif. Fungsi murni: tidak menyentuh
 * Phaser, store, maupun waktu. Semua ketergantungan dunia di-inject.
 *
 * `null` berarti tidak ada objective aktif (misi belum berjalan atau selesai).
 */
export function planQuestRoute(input: QuestNavigationInput): QuestRoute | null {
  const objective = selectActiveObjective(input.definition, input.progress);
  if (!objective) return null;

  const hotspot = input.hotspots.find((item) => item.id === objective.id) ?? null;
  if (!hotspot) {
    return {
      objectiveId: objective.id,
      objectiveTitle: objective.title,
      hotspotId: null,
      state: "missing-hotspot",
      waypoints: [],
      target: null,
      distanceTiles: 0,
      reason: "Lokasi tujuan belum tersedia di distrik ini.",
    };
  }

  const base = input.toGrid(hotspot.x, hotspot.y);
  const { cols, rows } = input.bounds;

  // Hotspot biasanya menempel pada prop yang menempati tile sendiri, jadi tile
  // hotspot sering terblokir. Cari tile terdekat yang benar-benar bisa diinjak.
  let bestPath: GridPoint[] | null = null;
  for (const [dx, dy] of GOAL_NEIGHBOURS) {
    const goal: GridPoint = { x: base.x + dx, y: base.y + dy };
    if (goal.x < 0 || goal.y < 0 || goal.x >= cols || goal.y >= rows) continue;
    if (!input.isWalkable(goal)) continue;

    if (samePoint(goal, input.start)) {
      bestPath = [{ ...goal }];
      break;
    }
    const path = input.findPath(input.start, goal);
    if (!path) continue;
    if (!bestPath || path.length < bestPath.length) bestPath = path;
  }

  if (!bestPath) {
    return {
      objectiveId: objective.id,
      objectiveTitle: objective.title,
      hotspotId: hotspot.id,
      state: "unreachable",
      waypoints: [],
      target: { x: hotspot.x, y: hotspot.y },
      distanceTiles: 0,
      reason: "Tujuan ini belum bisa dijangkau. Coba dekatkan diri lewat jalan lain.",
    };
  }

  const simplified = simplifyPath(bestPath);
  const waypoints = simplified.map((point) => input.toScreen(point));

  return {
    objectiveId: objective.id,
    objectiveTitle: objective.title,
    hotspotId: hotspot.id,
    state: bestPath.length <= 1 ? "arrived" : "path",
    waypoints,
    target: { x: hotspot.x, y: hotspot.y },
    distanceTiles: Math.max(bestPath.length - 1, 0),
  };
}

/** Signature murah untuk mendeteksi rute yang benar-benar berubah. */
export function routeSignature(route: QuestRoute | null): string {
  if (!route) return "none";
  const head = route.waypoints[0];
  return [
    route.objectiveId,
    route.state,
    route.waypoints.length,
    head ? `${Math.round(head.x)},${Math.round(head.y)}` : "-",
  ].join("|");
}