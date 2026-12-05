import type { MissionDefinition, MissionProgress } from "@/domain/types";
import type { GridPoint } from "./gridAStar";

/** Hotspot minimum yang dibutuhkan navigator (bentuknya sama dengan Hotspot Phaser). */
export interface NavigationHotspot {
  id: string;
  label: string;
  /** Posisi layar (world space Phaser) dari hotspot. */
  x: number;
  y: number;
  /** Radius interaksi layar hotspot; dipakai membatasi kandidat tile tujuan. */
  radius?: number;
}

/** Status rute yang bisa ditampilkan HUD tanpa menebak-nebak. */
export type QuestRouteState = "path" | "arrived" | "unreachable" | "missing-hotspot";

export interface QuestRoute {
  /** Objective stabil yang sedang dituju. */
  objectiveId: string;
  objectiveTitle: string;
  /** Label tujuan dunia (dari objective guidance) untuk marker & panah. */
  targetLabel: string;
  /** Hotspot stabil yang menjadi target dunia. */
  hotspotId: string | null;
  state: QuestRouteState;
  /** Waypoint layar siap digambar, sudah disederhanakan. */
  waypoints: Array<{ x: number; y: number }>;
  /** Titik tujuan akhir (layar). */
  target: { x: number; y: number } | null;
  /** Perkiraan jarak tempuh dalam satuan tile. */
  distanceTiles: number;
  /** Pesan ramah pemain saat rute tidak bisa dibuat. */
  reason?: string;
}

export interface QuestNavigationInput {
  definition: MissionDefinition;
  progress: MissionProgress | undefined;
  hotspots: NavigationHotspot[];
  /** Posisi pemain dalam koordinat grid. */
  start: GridPoint;
  /** Cari jalur grid; di-inject agar navigator tetap murni dan mudah diuji. */
  findPath: (start: GridPoint, goal: GridPoint) => GridPoint[] | null;
  /** Proyeksi grid -> layar. */
  toScreen: (point: GridPoint) => { x: number; y: number };
  /** Konversi layar -> grid (dipakai untuk mencari tile hotspot). */
  toGrid: (x: number, y: number) => GridPoint;
  /** Predikat tile yang bisa diinjak. */
  isWalkable: (point: GridPoint) => boolean;
  /** Batas grid untuk validasi kandidat goal. */
  bounds: { cols: number; rows: number };
}

/** Kandidat tile tujuan: tile hotspot sendiri lalu tetangga terdekat. */
export const GOAL_NEIGHBOURS: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

/**
 * Radius tile yang boleh dicari saat tile hotspot tertutup footprint prop.
 *
 * Sebuah prop besar (mis. gardu listrik 3x3) bisa memblokir tile hotspot DAN
 * seluruh tetangga satu ring-nya, sehingga jalur lama jadi `unreachable`.
 * Mencari sampai ring 4 menemukan tile tepi footprint yang benar-benar bisa
 * diinjak, tanpa mengarahkan pemain menembus collision.
 */
export const GOAL_SEARCH_RADIUS = 4;

/**
 * Radius interaksi default (layar) saat hotspot tidak melaporkan radiusnya.
 * Sama dengan `INTERACT_RADIUS` di WorldScene supaya navigasi dan interaksi
 * sepakat: rute tidak pernah berhenti di tile yang terlalu jauh untuk menekan E.
 */
export const DEFAULT_INTERACT_RADIUS = 96;

/**
 * Menghasilkan offset ring mulai dari pusat lalu melebar, urut dan deterministik
 * (ring terdekat lebih dulu) agar tile tujuan yang dipilih tetap konsisten.
 */
export function goalNeighbourOffsets(radius = GOAL_SEARCH_RADIUS): Array<readonly [number, number]> {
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