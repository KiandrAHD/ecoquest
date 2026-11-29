export interface GridPoint {
  x: number;
  y: number;
}

export interface GridAStarOptions {
  /** Jumlah kolom grid. */
  width: number;
  /** Jumlah baris grid. */
  height: number;
  /** Predikat tile yang boleh dilewati (bukan air, bukan footprint bangunan). */
  isWalkable: (point: GridPoint) => boolean;
  /** Izinkan langkah diagonal; default false agar jalur rapi dan diagonal tidak menembus sudut. */
  allowDiagonal?: boolean;
}

const keyOf = (point: GridPoint): string => `${point.x},${point.y}`;

const ORTHOGONAL: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const DIAGONAL: ReadonlyArray<readonly [number, number]> = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

function heuristic(a: GridPoint, b: GridPoint, allowDiagonal: boolean): number {
  const dx = Math.abs(a.x - b.x);
  const dy = Math.abs(a.y - b.y);
  if (!allowDiagonal) return dx + dy;
  // Octile: admissibility dijaga saat langkah diagonal diizinkan.
  return dx + dy + (Math.SQRT2 - 2) * Math.min(dx, dy);
}

function stepCost(ax: number, ay: number, bx: number, by: number): number {
  return ax !== bx && ay !== by ? Math.SQRT2 : 1;
}

/**
 * Grid A* deterministik dan murni (tanpa akses scene/Phaser).
 *
 * Mengembalikan jalur dari `start` sampai `goal` inklusif, atau `null` bila
 * tidak ada jalur. Titik return baru, jadi pemanggil aman memodifikasinya.
 */
export function findGridPath(start: GridPoint, goal: GridPoint, options: GridAStarOptions): GridPoint[] | null {
  const { width, height } = options;
  const allowDiagonal = options.allowDiagonal ?? false;

  if (!Number.isInteger(start.x) || !Number.isInteger(start.y) || !Number.isInteger(goal.x) || !Number.isInteger(goal.y)) {
    return null;
  }
  const inBounds = (p: GridPoint): boolean => p.x >= 0 && p.y >= 0 && p.x < width && p.y < height;
  if (!inBounds(start) || !inBounds(goal)) return null;
  if (!options.isWalkable(start) || !options.isWalkable(goal)) return null;
  if (start.x === goal.x && start.y === goal.y) return [{ ...start }];

  const startKey = keyOf(start);
  const goalKey = keyOf(goal);

  const nodes = new Map<string, GridPoint>([[startKey, { ...start }]]);
  const open = new Set<string>([startKey]);
  const cameFrom = new Map<string, string>();
  const gScore = new Map<string, number>([[startKey, 0]]);
  const fScore = new Map<string, number>([[startKey, heuristic(start, goal, allowDiagonal)]]);

  const directions = allowDiagonal ? [...ORTHOGONAL, ...DIAGONAL] : ORTHOGONAL;

  while (open.size > 0) {
    // Pilih f terkecil; key sebagai tie-break agar hasil deterministik.
    let currentKey = "";
    let currentScore = Number.POSITIVE_INFINITY;
    for (const key of open) {
      const score = fScore.get(key) ?? Number.POSITIVE_INFINITY;
      if (score < currentScore || (score === currentScore && key < currentKey)) {
        currentScore = score;
        currentKey = key;
      }
    }

    if (currentKey === goalKey) {
      const path: GridPoint[] = [];
      let key: string | undefined = goalKey;
      while (key !== undefined) {
        const node = nodes.get(key);
        if (node) path.push({ ...node });
        key = cameFrom.get(key);
      }
      return path.reverse();
    }

    open.delete(currentKey);
    const current = nodes.get(currentKey)!;

    for (const [dx, dy] of directions) {
      const next: GridPoint = { x: current.x + dx, y: current.y + dy };
      if (!inBounds(next) || !options.isWalkable(next)) continue;

      // Diagonal dilarang menembus sudut: kedua tile ortogonal harus walkable.
      if (dx !== 0 && dy !== 0) {
        if (!options.isWalkable({ x: current.x + dx, y: current.y }) || !options.isWalkable({ x: current.x, y: current.y + dy })) {
          continue;
        }
      }

      const nextKey = keyOf(next);
      const tentative = (gScore.get(currentKey) ?? Number.POSITIVE_INFINITY) + stepCost(current.x, current.y, next.x, next.y);
      if (tentative >= (gScore.get(nextKey) ?? Number.POSITIVE_INFINITY)) continue;

      nodes.set(nextKey, next);
      cameFrom.set(nextKey, currentKey);
      gScore.set(nextKey, tentative);
      fScore.set(nextKey, tentative + heuristic(next, goal, allowDiagonal));
      open.add(nextKey);
    }
  }

  return null;
}
