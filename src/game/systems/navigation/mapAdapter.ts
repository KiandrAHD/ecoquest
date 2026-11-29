import { VILLAGE_GRID, keyOf, type VillageMap } from "@/game/art/riverVillage";
import { findGridPath, type GridAStarOptions, type GridPoint } from "./gridAStar";

export interface VillageNavigationOptions {
  /** Izinkan langkah diagonal (default false). */
  allowDiagonal?: boolean;
  /** Tebal margin tepi peta yang dianggap terlarang; default 1, sama seperti collision pemain. */
  border?: number;
}

/**
 * Menerjemahkan `VillageMap` (Mission 01) menjadi opsi A* murni.
 * Air dan footprint prop dari `map.blocked` otomatis menjadi tidak walkable,
 * sehingga jalur yang dihasilkan selalu bisa dilalui pemain.
 */
export function villageGridOptions(map: VillageMap, options: VillageNavigationOptions = {}): GridAStarOptions {
  const border = options.border ?? 1;
  const { cols, rows } = VILLAGE_GRID;
  return {
    width: cols,
    height: rows,
    allowDiagonal: options.allowDiagonal ?? false,
    isWalkable: (point: GridPoint): boolean => {
      if (point.x < border || point.y < border || point.x > cols - 1 - border || point.y > rows - 1 - border) {
        return false;
      }
      if (map.blocked.has(keyOf(point.x, point.y))) return false;
      const tile = map.tileAt(point.x, point.y);
      return tile !== undefined && tile.kind !== "water";
    },
  };
}

/** Jalur grid Mission 01 antara dua tile, atau `null` bila tidak ada jalur. */
export function findVillagePath(
  map: VillageMap,
  start: GridPoint,
  goal: GridPoint,
  options: VillageNavigationOptions = {},
): GridPoint[] | null {
  return findGridPath(start, goal, villageGridOptions(map, options));
}
