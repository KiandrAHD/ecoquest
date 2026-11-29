import type { MissionDefinition, MissionProgress } from "@/domain/types";
import type { GridPoint } from "./gridAStar";

/** Hotspot minimum yang dibutuhkan navigator (bentuknya sama dengan Hotspot Phaser). */
export interface NavigationHotspot {
  id: string;
  label: string;
  /** Posisi layar (world space Phaser) dari hotspot. */
  x: number;
  y: number;
}

/** Status rute yang bisa ditampilkan HUD tanpa menebak-nebak. */
export type QuestRouteState = "path" | "arrived" | "unreachable" | "missing-hotspot";

export interface QuestRoute {
  /** Objective stabil yang sedang dituju. */
  objectiveId: string;
  objectiveTitle: string;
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