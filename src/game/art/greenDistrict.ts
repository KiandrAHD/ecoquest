import type Phaser from "phaser";
import {
  ISO,
  ISO_COLORS,
  isoBench,
  isoCharacter,
  isoEco,
  isoFlowers,
  isoGrassTufts,
  isoInfoBoard,
  isoRock,
  isoShadow,
  isoStreetLamp,
  isoTree,
  isoWaterTanks,
} from "@/game/art/iso";
import {
  blockArea,
  createLevelMap,
  levelSize,
  paintLevel,
  type LevelBuild,
  type LevelHotspot,
  type LevelMap,
} from "@/game/art/districtLayout";

/**
 * Distrik Hijau — Mission 04 playable level (`grow-the-green`).
 *
 * A park / urban forest: a dense tree canopy, a plant nursery, a community
 * garden and a pond, linked by a winding trail. Objective hotspots match
 * the mission data exactly: `green-canopy`, `green-nursery`, `green-ranger`.
 */

export const GREEN_GRID = { cols: 34, rows: 30 } as const;

export const GREEN_ORIGIN = {
  x: (GREEN_GRID.rows * ISO.tileW) / 2 + 40,
  y: 150,
} as const;

export const GREEN_SIZE = levelSize(GREEN_GRID.cols, GREEN_GRID.rows);

/** Hotspot ids emitted by this district, in mission-objective order. */
export const GREEN_OBJECTIVE_IDS = ["green-canopy", "green-nursery", "green-ranger"] as const;

/** Winding trail from the spawn clearing to the old canopy grove. */
const TRAIL_POINTS: Array<[number, number]> = [
  [16.0, 24.0],
  [14.0, 20.0],
  [16.5, 16.0],
  [13.5, 11.5],
  [15.5, 8.0],
  [19.0, 5.5],
];

function distanceToPolyline(px: number, py: number, points: Array<[number, number]>): number {
  let best = Number.POSITIVE_INFINITY;
  for (let i = 0; i < points.length - 1; i += 1) {
    const [ax, ay] = points[i];
    const [bx, by] = points[i + 1];
    const dx = bx - ax;
    const dy = by - ay;
    const lengthSquared = dx * dx + dy * dy;
    const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSquared));
    best = Math.min(best, Math.hypot(px - (ax + dx * t), py - (ay + dy * t)));
  }
  return best;
}

export function buildGreenMap(): LevelMap {
  return createLevelMap({
    grid: GREEN_GRID,
    origin: GREEN_ORIGIN,
    classify: (gx, gy) => {
      // Pond in the southeastern park corner.
      const pond = Math.hypot(gx - 27.0, gy - 23.0) < 3.0;
      const canopyGrove = Math.hypot(gx - 20.0, gy - 5.5) < 4.0;
      const nurseryField = Math.abs(gx - 7.5) < 4.4 && Math.abs(gy - 15.0) < 3.4;
      const gardenPlots = Math.abs(gx - 26.5) < 3.6 && Math.abs(gy - 11.5) < 3.0;
      const clearing = Math.hypot(gx - 17.0, gy - 25.0) < 3.2;
      const trail = distanceToPolyline(gx, gy, TRAIL_POINTS) < 0.85;
      let kind = "grass";
      let height = 1;
      if (pond) {
        kind = "water";
        height = 0;
      } else if (canopyGrove) {
        kind = "field";
      } else if (nurseryField || gardenPlots || clearing) {
        kind = "plaza";
      } else if (trail) {
        kind = "path";
      }
      return { kind, height };
    },
  });
}

export function paintGreenTerrain(g: Phaser.GameObjects.Graphics, map: LevelMap): void {
  paintLevel(g, map, {
    colorFor: (tile) => {
      if (tile.kind === "field") return (tile.gx + tile.gy) % 2 === 0 ? 0x8cc86a : 0x82c061;
      if (tile.kind === "plaza") return (tile.gx + tile.gy) % 2 === 0 ? 0xe8dcbc : 0xdcccac;
      if (tile.kind === "path") return (tile.gx + tile.gy) % 3 === 0 ? ISO_COLORS.path : ISO_COLORS.pathDark;
      return (tile.gx + tile.gy) % 2 === 0 ? ISO_COLORS.grassTop : ISO_COLORS.grassTopAlt;
    },
    edgedKinds: ["path", "plaza", "field"],
  });
}

