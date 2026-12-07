import type { StoryQuestObjective } from "@/domain/story-mode/questTypes";
import type { StoryModeState } from "@/domain/story-mode/storyTypes";
import { findGridPath, type GridPoint } from "@/game/systems/navigation/gridAStar";
import { makeTileWalkable } from "@/data/story-mode/storyMapCollision";
import type { StoryRegionMap } from "@/data/story-mode/regionMaps";
import { evaluateStoryConditions } from "@/engine/story-mode/storyConditionEvaluator";
import { STORY_QUESTS } from "@/data/story-mode/questDefinitions";
import { getCurrentObjective } from "@/engine/story-mode/questEngine";

/**
 * Story Mode quest navigation (pure, Phaser-free).
 *
 * Deliberately separate from the Mission Mode navigator: Mission routes are
 * projected through isometric grid math, while Story Mode is orthogonal top-down
 * with tile-space world coordinates. Only the generic A* core is shared.
 */

export type StoryRouteState = "path" | "arrived" | "unreachable" | "missing-target";

export interface StoryWorldTarget {
  /** Stable id of the interactable / zone / landmark being aimed at. */
  id: string;
  label: string;
  /** World pixels (tile centre for tile targets, sprite anchor for actors). */
  x: number;
  y: number;
}

export interface StoryRoute {
  objectiveId: string;
  objectiveDescription: string;
  targetId: string | null;
  targetLabel: string;
  state: StoryRouteState;
  /** Tile waypoints, first entry is the player's tile. */
  waypoints: GridPoint[];
  /** Target in world pixels, or null when the target is unknown. */
  target: { x: number; y: number } | null;
  distanceTiles: number;
  /** Friendly, player-facing explanation when the route cannot be drawn. */
  reason?: string;
}

export interface StoryRouteInput {
  map: StoryRegionMap;
  /** Player foot position in world pixels. */
  player: { x: number; y: number };
  objective: StoryQuestObjective;
  target: StoryWorldTarget | null;
  /** How close (world pixels) counts as "arrived". */
  arrivalRadius?: number;
}

const DEFAULT_ARRIVAL_RADIUS = 56;

export function toTile(map: StoryRegionMap, x: number, y: number): GridPoint {
  return {
    x: Math.floor(x / map.tileSize),
    y: Math.floor(y / map.tileSize),
  };
}

export function tileCentre(map: StoryRegionMap, tile: GridPoint): { x: number; y: number } {
  return {
    x: tile.x * map.tileSize + map.tileSize / 2,
    y: tile.y * map.tileSize + map.tileSize / 2,
  };
}

/** Rings outward from the target tile, nearest first (deterministic). */
function neighbourOffsets(radius: number): Array<readonly [number, number]> {
  const offsets: Array<readonly [number, number]> = [[0, 0]];
  for (let ring = 1; ring <= radius; ring += 1) {
    for (let dy = -ring; dy <= ring; dy += 1) {
      for (let dx = -ring; dx <= ring; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
        offsets.push([dx, dy]);
      }
    }
  }
  return offsets;
}

export function dominantDirectionLabel(dx: number, dy: number): string {
  if (dx === 0 && dy === 0) return "di titik ini";
  if (Math.abs(dx) >= Math.abs(dy) * 1.8) return dx > 0 ? "ke timur" : "ke barat";
  if (Math.abs(dy) >= Math.abs(dx) * 1.8) return dy > 0 ? "ke selatan" : "ke utara";
  return dy < 0 ? (dx > 0 ? "ke timur laut" : "ke barat laut") : dx > 0 ? "ke tenggara" : "ke barat daya";
}

