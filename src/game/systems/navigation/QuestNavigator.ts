import { selectActiveObjective } from "./activeObjective";
import type { GridPoint } from "./gridAStar";
import {
  DEFAULT_INTERACT_RADIUS,
  goalNeighbourOffsets,
  type QuestNavigationInput,
  type QuestRoute,
} from "./navigationTypes";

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

  const targetLabel = objective.guidance?.targetLabel ?? objective.title;

  const hotspot = input.hotspots.find((item) => item.id === objective.id) ?? null;
  if (!hotspot) {
    return {
      objectiveId: objective.id,
      objectiveTitle: objective.title,
      targetLabel,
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

  // Hotspot bisa menempel pada prop yang menutupi tile-nya (mis. gardu listrik
  // 3x3). Cari tile terdekat yang benar-benar bisa diinjak DAN cukup dekat dengan
  // hotspot agar pemain bisa berinteraksi (≤ hotspot.radius layar). Cari per
  // ring, berhenti di ring pertama yang memberi rute, supaya pemain tidak
  // diarahkan ke sisi jauh prop hanya karena jalurnya lebih pendek.
  let bestPath: GridPoint[] | null = null;
  let bestRing = Number.POSITIVE_INFINITY;
  const interactRadius = (hotspot as { radius?: number }).radius ?? DEFAULT_INTERACT_RADIUS;

  for (const [dx, dy] of goalNeighbourOffsets()) {
    const ring = Math.max(Math.abs(dx), Math.abs(dy));
    // Kalau sudah menemukan jalur di ring lebih dekat, hentikan pencarian.
    if (bestPath && ring > bestRing) break;

    const goal: GridPoint = { x: base.x + dx, y: base.y + dy };
    if (goal.x < 0 || goal.y < 0 || goal.x >= cols || goal.y >= rows) continue;
    if (!input.isWalkable(goal)) continue;

    // Tile tujuan harus cukup dekat dengan hotspot agar pemain bisa interaksi.
    const goalScreen = input.toScreen(goal);
    const dist = Math.hypot(goalScreen.x - hotspot.x, goalScreen.y - hotspot.y);
    if (dist > interactRadius * 1.1) continue;

    if (samePoint(goal, input.start)) {
      bestPath = [{ ...goal }];
      bestRing = ring;
      break;
    }
    const path = input.findPath(input.start, goal);
    if (!path) continue;
    if (!bestPath || path.length < bestPath.length) {
      bestPath = path;
      bestRing = ring;
    }
  }

  if (!bestPath) {
    return {
      objectiveId: objective.id,
      objectiveTitle: objective.title,
      targetLabel,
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
    targetLabel,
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