export function buildGreen(scene: Phaser.Scene, map: LevelMap): LevelBuild {
  const hotspots: LevelHotspot[] = [];

  let obstacleSequence = 0;
  const addProp = (
    gx: number,
    gy: number,
    draw: (g: Phaser.GameObjects.Graphics, x: number, y: number) => void,
    block?: { rx: number; ry?: number },
  ): Phaser.GameObjects.Graphics => {
    const p = map.groundAt(gx, gy);
    const g = scene.add.graphics().setDepth(p.y);
    g.setName(`green-obstacle-${++obstacleSequence}`);
    g.setData("gridPosition", { x: gx, y: gy });
    draw(g, p.x, p.y);
    if (block) blockArea(map, gx, gy, block.rx, block.ry ?? block.rx);
    return g;
  };

  // ---- dense canopy grove (clue) -------------------------------------------
  for (const [gx, gy, scale, variant] of [
    [17.2, 4.2, 1.35, "round"],
    [20.6, 4.8, 1.3, "round"],
    [23.4, 5.2, 1.25, "pine"],
    [18.8, 7.2, 1.2, "round"],
    [22.0, 7.6, 1.15, "round"],
    [16.6, 6.4, 1.05, "bush"],
  ] as const) {
    addProp(gx, gy, (g, x, y) => isoTree(g, x, y, scale, variant), { rx: 0.4 });
  }
  const canopy = map.groundAt(20.2, 7.0);
  hotspots.push({
    id: "green-canopy",
    type: "clue",
    label: "Tajuk pohon kota",
    prompt: "Amati tajuk pohon kota",
    x: canopy.x,
    y: canopy.y - 14,
    radius: 96,
    once: true,
  });

  // ---- plant nursery (knowledge) -------------------------------------------
  addProp(7.5, 17.2, (g, x, y) => {
    isoShadow(g, x, y + 2, 44, 13, 0.16);
    // Shaded seedling beds under a cloth canopy.
    for (const dx of [-30, 30]) g.fillRect(x + dx, y - 52, 4, 52);
    g.fillStyle(ISO_COLORS.sand, 0.55);
    g.fillRect(x - 34, y - 58, 68, 8);
    for (let row = 0; row < 2; row += 1) {
      const by = y - 12 + row * 14;
      g.fillStyle(ISO_COLORS.woodDark, 1);
      g.fillRect(x - 28, by, 56, 9);
      g.fillStyle(ISO_COLORS.leafMid, 1);
      for (let i = 0; i < 7; i += 1) g.fillCircle(x - 22 + i * 7.5, by + 1, 2.1);
    }
  }, { rx: 1.3, ry: 0.7 });
  addProp(4.8, 12.8, (g, x, y) => isoWaterTanks(g, x, y, 1.0), { rx: 0.8 });
  const nursery = map.groundAt(9.4, 14.6);
  hotspots.push({
    id: "green-nursery",
    type: "knowledge",
    label: "Pembibitan tanaman",
    prompt: "Pelajari pembibitan tanaman",
    x: nursery.x,
    y: nursery.y - 12,
    radius: 94,
    once: true,
  });
  for (const [gx, gy, seed] of [[9.8, 18.2, 6], [5.6, 15.4, 9]] as const) {
    addProp(gx, gy, (g, x, y) => isoFlowers(g, x, y, seed));
  }

  // ---- community garden plots ----------------------------------------------
  addProp(26.0, 11.4, (g, x, y) => {
    isoShadow(g, x, y + 2, 44, 13, 0.16);
    for (const row of [-1, 1]) {
      const by = y + row * 11;
      g.fillStyle(ISO_COLORS.woodDark, 1);
      g.fillRect(x - 26, by - 8, 52, 12);
      g.fillStyle(ISO_COLORS.soil, 1);
      g.fillRect(x - 23, by - 5, 46, 6);
      g.fillStyle(ISO_COLORS.leafLight, 1);
      for (let i = 0; i < 6; i += 1) g.fillEllipse(x - 18 + i * 7.5, by - 5, 6, 4);
    }
  }, { rx: 1.2, ry: 0.8 });

  // ---- pond -----------------------------------------------------------------
  addProp(27.0, 23.0, (g, x, y) => {
    isoShadow(g, x, y, 28, 11, 0.12);
    g.lineStyle(2, ISO_COLORS.waterFoam, 0.4);
    g.strokeEllipse(x, y, 54, 22);
  });

  // ---- scattered vegetation along the trail ---------------------------------
  for (const [gx, gy, scale, variant] of [
    [4.6, 5.2, 1.1, "round"],
    [6.4, 8.0, 0.95, "pine"],
    [11.8, 5.8, 1.05, "round"],
    [10.2, 21.2, 0.95, "bush"],
    [12.8, 13.4, 1.0, "round"],
    [20.4, 14.6, 0.9, "pine"],
    [23.6, 17.6, 1.05, "round"],
    [22.2, 21.6, 0.95, "bush"],
    [10.8, 25.6, 1.1, "round"],
    [30.4, 19.6, 1.0, "round"],
    [4.2, 24.8, 0.9, "pine"],
  ] as const) {
    addProp(gx, gy, (g, x, y) => isoTree(g, x, y, scale, variant), { rx: 0.34 });
  }
  for (const [gx, gy] of [[15.4, 8.6], [18.4, 18.6], [8.2, 11.8]] as const) {
    addProp(gx, gy, (g, x, y) => isoRock(g, x, y, 0.7), { rx: 0.28 });
  }
  for (const [gx, gy, seed] of [[12.6, 18.8, 3], [19.6, 10.8, 7], [22.4, 15.2, 12]] as const) {
    addProp(gx, gy, (g, x, y) => isoFlowers(g, x, y, seed));
  }
  for (const [gx, gy, seed] of [[17.4, 12.8, 4], [9.4, 23.0, 10], [25.2, 24.4, 5]] as const) {
    addProp(gx, gy, (g, x, y) => isoGrassTufts(g, x, y, seed));
  }
  addProp(15.0, 19.4, (g, x, y) => isoBench(g, x, y, 1), { rx: 0.4 });
  addProp(19.6, 22.8, (g, x, y) => isoBench(g, x, y, 0.9), { rx: 0.4 });
  for (const [gx, gy] of [[14.4, 15.6], [20.2, 19.0], [11.6, 22.4]] as const) {
    addProp(gx, gy, (g, x, y) => isoStreetLamp(g, x, y, 0.9));
  }
  addProp(17.8, 9.6, (g, x, y) => isoInfoBoard(g, x, y, 1.05), { rx: 0.4 });

  // ---- gardener / ranger NPC (npc) ------------------------------------------
  const npcPoint = map.groundAt(9.0, 13.2);
  const npcGraphics = scene.add.graphics().setPosition(npcPoint.x, npcPoint.y).setDepth(npcPoint.y + 1);
  scene.add
    .text(npcPoint.x, npcPoint.y - 60, "Perawat Taman", {
      fontFamily: "Nunito, sans-serif",
      fontSize: "12px",
      fontStyle: "bold",
      color: "#20302b",
      backgroundColor: "rgba(255,251,235,0.92)",
      padding: { x: 7, y: 3 },
    })
    .setOrigin(0.5)
    .setDepth(npcPoint.y + 2);
  hotspots.push({
    id: "green-ranger",
    type: "npc",
    label: "Perawat taman",
    prompt: "Bicara dengan perawat taman",
    x: npcPoint.x,
    y: npcPoint.y - 8,
    radius: 92,
    once: false,
  });

  // ---- ECO companion ---------------------------------------------------------
  const ecoPoint = map.groundAt(15.8, 20.6);
  const ecoGraphics = scene.add.graphics().setPosition(ecoPoint.x, ecoPoint.y).setDepth(ecoPoint.y + 1);

  // ---- water cells (pond shimmer) --------------------------------------------
  const waterCells: Array<{ x: number; y: number; phase: number }> = [];
  for (const row of map.tiles) {
    for (const tile of row) {
      if (tile.kind !== "water") continue;
      const p = map.project(tile.gx, tile.gy);
      waterCells.push({ x: p.x, y: p.y, phase: (tile.gx * 2.1 + tile.gy * 3.7) % (Math.PI * 2) });
    }
  }

  const redrawNpc = (time: number): void => {
    const bob = Math.sin(time / 700) * 0.8;
    npcGraphics.clear();
    npcGraphics.y = npcPoint.y + bob * 0.4;
    isoCharacter(npcGraphics, 0, 0, {
      direction: "down",
      phase: time / 900,
      moving: false,
      scale: 1.05,
      shirt: 0x4f7a3a,
      shirtDark: 0x3a5c2a,
      pants: 0x5a4a33,
      hair: 0x3a2a22,
      hat: 0xc9a263,
      backpack: null,
    });
  };
  const redrawEco = (time: number): void => {
    const bob = 2 + Math.sin(time / 620) * 2;
    ecoGraphics.clear();
    isoEco(ecoGraphics, 0, 0, 1, Math.sin(time / 2100) > 0.985, bob);
  };
  const update = (time: number): void => {
    redrawNpc(time);
    redrawEco(time);
  };
  update(0);

  return {
    map,
    hotspots,
    spawn: map.groundAt(17.2, 26.0),
    npc: { x: npcPoint.x, y: npcPoint.y },
    eco: { x: ecoPoint.x, y: ecoPoint.y },
    waterCells,
    update,
  };
}