/** Drops collinear waypoints so the drawn line stays clean. */
export function simplifyRoute(path: GridPoint[]): GridPoint[] {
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
 * Plans a route from the player to an objective's world target.
 *
 * Returns `missing-target` when the objective has no resolvable world position
 * (e.g. a `choice` objective resolved in dialogue), and `unreachable` when A*
 * finds no walkable corridor. Both are explicit states so the HUD can explain
 * the situation instead of silently showing nothing.
 */
export function planStoryRoute(input: StoryRouteInput): StoryRoute {
  const { map, objective, target } = input;
  const arrivalRadius = input.arrivalRadius ?? DEFAULT_ARRIVAL_RADIUS;
  const base: Omit<StoryRoute, "state" | "waypoints" | "distanceTiles"> = {
    objectiveId: objective.id,
    objectiveDescription: objective.description,
    targetId: target?.id ?? null,
    targetLabel: target?.label ?? objective.description,
    target: target ? { x: target.x, y: target.y } : null,
  };

  if (!target) {
    return {
      ...base,
      state: "missing-target",
      waypoints: [],
      distanceTiles: 0,
      reason: "Langkah ini diselesaikan lewat percakapan, bukan dengan berjalan.",
    };
  }

  const distanceToTarget = Math.hypot(input.player.x - target.x, input.player.y - target.y);
  const walkable = makeTileWalkable(map);
  const start = toTile(map, input.player.x, input.player.y);
  const goalBase = toTile(map, target.x, target.y);

  if (distanceToTarget <= arrivalRadius) {
    return { ...base, state: "arrived", waypoints: [start], distanceTiles: 0 };
  }

  // The target may sit inside a prop footprint; walk to the nearest tile that
  // is both walkable and close enough to interact from.
  let best: GridPoint[] | null = null;
  for (const [dx, dy] of neighbourOffsets(3)) {
    const goal = { x: goalBase.x + dx, y: goalBase.y + dy };
    if (!walkable(goal.x, goal.y)) continue;
    const centre = tileCentre(map, goal);
    if (Math.hypot(centre.x - target.x, centre.y - target.y) > arrivalRadius + map.tileSize) continue;
    if (goal.x === start.x && goal.y === start.y) {
      best = [{ ...goal }];
      break;
    }
    const path = findGridPath(start, goal, { width: map.cols, height: map.rows, isWalkable: (point) => walkable(point.x, point.y) });
    if (path && (!best || path.length < best.length)) best = path;
  }

  if (!best) {
    return {
      ...base,
      state: "unreachable",
      waypoints: [],
      distanceTiles: 0,
      reason: "Tujuan ini terhalang. Coba lewati jalan lain atau jembatan terdekat.",
    };
  }

  return {
    ...base,
    state: best.length <= 1 ? "arrived" : "path",
    waypoints: simplifyRoute(best),
    distanceTiles: Math.max(best.length - 1, 0),
  };
}

export type NavTargetAcceptance = "accept" | "ignore-stale" | "reject-clear";

export interface NavTargetAcceptanceInput {
  /** Navigation request id carried by the payload (undefined for legacy emitters). */
  revision?: number;
  /** Highest revision the scene has accepted so far. */
  lastRevision: number;
  /** Objective the payload claims to serve. */
  objectiveId?: string | null;
  /** Authoritative current objective id from the quest engine, or null when none. */
  currentObjectiveId: string | null;
  /** Region the payload target was resolved in. */
  regionId?: string | null;
  /** Region the world scene is currently rendering. */
  sceneRegionId: string;
}

/**
 * Decides whether a navigation payload may be drawn in the world.
 *
 * - `ignore-stale`: revision at/below the last accepted one — a duplicate or
 *   out-of-order delivery. The currently drawn marker must be left untouched
 *   so an old event can never resurrect a superseded target.
 * - `reject-clear`: fresh revision, but the objective is no longer the
 *   authoritative active objective (completed/reset) or the target belongs
 *   to another region. The old marker must be removed immediately.
 * - `accept`: still-active objective, matching region, fresh revision.
 *
 * Legacy payloads without revision/objective/region keep the historic
 * "accept" behaviour so existing emitters do not break.
 */
export function evaluateNavTargetAcceptance(input: NavTargetAcceptanceInput): NavTargetAcceptance {
  if (input.revision !== undefined && input.revision <= input.lastRevision) return "ignore-stale";
  if (input.regionId && input.regionId !== input.sceneRegionId) return "reject-clear";
  // Region-exit routes are valid navigation intents after the region's main
  // quest completes; they are not quest objectives and are validated by the
  // current region plus the authored exit prerequisites in the scene.
  if (input.objectiveId?.startsWith("transition-") && input.regionId === input.sceneRegionId) return "accept";
  if (input.objectiveId && input.objectiveId !== input.currentObjectiveId) return "reject-clear";
  return "accept";
}

/** Cheap signature so callers can skip work when the route did not change. */
export function storyRouteSignature(route: StoryRoute | null): string {
  if (!route) return "none";
  const head = route.waypoints[0];
  return [
    route.objectiveId,
    route.state,
    route.waypoints.length,
    head ? `${head.x},${head.y}` : "-",
  ].join("|");
}

/** 8-way compass label (Bahasa Indonesia) for a world-space delta. */
export function compassLabel(dx: number, dy: number): string {
  if (dx === 0 && dy === 0) return "di sini";
  const angle = Math.atan2(dy, dx); // screen space: +y is down
  const index = Math.round(((angle + Math.PI) / (Math.PI / 4)) % 8);
  const labels = ["barat", "barat laut", "utara", "timur laut", "timur", "tenggara", "selatan", "barat daya"];
  return labels[index] ?? "dekat";
}

/** Arrow rotation (radians) pointing from the player to the target. */
export function directionAngle(player: { x: number; y: number }, target: { x: number; y: number }): number {
  return Math.atan2(target.y - player.y, target.x - player.x);
}

// --- objective → world target resolution --------------------------------

export interface StoryObjectiveTargetContext {
  map: StoryRegionMap;
  state: StoryModeState;
}

/**
 * Resolves the world position of an objective target id.
 *
 * Order of resolution: interactable (npc/object/collect/inspect) → discovery
 * zone → landmark → region exit. Returns null for pure dialogue choices.
 */
export function resolveObjectiveTarget(
  objective: StoryQuestObjective,
  context: StoryObjectiveTargetContext,
): StoryWorldTarget | null {
  const { map, state } = context;
  const interactable = map.interactables.find(
    (item) => item.id === objective.targetId && evaluateStoryConditions(state, item.conditions),
  );
  if (interactable) {
    // A collect target that has already entered the journal is no longer a
    // destination, even if the world prop remains visible.
    if (
      objective.type === "collect" &&
      interactable.collectibleId &&
      state.collectedItemIds.includes(interactable.collectibleId)
    ) {
      return null;
    }
    return { id: interactable.id, label: interactable.label, x: interactable.x, y: interactable.y };
  }

  // Collect objectives key on the collectible id, while the world entity is an
  // interactable whose `id` differs (`collect-compass` vs `relic-old-compass`).
  // Resolve through `collectibleId` so a collect objective still has a real
  // world destination instead of silently falling back to "no target".
  const collectible = map.interactables.find(
    (item) =>
      item.collectibleId === objective.targetId && evaluateStoryConditions(state, item.conditions),
  );
  if (
    collectible &&
    objective.type === "collect" &&
    collectible.collectibleId &&
    state.collectedItemIds.includes(collectible.collectibleId)
  ) {
    return null;
  }
  if (collectible) {
    return { id: collectible.id, label: collectible.label, x: collectible.x, y: collectible.y };
  }

  const zone = map.discoveryZones.find((item) => item.id === objective.targetId);
  if (zone) return { id: zone.id, label: zone.label, x: zone.x, y: zone.y };

  const landmark = map.landmarks.find((item) => item.id === objective.targetId);
  if (landmark) {
    return {
      id: landmark.id,
      label: landmark.label,
      x: landmark.x * map.tileSize + map.tileSize / 2,
      y: landmark.y * map.tileSize + map.tileSize / 2,
    };
  }

  const exit = map.exits.find((item) => item.id === objective.targetId);
  if (exit) return { id: exit.id, label: exit.label, x: exit.x, y: exit.y };

  return null;
}

export interface StoryActiveObjective {
  questId: string;
  questTitle: string;
  questType: "main" | "side" | "discovery";
  objectiveId: string;
  description: string;
  current: number;
  required: number;
  targetId: string;
  targetType: StoryQuestObjective["type"];
}

/**
 * Picks the objective the HUD should guide. Prefers the active main quest, then
 * the first active side/discovery quest, so the player always has a next step.
 */
export function selectStoryObjective(state: StoryModeState): StoryActiveObjective | null {
  const order = { main: 0, side: 1, discovery: 2 } as const;
  const active = STORY_QUESTS.filter((quest) => state.questProgress[quest.id]?.status === "active").sort(
    (a, b) => order[a.type] - order[b.type],
  );
  for (const quest of active) {
    const progress = state.questProgress[quest.id];
    const current = getCurrentObjective(quest, progress);
    if (!current) continue;
    const objective = quest.objectives.find((item) => item.id === current.objectiveId);
    if (!objective) continue;
    return {
      questId: quest.id,
      questTitle: quest.title,
      questType: quest.type,
      objectiveId: current.objectiveId,
      description: current.description,
      current: current.current,
      required: current.required,
      targetId: objective.targetId,
      targetType: objective.type,
    };
  }
  return null;
}

/** Objective ids already satisfied in a quest (for progress display). */
export function objectiveProgress(objective: StoryQuestObjective, state: StoryModeState, questId: string): {
  current: number;
  required: number;
} {
  const progress = state.questProgress[questId];
  const required = objective.requiredCount ?? 1;
  return { current: Math.min(progress?.objectives[objective.id] ?? 0, required), required };
}

export function resolveExitTarget(exit: { id: string; label: string; x: number; y: number }): StoryWorldTarget {
  return { id: exit.id, label: exit.label, x: exit.x, y: exit.y };
}

/** Prop kinds that the HUD may reference when building hints. */
export function isDecorativeProp(prop: { kind: string }): boolean {
  return prop.kind === "flowers" || prop.kind === "hedge";
}

// --- HUD helpers -----------------------------------------------------------

/** Converts route tile waypoints to world-pixel points for the scene renderer. */
export function routeToWorld(
  map: StoryRegionMap,
  waypoints: GridPoint[],
  player?: { x: number; y: number },
): Array<{ x: number; y: number }> {
  const points = waypoints.map((tile) => tileCentre(map, tile));
  if (player && points.length > 0) points[0] = { x: player.x, y: player.y };
  return points;
}

/** Rough player-facing distance ("18 m"). One tile reads as ~1.5 m. */
export function formatDistance(distanceTiles: number): string {
  if (distanceTiles <= 0) return "di sini";
  const metres = Math.round(distanceTiles * 1.5);
  return `${Math.max(1, metres)} m`;
}

/**
 * Always-actionable instruction for the current objective. Never empty: an
 * unknown/missing target still explains how to proceed.
 */
export function buildObjectiveHint(
  objective: StoryQuestObjective,
  target: StoryWorldTarget | null,
  route: StoryRoute | null,
): string {
  const name = target?.label ?? objective.description;
  if (route?.state === "arrived") {
    switch (objective.type) {
      case "talk":
        return `Kamu sudah dekat ${name}. Tekan E untuk berbicara.`;
      case "interact":
        return `Kamu sudah dekat ${name}. Tekan E untuk memeriksanya.`;
      case "collect":
        return `Kamu sudah dekat ${name}. Tekan E untuk mengambilnya.`;
      default:
        return `Kamu sudah di tujuan: ${name}.`;
    }
  }
  if (route?.state === "unreachable") {
    return `Tujuan (${name}) terhalang. Ikuti jalur lain di sekitar bangunan atau lewati jembatan terdekat.`;
  }
  if (route?.state === "missing-target") {
    return `${objective.description}. Langkah ini diselesaikan lewat percakapan — bicara dengan warga yang ditandai.`;
  }
  switch (objective.type) {
    case "talk":
      return `Temui ${name}. Ikuti tanda tujuan, lalu tekan E untuk berbicara.`;
    case "interact":
      return `Pergi ke ${name} dan tekan E untuk memeriksa.`;
    case "collect":
      return `Cari ${name} di sekitar area ini, lalu tekan E untuk mengambilnya.`;
    case "discover":
    case "reach":
      return `Pergilah ke ${name}. Penanda tujuan menunjukkan arahnya.`;
    case "choice":
      return `Bicara dengan warga terkait untuk menentukan pilihan: ${objective.description}.`;
    default:
      return objective.description;
  }
}

/** Short status line for the minimap/HUD header: direction + distance. */
export function navigationStatusLine(
  route: StoryRoute | null,
  target: StoryWorldTarget | null,
  player: { x: number; y: number },
): string {
  if (!route) return "Tidak ada tujuan aktif";
  if (route.state === "missing-target") return "Selesaikan lewat percakapan";
  if (route.state === "unreachable") return "Jalan terhalang — cari jalur lain";
  if (route.state === "arrived") return `${target?.label ?? "Tujuan"} — sudah dekat`;
  if (!target) return "Tujuan tidak diketahui";
  return `${target.label} — ${formatDistance(route.distanceTiles)} · ${compassLabel(target.x - player.x, target.y - player.y)}`;
}
